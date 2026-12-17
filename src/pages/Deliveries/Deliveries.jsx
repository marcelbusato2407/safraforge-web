import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { LuCheck, LuEye, LuTruck } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import CreateButton from "../../components/CreateButton/CreateButton";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import KpiCard from "../../components/KpiCard/KpiCard";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import Modal from "../../components/Modal/Modal";
import LargeModal from "../../components/LargeModal/LargeModal";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Tabs from "../../components/Tabs/Tabs";
import DeliveryForm from "../../components/DeliveryForm/DeliveryForm";
import DeliveryCompletionForm from "../../components/DeliveryCompletionForm/DeliveryCompletionForm";
import DeliveryDetail from "../../components/DeliveryDetail/DeliveryDetail";
import {
    cancelDeliveryApi, completeDeliveryApi, createDeliveryApi, dispatchDeliveryApi, failDeliveryApi, getDeliveriesApi,
    getDeliveryApi, getDeliverySummaryApi, getPendingDeliveryItemsApi, setDeliveryReceiptApi, updateDeliveryApi,
} from "../../api/deliveryApi";
import { getCustomerOptionsApi } from "../../api/customerApi";
import { uploadFileApi } from "../../api/fileApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { openFile } from "../../utils/files";
import { DELIVERY_STATUSES } from "../../utils/labels";
import { formatDate, formatQuantityWithUnit } from "../../utils/format";
import { hasModule } from "../../utils/session";
import styles from "./Deliveries.module.css";

const DELIVERY_TABS = [
    { value: "deliveries", label: "Entregas" },
    { value: "pending", label: "A programar" },
];

const DEFAULT_STATUSES = ["PLANNED", "IN_TRANSIT"];

