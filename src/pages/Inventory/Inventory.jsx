import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useState } from "react";
import { LuArrowLeftRight } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import CreateButton from "../../components/CreateButton/CreateButton";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import KpiCard from "../../components/KpiCard/KpiCard";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import Modal from "../../components/Modal/Modal";
import Tabs from "../../components/Tabs/Tabs";
import DatePicker from "../../components/DatePicker/DatePicker";
import RestockPanel from "../../components/RestockPanel/RestockPanel";
import RecentMovementsPanel from "../../components/RecentMovementsPanel/RecentMovementsPanel";
import StockMovementForm from "../../components/StockMovementForm/StockMovementForm";
import {
    getInventorySummaryApi, getStockMovementsApi, getStockPositionsApi, registerStockMovementApi,
} from "../../api/inventoryApi";
import { getProductOptionsApi } from "../../api/productApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { MOVEMENT_TYPES, STOCK_STATUSES, labelOf } from "../../utils/labels";
import { formatCurrency, formatDate, formatQuantityWithUnit } from "../../utils/format";
import styles from "./Inventory.module.css";

// Single tab, only so the top follows the same layout as the other modules.
const INVENTORY_TABS = [{ value: "inventory", label: "Estoque" }];

function signedQuantity(movement) {
    const quantity = Number(movement.quantity);
    return `${quantity >= 0 ? "+" : "−"} ${formatQuantityWithUnit(Math.abs(quantity), movement.unitOfMeasurement)}`;
}

function toRestockItem(position) {
    const missing = Math.max(Number(position.minimumStock ?? 0) - Number(position.quantity), 0);
    return {
        id: position.productId,
        product: position.name,
        quantity: formatQuantityWithUnit(position.quantity, position.unitOfMeasurement),
        minimum: formatQuantityWithUnit(position.minimumStock ?? 0, position.unitOfMeasurement),
        missing: formatQuantityWithUnit(missing, position.unitOfMeasurement),
    };
}

function toRecentMovement(movement) {
    return {
        id: movement.id,
        product: movement.productName,
        type: labelOf(MOVEMENT_TYPES, movement.movementType),
        date: formatDate(movement.movementDate),
        quantity: signedQuantity(movement),
        entry: Number(movement.quantity) >= 0,
        user: movement.createdByName || "-",
    };
}

function toOptions(list) {
    return list.map((item) => ({ value: item.id, label: item.name }));
}

