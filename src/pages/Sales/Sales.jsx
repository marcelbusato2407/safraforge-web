import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LuBan, LuEye, LuPencil } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import CreateButton from "../../components/CreateButton/CreateButton";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import LargeModal from "../../components/LargeModal/LargeModal";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Tabs from "../../components/Tabs/Tabs";
import SalesOrderForm from "../../components/SalesOrderForm/SalesOrderForm";
import SalesOrderDetail from "../../components/SalesOrderDetail/SalesOrderDetail";
import SalesStatistics from "../../components/SalesStatistics/SalesStatistics";
import {
    cancelSalesOrderApi, createSalesOrderApi, getSalesOrderApi, getSalesOrdersApi, updateSalesOrderApi,
} from "../../api/salesOrderApi";
import { getCustomerOptionsApi } from "../../api/customerApi";
import { getProductOptionsApi } from "../../api/productApi";
import { getUserOptionsApi } from "../../api/userApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { getSessionUser, isAdmin } from "../../utils/session";
import { DELIVERY_PROGRESS, PAYMENT_PROGRESS, SALES_ORDER_STATUSES } from "../../utils/labels";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./Sales.module.css";

const SALES_TABS = [
    { value: "orders", label: "Vendas" },
    { value: "statistics", label: "Estatísticas" },
];

// Open orders first: completed and cancelled ones are one filter click away.
const DEFAULT_STATUSES = ["DRAFT", "CONFIRMED"];

function toOptions(list) {
    return list.map((item) => ({ value: item.id, label: item.name }));
}