export default function Deliveries() {

    const navigate = useNavigate();
    const showError = useError();
    const [retryKey, retry] = useRetry();
    const [searchParams, setSearchParams] = useSearchParams();
    const orderFilter = Number(searchParams.get("venda")) || null;

    const [activeTab, setActiveTab] = useState("deliveries");
    const [summary, setSummary] = useState(null);
    const [customers, setCustomers] = useState([]);
    const [pendingItems, setPendingItems] = useState([]);
    const [loadingPending, setLoadingPending] = useState(true);

    const [form, setForm] = useState(null);
    const [detail, setDetail] = useState(null);
    const [completing, setCompleting] = useState(null);
    const [reasonAction, setReasonAction] = useState(null);
    const [reason, setReason] = useState("");
    const [dispatching, setDispatching] = useState(null);
    const [busy, setBusy] = useState(false);

    const fetchDeliveries = useCallback(
        (params) => getDeliveriesApi({ ...params, salesOrderId: orderFilter ?? undefined, statuses: orderFilter ? [] : params.statuses }),
        [orderFilter]
    );

    const list = usePagedList(fetchDeliveries, {
        initialSort: { field: "scheduledDate", direction: "asc" },
        initialFilters: { statuses: DEFAULT_STATUSES },
        errorTitle: "Erro ao carregar entregas",
        errorMessage: "Não foi possível carregar as entregas.",
    });

    const loadSummary = useCallback(async () => {
        try {
            setSummary(await getDeliverySummaryApi());
        } catch (error) {
            showError({ title: "Erro ao carregar resumo", defaultMessage: "Não foi possível carregar o resumo das entregas.", error, retry });
        }
    }, [showError, retry]);

    const loadPending = useCallback(async () => {
        try {
            setLoadingPending(true);
            const items = await getPendingDeliveryItemsApi();
            setPendingItems(items.filter((item) => Number(item.toScheduleQuantity) > 0));
        } catch (error) {
            showError({ title: "Erro ao carregar pendências", defaultMessage: "Não foi possível carregar os produtos a programar.", error, retry });
        } finally {
            setLoadingPending(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        loadSummary();
        loadPending();
        getCustomerOptionsApi().then(setCustomers).catch(() => {});
    }, [retryKey, loadSummary, loadPending]);

    // When the page is opened from a sale with something to schedule, the form opens for that sale.
    useEffect(() => {
        if (orderFilter && !loadingPending && pendingItems.some((item) => item.salesOrderId === orderFilter)) {
            setForm({ preselectedOrderId: orderFilter });
        }
    }, [orderFilter, loadingPending, pendingItems]);

    async function refreshAll(updated) {
        if (updated) setDetail(updated);
        await Promise.all([list.reload(), loadSummary(), loadPending()]);
    }

    async function openDetail(row) {
        try {
            setDetail(await getDeliveryApi(row.id));
        } catch (error) {
            showError({ title: "Erro ao abrir entrega", defaultMessage: "Não foi possível carregar a entrega.", error });
        }
    }

    async function run(action, errorTitle, defaultMessage) {
        try {
            setBusy(true);
            const updated = await action();
            await refreshAll(detail ? updated : null);
            return true;
        } catch (error) {
            showError({ title: errorTitle, defaultMessage, error });
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function saveDelivery(data) {
        try {
            const saved = form.delivery
                ? await updateDeliveryApi(form.delivery.id, data)
                : await createDeliveryApi(data);
            setForm(null);
            setDetail(saved);
            await refreshAll();
        } catch (error) {
            showError({ title: "Erro ao salvar entrega", defaultMessage: "Não foi possível salvar a entrega.", error, closeLabel: "Revisar entrega" });
        }
    }

    async function completeDelivery(data) {
        const done = await run(() => completeDeliveryApi(completing.id, data), "Erro ao registrar entrega", "Não foi possível registrar a entrega.");
        if (done) setCompleting(null);
    }

    async function confirmDispatch() {
        const done = await run(
            () => dispatchDeliveryApi(dispatching.id, { driverName: dispatching.driverName, licensePlate: dispatching.licensePlate }),
            "Erro ao atualizar entrega", "Não foi possível marcar a saída da entrega."
        );
        if (done) setDispatching(null);
    }

    async function confirmReasonAction() {
        const apiCall = reasonAction.type === "fail" ? failDeliveryApi : cancelDeliveryApi;
        const done = await run(() => apiCall(reasonAction.delivery.id, reason.trim()), "Erro ao atualizar entrega", "Não foi possível atualizar a entrega.");
        if (done) {
            setReasonAction(null);
            setReason("");
        }
    }

    async function uploadReceipt(file) {
        await run(async () => {
            const uploaded = await uploadFileApi(file);
            return setDeliveryReceiptApi(detail.id, uploaded.id);
        }, "Erro ao enviar canhoto", "Não foi possível enviar o canhoto.");
    }

    async function openProtectedFile(fileId) {
        try {
            await openFile(fileId);
        } catch (error) {
            showError({ title: "Erro ao abrir arquivo", defaultMessage: "Não foi possível abrir o arquivo.", error });
        }
    }

    function clearOrderFilter() {
        setSearchParams({}, { replace: true });
    }

    const columns = [
        { title: "Nº", field: "deliveryNumber", sortField: "deliveryNumber" },
        { title: "Programada", field: "scheduledText", sortField: "scheduledDate" },
        { title: "Venda", field: "orderText" },
        { title: "Cliente", field: "customerName", filter: list.columnFilter("customerIds", customers.map((c) => ({ value: c.id, label: c.name }))) },
        { title: "Endereço", field: "deliveryAddress" },
        { title: "Produtos", field: "itemsText" },
        { title: "Motorista", field: "driverText" },
        { title: "Situação", field: "status", status: DELIVERY_STATUSES, ...(orderFilter ? {} : { filter: list.columnFilter("statuses", DELIVERY_STATUSES) }) },
    ];

    const rows = list.rows.map((delivery) => ({
        ...delivery,
        scheduledText: `${formatDate(delivery.scheduledDate)}${delivery.late ? " (atrasada)" : ""}`,
        orderText: `nº ${delivery.orderNumber}`,
        itemsText: delivery.items.map((item) => `${formatQuantityWithUnit(item.quantity, item.unitOfMeasurement)} ${item.productName}`).join(", "),
        driverText: [delivery.driverName, delivery.licensePlate].filter(Boolean).join(" · ") || "-",
    }));

    const actions = [
        { title: "Ver detalhes", Icon: LuEye, onClick: openDetail },
        { title: "Saiu para entrega", Icon: LuTruck, onClick: (row) => setDispatching({ ...row }), disabled: (row) => row.status !== "PLANNED" },
        { title: "Registrar entrega", Icon: LuCheck, onClick: setCompleting, disabled: (row) => !["PLANNED", "IN_TRANSIT"].includes(row.status) },
    ];

    const pendingColumns = [
        { title: "Venda", field: "orderText" },
        { title: "Cliente", field: "customerName" },
        { title: "Previsão", field: "estimatedText" },
        { title: "Produto", field: "productName" },
        { title: "Vendido", field: "soldText" },
        { title: "Entregue", field: "deliveredText" },
        { title: "Já programado", field: "scheduledText" },
        { title: "Falta programar", field: "toScheduleText" },
    ];

    const pendingRows = pendingItems.map((item) => ({
        ...item,
        id: item.salesOrderItemId,
        orderText: `nº ${item.orderNumber}`,
        estimatedText: formatDate(item.estimatedDeliveryDate) || "-",
        soldText: formatQuantityWithUnit(item.soldQuantity, item.unitOfMeasurement),
        deliveredText: formatQuantityWithUnit(item.deliveredQuantity, item.unitOfMeasurement),
        scheduledText: formatQuantityWithUnit(item.scheduledQuantity, item.unitOfMeasurement),
        toScheduleText: formatQuantityWithUnit(item.toScheduleQuantity, item.unitOfMeasurement),
    }));

    return (
        <div className={styles.deliveries}>
            <div className={styles.top}>
                <Tabs tabs={DELIVERY_TABS} activeTab={activeTab} onSelect={setActiveTab} label="Seções de entregas" />
                <div className={styles.topInputs}>
                    {activeTab === "deliveries" && <SearchField name="entrega" value={list.search} onChange={list.setSearch} />}
                    <ReportsButton report={activeTab === "deliveries" ? "deliveries" : "pending-deliveries"} />
                    <CreateButton label="Programar entrega" icon={LuTruck} onClick={() => setForm({})} />
                </div>
            </div>

            <div className={styles.cards}>
                <KpiCard description="Programadas" value={summary?.planned ?? "-"} />
                <KpiCard description="Em trânsito" value={summary?.inTransit ?? "-"} />
                <KpiCard description="Atrasadas" value={summary?.late ?? "-"} highlight={summary?.late > 0} />
                <KpiCard description="Vendas a programar" value={summary?.ordersToSchedule ?? "-"} />
                <KpiCard description="Entregues no mês" value={summary?.deliveredThisMonth ?? "-"} />
            </div>

            {activeTab === "deliveries" && (
                <>
                    {orderFilter && (
                        <div className={styles.filterNotice}>
                            Mostrando só as entregas de uma venda.
                            <button onClick={clearOrderFilter}>Ver todas</button>
                        </div>
                    )}

                    <DataTable
                        columns={columns}
                        data={rows}
                        actions={actions}
                        stickyActions
                        sort={list.sort}
                        onSort={list.toggleSort}
                        onRowClick={openDetail}
                        loading={list.loading}
                        emptyMessage="Nenhuma entrega encontrada."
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

            {activeTab === "pending" && (
                <DataTable
                    columns={pendingColumns}
                    data={pendingRows}
                    actions={[{ title: "Programar entrega", Icon: LuTruck, onClick: (row) => setForm({ preselectedOrderId: row.salesOrderId }) }]}
                    loading={loadingPending}
                    emptyMessage="Tudo programado: nenhuma venda confirmada tem produtos sem entrega."
                />
            )}

            <Modal open={form !== null} onClose={() => setForm(null)}>
                {form && (
                    <DeliveryForm
                        delivery={form.delivery}
                        preselectedOrderId={form.preselectedOrderId}
                        title={form.delivery ? `Editar entrega nº ${form.delivery.deliveryNumber}` : "Programar entrega"}
                        onSave={saveDelivery}
                        onCancel={() => setForm(null)}
                    />
                )}
            </Modal>

            <LargeModal open={detail !== null} onClose={() => setDetail(null)}>
                {detail && (
                    <DeliveryDetail
                        delivery={detail}
                        busy={busy}
                        onEdit={() => setForm({ delivery: detail })}
                        onDispatch={() => setDispatching({ ...detail })}
                        onComplete={() => setCompleting(detail)}
                        onFail={() => setReasonAction({ type: "fail", delivery: detail })}
                        onCancel={() => setReasonAction({ type: "cancel", delivery: detail })}
                        onUploadReceipt={uploadReceipt}
                        onOpenFile={openProtectedFile}
                        onOpenOrder={hasModule("SALES") ? () => navigate(`/vendas?venda=${detail.salesOrderId}`) : undefined}
                    />
                )}
            </LargeModal>

            <Modal open={completing !== null} onClose={() => setCompleting(null)}>
                {completing && <DeliveryCompletionForm delivery={completing} onSave={completeDelivery} onCancel={() => setCompleting(null)} />}
            </Modal>

            <ConfirmModal
                open={dispatching !== null}
                title={dispatching ? `Entrega nº ${dispatching.deliveryNumber} saiu para entrega` : ""}
                message="Confira o motorista e a placa do veículo."
                confirmLabel="Confirmar saída"
                variant="primary"
                loading={busy}
                onConfirm={confirmDispatch}
                onCancel={() => setDispatching(null)}
            >
                <input
                    type="text"
                    placeholder="Motorista"
                    value={dispatching?.driverName ?? ""}
                    onChange={(e) => setDispatching((current) => ({ ...current, driverName: e.target.value }))}
                />
                <input
                    type="text"
                    placeholder="Placa"
                    value={dispatching?.licensePlate ?? ""}
                    onChange={(e) => setDispatching((current) => ({ ...current, licensePlate: e.target.value.toUpperCase() }))}
                />
            </ConfirmModal>

            <ConfirmModal
                open={reasonAction !== null}
                title={reasonAction?.type === "fail" ? "Entrega não realizada" : "Cancelar entrega"}
                message={reasonAction?.type === "fail"
                    ? "Os produtos voltam a ficar disponíveis para uma nova entrega."
                    : "Os produtos voltam a ficar disponíveis para programar de novo."}
                confirmLabel={reasonAction?.type === "fail" ? "Registrar" : "Cancelar entrega"}
                loading={busy}
                confirmDisabled={!reason.trim()}
                onConfirm={confirmReasonAction}
                onCancel={() => setReasonAction(null)}
            >
                <textarea rows={3} placeholder="Motivo" value={reason} onChange={(e) => setReason(e.target.value)} />
            </ConfirmModal>
        </div>
    );
}