export default function Inventory() {

    const showError = useError();

    const [retryKey, retry] = useRetry();

    const [activeTab, setActiveTab] = useState("current");
    const [summary, setSummary] = useState(null);
    const [products, setProducts] = useState([]);
    const [restockItems, setRestockItems] = useState([]);
    const [recentMovements, setRecentMovements] = useState([]);
    const [loadingSide, setLoadingSide] = useState(true);
    const [modal, setModal] = useState(null);

    const stock = usePagedList(getStockPositionsApi, {
        initialSort: { field: "name", direction: "asc" },
        errorTitle: "Erro ao carregar estoque",
        errorMessage: "Não foi possível carregar o estoque.",
    });

    const movements = usePagedList(getStockMovementsApi, {
        initialSort: { field: "movementDate", direction: "desc" },
        errorTitle: "Erro ao carregar histórico",
        errorMessage: "Não foi possível carregar o histórico de movimentações.",
    });

    const loadSummary = useCallback(async () => {
        try {
            setSummary(await getInventorySummaryApi());
        } catch (error) {
            showError({ title: "Erro ao carregar resumo", defaultMessage: "Não foi possível carregar o resumo do estoque.", error, retry });
        }
    }, [showError, retry]);

    const loadSide = useCallback(async () => {
        try {
            const [lowStock, latest] = await Promise.all([
                getStockPositionsApi({ size: 100, stockStatus: ["BELOW_MINIMUM", "OUT_OF_STOCK"] }),
                getStockMovementsApi({ size: 4 }),
            ]);
            setRestockItems(lowStock.content.filter((position) => position.minimumStock != null).map(toRestockItem));
            setRecentMovements(latest.content.map(toRecentMovement));
        } catch (error) {
            showError({ title: "Erro ao carregar painéis", defaultMessage: "Não foi possível carregar a reposição e as movimentações recentes.", error, retry });
        } finally {
            setLoadingSide(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        loadSummary();
        loadSide();
        getProductOptionsApi().then(setProducts).catch(() => {});
    }, [retryKey, loadSummary, loadSide]);

    async function saveMovement(data) {
        try {
            await registerStockMovementApi(data);
            setModal(null);
            await Promise.all([loadSummary(), loadSide(), stock.reload(), movements.reload()]);
        } catch (error) {
            showError({ title: "Erro ao registrar movimentação", defaultMessage: "Não foi possível registrar a movimentação.", error, closeLabel: "Revisar movimentação" });
        }
    }

    function setSearch(text) {
        stock.setSearch(text);
        movements.setSearch(text);
    }

    const stockColumns = [
        { title: "Produto", field: "name", sortField: "name", filter: stock.columnFilter("productIds", toOptions(products)) },
        { title: "Quantidade", field: "quantityText", sortField: "quantity" },
        { title: "Estoque mínimo", field: "minimumText", sortField: "minimumStock" },
        { title: "Situação", field: "stockStatus", status: STOCK_STATUSES, filter: stock.columnFilter("stockStatus", STOCK_STATUSES) },
        { title: "Preço", field: "priceText" },
        { title: "Valor em estoque", field: "valueText", sortField: "stockValue" },
    ];

    const stockRows = stock.rows.map((position) => ({
        ...position,
        id: position.productId,
        quantityText: formatQuantityWithUnit(position.quantity, position.unitOfMeasurement),
        minimumText: position.minimumStock != null ? formatQuantityWithUnit(position.minimumStock, position.unitOfMeasurement) : "-",
        priceText: formatCurrency(position.unitPrice),
        valueText: formatCurrency(position.stockValue),
    }));

    const movementColumns = [
        { title: "Data", field: "dateText", sortField: "movementDate" },
        { title: "Produto", field: "productName", filter: movements.columnFilter("productIds", toOptions(products)) },
        { title: "Movimentação", field: "typeText", filter: movements.columnFilter("types", MOVEMENT_TYPES) },
        { title: "Quantidade", field: "quantityText", sortField: "quantity" },
        { title: "Saldo depois", field: "balanceText" },
        { title: "Responsável", field: "userText" },
        { title: "Observação", field: "observationText" },
    ];

    const movementRows = movements.rows.map((movement) => ({
        ...movement,
        dateText: formatDate(movement.movementDate),
        typeText: labelOf(MOVEMENT_TYPES, movement.movementType),
        quantityText: signedQuantity(movement),
        balanceText: formatQuantityWithUnit(movement.balanceAfter, movement.unitOfMeasurement),
        userText: movement.createdByName || "-",
        observationText: [movement.orderNumber && `Venda nº ${movement.orderNumber}`, movement.observation].filter(Boolean).join(" · ") || "-",
    }));

    const lowStock = (summary?.belowMinimum ?? 0) + (summary?.outOfStock ?? 0);

    return (
        <div className={styles.stock}>
            <div className={styles.top}>
                <Tabs tabs={INVENTORY_TABS} activeTab="inventory" label="Seções de estoque" />
                <div className={styles.topInputs}>
                    <SearchField name={activeTab === "current" ? "produto" : "movimentação"} value={stock.search} onChange={setSearch} />
                    <ReportsButton report={activeTab === "current" ? "stock-position" : "stock-movements"} />
                    <CreateButton label="Registrar movimentação" icon={LuArrowLeftRight} onClick={() => setModal({ productId: null })} />
                </div>
            </div>

            <div className={styles.cards}>
                <KpiCard description="Produtos ativos" value={summary?.activeProducts ?? "-"} />
                <KpiCard description="Para repor" value={summary ? lowStock : "-"} highlight={lowStock > 0} />
                <KpiCard description="Valor total em estoque" value={summary ? formatCurrency(summary.totalValue) : "-"} />
            </div>

            <div className={styles.grid}>
                <div className={styles.panel}>
                    <div className={styles.tabs}>
                        <button className={`${styles.tab} ${activeTab === "current" ? styles.activeTab : ""}`} onClick={() => setActiveTab("current")}>
                            Estoque atual
                        </button>
                        <button className={`${styles.tab} ${activeTab === "history" ? styles.activeTab : ""}`} onClick={() => setActiveTab("history")}>
                            Histórico de movimentações
                        </button>
                    </div>

                    {activeTab === "current" ? (
                        <>
                            <DataTable
                                columns={stockColumns}
                                data={stockRows}
                                actions={[{ title: "Registrar movimentação", Icon: LuArrowLeftRight, onClick: (row) => setModal({ productId: row.productId }) }]}
                                sort={stock.sort}
                                onSort={stock.toggleSort}
                                loading={stock.loading}
                                emptyMessage="Nenhum produto encontrado."
                            />
                            <div className={styles.pagination}>
                                <Pagination
                                    currentPage={stock.page}
                                    totalPages={stock.totalPages}
                                    totalElements={stock.totalElements}
                                    pageSize={stock.pageSize}
                                    onPageChange={stock.setPage}
                                />
                            </div>
                        </>
                    ) : (
                        <>
                            <div className={styles.periodFilters}>
                                <div className={styles.dateGroup}>
                                    <label>De</label>
                                    <DatePicker value={movements.filters.startDate ?? ""} onChange={(date) => movements.setFilter("startDate", date)} placeholder="dd/mm/aaaa" />
                                </div>
                                <div className={styles.dateGroup}>
                                    <label>Até</label>
                                    <DatePicker value={movements.filters.endDate ?? ""} onChange={(date) => movements.setFilter("endDate", date)} placeholder="dd/mm/aaaa" />
                                </div>
                            </div>
                            <DataTable
                                columns={movementColumns}
                                data={movementRows}
                                sort={movements.sort}
                                onSort={movements.toggleSort}
                                loading={movements.loading}
                                emptyMessage="Nenhuma movimentação encontrada."
                            />
                            <div className={styles.pagination}>
                                <Pagination
                                    currentPage={movements.page}
                                    totalPages={movements.totalPages}
                                    totalElements={movements.totalElements}
                                    pageSize={movements.pageSize}
                                    onPageChange={movements.setPage}
                                />
                            </div>
                        </>
                    )}
                </div>

                <div className={styles.side}>
                    <RestockPanel
                        items={restockItems.slice(0, 5)}
                        total={restockItems.length}
                        loading={loadingSide}
                        onRegisterEntry={() => setModal({ productId: null })}
                    />
                    <RecentMovementsPanel movements={recentMovements} loading={loadingSide} onViewHistory={() => setActiveTab("history")} />
                </div>
            </div>

            <Modal open={modal !== null} onClose={() => setModal(null)}>
                <StockMovementForm
                    title="Registrar movimentação"
                    preselectedProductId={modal?.productId}
                    onSave={saveMovement}
                    onCancel={() => setModal(null)}
                />
            </Modal>
        </div>
    );
}