function describeProducts(names) {
    if (!names || names.length === 0) return "-";
    if (names.length <= 2) return names.join(", ");
    return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

export default function Sales() {

    const user = getSessionUser();
    const userIsAdmin = isAdmin();
    const showError = useError();
    const [searchParams, setSearchParams] = useSearchParams();

    const [activeTab, setActiveTab] = useState("orders");
    const [customers, setCustomers] = useState([]);
    const [sellers, setSellers] = useState([]);
    const [products, setProducts] = useState([]);

    const [formOpen, setFormOpen] = useState(false);
    const [editingOrder, setEditingOrder] = useState(null);
    const [detailId, setDetailId] = useState(() => Number(searchParams.get("venda")) || null);
    const [orderToCancel, setOrderToCancel] = useState(null);
    const [cancelReason, setCancelReason] = useState("");
    const [cancelling, setCancelling] = useState(false);

    const list = usePagedList(getSalesOrdersApi, {
        initialSort: { field: "orderNumber", direction: "desc" },
        initialFilters: { statuses: DEFAULT_STATUSES },
        errorTitle: "Erro ao carregar vendas",
        errorMessage: "Não foi possível carregar as vendas.",
    });

    useEffect(() => {
        Promise.all([
            getCustomerOptionsApi(),
            getProductOptionsApi(),
            userIsAdmin ? getUserOptionsApi() : Promise.resolve([]),
        ])
            .then(([customerList, productList, sellerList]) => {
                setCustomers(customerList);
                setProducts(productList);
                setSellers(sellerList);
            })
            .catch((error) => showError({ title: "Erro ao carregar filtros", defaultMessage: "Não foi possível carregar as opções de filtro.", error }));
    }, [showError, userIsAdmin]);

    function canManage(order) {
        return userIsAdmin || order.sellerId === user?.id;
    }

    function openDetail(order) {
        setDetailId(order.id);
    }

    function closeDetail() {
        setDetailId(null);
        if (searchParams.has("venda")) setSearchParams({}, { replace: true });
    }

    function openCreate() {
        setEditingOrder(null);
        setFormOpen(true);
    }

    async function openEdit(order) {
        try {
            const detail = order.items ? order : await getSalesOrderApi(order.id);
            setEditingOrder(detail);
            setDetailId(null);
            setFormOpen(true);
        } catch (error) {
            showError({ title: "Erro ao abrir venda", defaultMessage: "Não foi possível carregar a venda.", error });
        }
    }

    function closeForm() {
        setFormOpen(false);
        setEditingOrder(null);
    }

    async function saveOrder(data) {
        try {
            const saved = editingOrder
                ? await updateSalesOrderApi(editingOrder.id, data)
                : await createSalesOrderApi(data);

            closeForm();
            setDetailId(saved.id);
            await list.reload();
        } catch (error) {
            showError({
                title: "Erro ao salvar venda",
                defaultMessage: "Não foi possível salvar a venda.",
                error,
                closeLabel: "Revisar venda",
            });
        }
    }

    async function confirmCancel() {
        try {
            setCancelling(true);
            await cancelSalesOrderApi(orderToCancel.id, cancelReason.trim());
            setOrderToCancel(null);
            setCancelReason("");
            await list.reload();
        } catch (error) {
            showError({ title: "Erro ao cancelar venda", defaultMessage: `Não foi possível cancelar a venda nº ${orderToCancel.orderNumber}.`, error });
        } finally {
            setCancelling(false);
        }
    }

    const columns = [
        { title: "Nº", field: "orderNumber", sortField: "orderNumber" },
        { title: "Data", field: "orderDateText", sortField: "orderDate" },
        { title: "Cliente", field: "customerName", filter: list.columnFilter("customerIds", toOptions(customers)) },
        ...(userIsAdmin ? [{ title: "Vendedor", field: "sellerName", filter: list.columnFilter("sellerIds", toOptions(sellers)) }] : []),
        { title: "Produtos", field: "productsText", filter: list.columnFilter("productIds", toOptions(products)) },
        { title: "Total", field: "totalText", sortField: "totalAmount" },
        { title: "Recebimento", field: "paymentProgress", status: PAYMENT_PROGRESS, filter: list.columnFilter("paymentProgress", PAYMENT_PROGRESS) },
        { title: "Entrega", field: "deliveryProgress", status: DELIVERY_PROGRESS, filter: list.columnFilter("deliveryProgress", DELIVERY_PROGRESS) },
        { title: "Previsão", field: "deliveryText", sortField: "estimatedDeliveryDate" },
        { title: "Situação", field: "status", status: SALES_ORDER_STATUSES, filter: list.columnFilter("statuses", SALES_ORDER_STATUSES) },
    ];

    const actions = [
        { title: "Ver detalhes", Icon: LuEye, onClick: openDetail },
        {
            title: "Editar venda",
            Icon: LuPencil,
            onClick: openEdit,
            disabled: (order) => !canManage(order) || !["DRAFT", "CONFIRMED"].includes(order.status),
        },
        {
            title: "Cancelar venda",
            Icon: LuBan,
            onClick: setOrderToCancel,
            disabled: (order) => !canManage(order) || !(order.status === "DRAFT" || (order.status === "CONFIRMED" && userIsAdmin)),
        },
    ];

    const rows = list.rows.map((order) => ({
        ...order,
        orderDateText: formatDate(order.orderDate),
        productsText: describeProducts(order.productNames),
        totalText: formatCurrency(order.totalAmount),
        deliveryText: order.estimatedDeliveryDate
            ? `${formatDate(order.estimatedDeliveryDate)}${order.deliveryLate ? " (atrasada)" : ""}`
            : "-",
    }));

    return (
        <div className={styles.sales}>
            <div className={styles.top}>
                <Tabs tabs={SALES_TABS} activeTab={activeTab} onSelect={setActiveTab} label="Seções de vendas" />
                {activeTab === "orders" && (
                    <div className={styles.topInputs}>
                        <SearchField name="venda" value={list.search} onChange={list.setSearch} />
                        <ReportsButton report="sales-detailed" />
                        <CreateButton label="Nova venda" onClick={openCreate} />
                    </div>
                )}
            </div>

            {activeTab === "statistics" && <SalesStatistics />}

            {activeTab === "orders" && (
                <>
                    <DataTable
                        columns={columns}
                        data={rows}
                        actions={actions}
                        stickyActions
                        sort={list.sort}
                        onSort={list.toggleSort}
                        onRowClick={openDetail}
                        loading={list.loading}
                        emptyMessage="Nenhuma venda encontrada."
                    />

                    <Pagination
                        currentPage={list.page}
                        totalPages={list.totalPages}
                        totalElements={list.totalElements}
                        pageSize={list.pageSize}
                        onPageChange={list.setPage}
                    />
                </>
            )}

            <LargeModal open={formOpen} onClose={closeForm}>
                <SalesOrderForm
                    order={editingOrder}
                    title={editingOrder ? `Editar venda nº ${editingOrder.orderNumber}` : "Registrar nova venda"}
                    onSave={saveOrder}
                    onCancel={closeForm}
                />
            </LargeModal>

            <LargeModal open={detailId !== null} onClose={closeDetail}>
                {detailId !== null && <SalesOrderDetail key={detailId} orderId={detailId} onEdit={openEdit} onChanged={list.reload} />}
            </LargeModal>

            <ConfirmModal
                open={orderToCancel !== null}
                title={orderToCancel ? `Cancelar a venda nº ${orderToCancel.orderNumber}` : ""}
                message={orderToCancel?.status === "CONFIRMED"
                    ? "O estoque reservado volta para o estoque, as parcelas pendentes e as entregas programadas são canceladas. Essa ação não pode ser desfeita."
                    : "O rascunho será cancelado. Essa ação não pode ser desfeita."}
                confirmLabel="Cancelar venda"
                loadingLabel="Cancelando..."
                loading={cancelling}
                confirmDisabled={!cancelReason.trim()}
                onConfirm={confirmCancel}
                onCancel={() => setOrderToCancel(null)}
            >
                <textarea rows={3} placeholder="Motivo do cancelamento" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
            </ConfirmModal>
        </div>
    );
}
