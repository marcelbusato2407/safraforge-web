import { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { MdPlaylistAdd } from "react-icons/md";
import {
    LuChevronRight, LuCircleCheck, LuFilePen, LuHandCoins, LuPackage, LuPackagePlus, LuTriangleAlert, LuTruck, LuUserRoundPlus,
} from "react-icons/lu";
import CreateButton from "../../components/CreateButton/CreateButton";
import KpiCard from "../../components/KpiCard/KpiCard";
import LatestSalesTable from "../../components/LatestSalesTable/LatestSalesTable";
import Modal from "../../components/Modal/Modal";
import LargeModal from "../../components/LargeModal/LargeModal";
import SalesOrderForm from "../../components/SalesOrderForm/SalesOrderForm";
import CustomerForm from "../../components/CustomerForm/CustomerForm";
import ProductForm from "../../components/ProductForm/ProductForm";
import StockMovementForm from "../../components/StockMovementForm/StockMovementForm";
import { createSalesOrderApi, getSalesOrdersApi, getSalesSummaryApi } from "../../api/salesOrderApi";
import { createCustomerApi } from "../../api/customerApi";
import { createProductApi } from "../../api/productApi";
import { getDeliveriesApi } from "../../api/deliveryApi";
import { getPaymentsApi } from "../../api/paymentApi";
import { getInventorySummaryApi, registerStockMovementApi } from "../../api/inventoryApi";
import { useError } from "../../contexts/ErrorContext";
import { getSessionUser, hasModule } from "../../utils/session";
import { addDays, formatCurrency, formatDate, parseIsoDate, today } from "../../utils/format";
import styles from "./Home.module.css";
import useRetry from "../../hooks/useRetry";

const AGENDA_DAYS = 7;
const AGENDA_LIMIT = 8;

function describeProducts(names) {
    if (!names || names.length === 0) return "-";
    if (names.length <= 2) return names.join(", ");
    return `${names[0]}, ${names[1]} +${names.length - 2}`;
}

function toLatestSale(order) {
    return {
        id: order.id,
        customer: order.customerName,
        status: order.status,
        description: `Nº ${order.orderNumber} · ${describeProducts(order.productNames)} · ${formatCurrency(order.totalAmount)} · ${formatDate(order.orderDate)}`,
    };
}

function plural(count, singular, pluralText) {
    return `${count} ${count === 1 ? singular : pluralText}`;
}

// "Hoje", "Amanhã" or "Sexta, 19/12"
function describeDay(isoDate) {
    const todayIso = today();
    if (isoDate === todayIso) return "Hoje";
    if (isoDate === addDays(todayIso, 1)) return "Amanhã";
    const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(parseIsoDate(isoDate)).replace("-feira", "");
    return `${weekday.replace(/^./, (c) => c.toUpperCase())}, ${formatDate(isoDate).slice(0, 5)}`;
}

function groupByDay(items) {
    const groups = [];
    items.forEach((item) => {
        const last = groups[groups.length - 1];
        if (last?.date === item.date) last.items.push(item);
        else groups.push({ date: item.date, items: [item] });
    });
    return groups;
}

function AlertRow({ alert }) {
    const content = (
        <>
            <span className={`${styles.alertIcon} ${alert.neutral ? styles.alertIconNeutral : ""}`}>
                <alert.Icon size={18} />
            </span>
            <span className={styles.alertText}>{alert.text}</span>
            {alert.value && <span className={styles.alertValue}>{alert.value}</span>}
            {alert.to && <LuChevronRight className={styles.chevron} size={18} />}
        </>
    );
    return alert.to
        ? <NavLink to={alert.to} className={`${styles.alert} ${styles.clickable}`}>{content}</NavLink>
        : <div className={styles.alert}>{content}</div>;
}

export default function Home() {

    const navigate = useNavigate();
    const user = getSessionUser();
    const showError = useError();
    const [retryKey, retry] = useRetry();

    const canSell = hasModule("SALES");
    const canManageInventory = hasModule("INVENTORY");
    const canDeliver = hasModule("DELIVERIES");
    const canReceive = hasModule("PAYMENTS");
    const hasAgenda = canDeliver || canReceive;

    const todayText = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
        .format(new Date())
        .replace("-feira", "")
        .replace(/^./, (c) => c.toUpperCase());

    const [salesSummary, setSalesSummary] = useState(null);
    const [inventorySummary, setInventorySummary] = useState(null);
    const [summariesLoaded, setSummariesLoaded] = useState(false);
    const [latestSales, setLatestSales] = useState([]);
    const [loadingLatestSales, setLoadingLatestSales] = useState(canSell);
    const [agenda, setAgenda] = useState([]);
    const [loadingAgenda, setLoadingAgenda] = useState(hasAgenda);
    const [openModal, setOpenModal] = useState(null);

    const loadSummaries = useCallback(async () => {
        try {
            const [sales, inventory] = await Promise.all([
                canSell ? getSalesSummaryApi() : Promise.resolve(null),
                canManageInventory ? getInventorySummaryApi() : Promise.resolve(null),
            ]);
            setSalesSummary(sales);
            setInventorySummary(inventory);
            setSummariesLoaded(true);
        } catch (error) {
            showError({
                title: "Erro ao carregar indicadores",
                defaultMessage: "Não foi possível carregar os indicadores do mês.",
                error,
                retry,
            });
        }
    }, [showError, canSell, canManageInventory, retry]);

    const loadLatestSales = useCallback(async () => {
        if (!canSell) return;

        try {
            setLoadingLatestSales(true);
            const result = await getSalesOrdersApi({ size: 5, sortBy: "orderNumber", direction: "desc" });
            setLatestSales(result.content.map(toLatestSale));
        } catch (error) {
            showError({
                title: "Erro ao carregar últimas vendas",
                defaultMessage: "Não foi possível carregar as últimas vendas.",
                error,
                retry,
            });
        } finally {
            setLoadingLatestSales(false);
        }
    }, [showError, canSell, retry]);

    // Deliveries scheduled and installments due in the next days, in date order.
    const loadAgenda = useCallback(async () => {
        if (!hasAgenda) return;

        const from = today();
        const to = addDays(from, AGENDA_DAYS - 1);
        try {
            setLoadingAgenda(true);
            const [deliveries, payments] = await Promise.all([
                canDeliver
                    ? getDeliveriesApi({ size: AGENDA_LIMIT, statuses: ["PLANNED", "IN_TRANSIT"], scheduledFrom: from, scheduledTo: to, sortBy: "scheduledDate", direction: "asc" })
                    : Promise.resolve(null),
                canReceive
                    ? getPaymentsApi({ size: AGENDA_LIMIT, statuses: ["PENDING"], dueFrom: from, dueTo: to })
                    : Promise.resolve(null),
            ]);

            const items = [
                ...(deliveries?.content ?? []).map((delivery) => ({
                    key: `delivery-${delivery.id}`,
                    date: delivery.scheduledDate,
                    Icon: LuTruck,
                    title: delivery.customerName,
                    detail: `Entrega Nº ${delivery.deliveryNumber}${delivery.status === "IN_TRANSIT" ? " · em trânsito" : ""}`,
                    to: "/entregas",
                })),
                ...(payments?.content ?? []).map((payment) => ({
                    key: `payment-${payment.id}`,
                    date: payment.dueDate,
                    Icon: LuHandCoins,
                    title: payment.customerName,
                    detail: `Parcela ${payment.installmentNumber} · venda Nº ${payment.orderNumber}`,
                    value: formatCurrency(payment.amount),
                    to: "/recebimentos",
                })),
            ].sort((a, b) => a.date.localeCompare(b.date));

            setAgenda(items.slice(0, AGENDA_LIMIT));
        } catch (error) {
            showError({
                title: "Erro ao carregar agenda",
                defaultMessage: "Não foi possível carregar as entregas e parcelas dos próximos dias.",
                error,
                retry,
            });
        } finally {
            setLoadingAgenda(false);
        }
    }, [showError, hasAgenda, canDeliver, canReceive, retry]);

    useEffect(() => {
        loadSummaries();
    }, [retryKey, loadSummaries]);

    useEffect(() => {
        loadLatestSales();
    }, [retryKey, loadLatestSales]);

    useEffect(() => {
        loadAgenda();
    }, [retryKey, loadAgenda]);

    // Saves with the given API call; on error the modal stays open so the user can review the data.
    async function save(apiCall, data, errorTitle, defaultMessage, afterSave) {
        try {
            await apiCall(data);
            setOpenModal(null);
            await afterSave?.();
        } catch (error) {
            showError({ title: errorTitle, defaultMessage, error, closeLabel: "Revisar dados" });
        }
    }

    // Always the same numbers, so the user learns where to look.
    const kpis = [];
    if (salesSummary) {
        kpis.push({ description: "Faturamento do mês", value: formatCurrency(salesSummary.revenueThisMonth) });
        kpis.push({ description: "Vendas no mês", value: salesSummary.ordersThisMonth });
        kpis.push({ description: "A receber", value: formatCurrency(salesSummary.receivableAmount) });
    }
    if (inventorySummary) {
        kpis.push({ description: "Valor em estoque", value: formatCurrency(inventorySummary.totalValue) });
    }

    // Things that need someone to act. Each one opens the module where it is solved.
    const alerts = [];
    if (salesSummary && Number(salesSummary.overdueAmount) > 0) {
        alerts.push({ Icon: LuHandCoins, text: "Parcelas em atraso", value: formatCurrency(salesSummary.overdueAmount), to: canReceive ? "/recebimentos" : null });
    }
    if (salesSummary?.lateDeliveries > 0) {
        alerts.push({ Icon: LuTruck, text: plural(salesSummary.lateDeliveries, "entrega atrasada", "entregas atrasadas"), to: canDeliver ? "/entregas" : null });
    }
    if (inventorySummary) {
        const lowStock = inventorySummary.belowMinimum + inventorySummary.outOfStock;
        if (lowStock > 0) {
            alerts.push({ Icon: LuPackage, text: plural(lowStock, "produto para repor", "produtos para repor"), to: "/estoque" });
        }
    }
    if (salesSummary?.draftOrders > 0) {
        alerts.push({ Icon: LuFilePen, text: plural(salesSummary.draftOrders, "venda em rascunho", "vendas em rascunho"), to: "/vendas", neutral: true });
    }
    const showAlerts = summariesLoaded && (salesSummary || inventorySummary);

    const shortcuts = [
        canManageInventory && { label: "Registrar entrada", Icon: MdPlaylistAdd, onClick: () => setOpenModal("movement") },
        hasModule("CUSTOMERS") && { label: "Novo cliente", Icon: LuUserRoundPlus, onClick: () => setOpenModal("customer") },
        hasModule("PRODUCTS") && { label: "Cadastrar produto", Icon: LuPackagePlus, onClick: () => setOpenModal("product") },
        canDeliver && { label: "Programar entrega", Icon: LuTruck, onClick: () => navigate("/entregas") },
        canReceive && { label: "Receber parcela", Icon: LuHandCoins, onClick: () => navigate("/recebimentos") },
    ].filter(Boolean);

    return (
        <div className={styles.home}>
            <div className={styles.top}>
                <div>
                    <h1 className={styles.title}>Olá, {user?.name?.split(" ")[0] ?? ""}</h1>
                    <p className={styles.subtitle}>{todayText} · {user?.farmName}</p>
                </div>
                {canSell && <CreateButton label="Nova venda" onClick={() => setOpenModal("order")} />}
            </div>

            {shortcuts.length > 0 && (
                <div className={styles.shortcuts} aria-label="Atalhos">
                    {shortcuts.map((shortcut) => (
                        <button key={shortcut.label} type="button" className={styles.shortcut} onClick={shortcut.onClick}>
                            <shortcut.Icon size={20} />
                            {shortcut.label}
                        </button>
                    ))}
                </div>
            )}

            {kpis.length > 0 && (
                <div className={styles.cards}>
                    {kpis.map((kpi) => (
                        <KpiCard key={kpi.description} description={kpi.description} value={kpi.value} />
                    ))}
                </div>
            )}

            {showAlerts && (
                <section className={styles.panel}>
                    <h2 className={styles.panelTitle}>Precisa de atenção</h2>
                    {alerts.length === 0 ? (
                        <div className={styles.allClear}>
                            <LuCircleCheck size={20} />
                            Tudo em dia. Nenhuma parcela, entrega ou produto pedindo atenção.
                        </div>
                    ) : (
                        <div className={styles.alerts}>
                            {alerts.map((alert) => <AlertRow key={alert.text} alert={alert} />)}
                        </div>
                    )}
                </section>
            )}

            {(hasAgenda || canSell) && (
                <div className={`${styles.grid} ${hasAgenda && canSell ? styles.twoColumns : ""}`}>
                    {hasAgenda && (
                        <section className={styles.panel}>
                            <h2 className={styles.panelTitle}>Próximos {AGENDA_DAYS} dias</h2>

                            {loadingAgenda && <p className={styles.empty}>Carregando...</p>}

                            {!loadingAgenda && agenda.length === 0 && (
                                <p className={styles.empty}>Nenhuma entrega ou parcela prevista para os próximos dias.</p>
                            )}

                            {!loadingAgenda && agenda.length > 0 && (
                                <div className={styles.agenda}>
                                    {groupByDay(agenda).map((group) => (
                                        <div key={group.date} className={styles.day}>
                                            <span className={styles.dayLabel}>{describeDay(group.date)}</span>
                                            {group.items.map((item) => (
                                                <NavLink key={item.key} to={item.to} className={styles.agendaItem}>
                                                    <item.Icon className={styles.agendaIcon} size={18} />
                                                    <span className={styles.agendaText}>
                                                        <span className={styles.agendaTitle}>{item.title}</span>
                                                        <span className={styles.agendaDetail}>{item.detail}</span>
                                                    </span>
                                                    {item.value && <span className={styles.agendaValue}>{item.value}</span>}
                                                </NavLink>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {canSell && <LatestSalesTable orders={latestSales} loading={loadingLatestSales} />}
                </div>
            )}

            <LargeModal open={openModal === "order"} onClose={() => setOpenModal(null)}>
                <SalesOrderForm
                    title="Registrar nova venda"
                    onSave={(data) => save(createSalesOrderApi, data, "Erro ao salvar venda", "Não foi possível salvar a venda.",
                        () => Promise.all([loadSummaries(), loadLatestSales()]))}
                    onCancel={() => setOpenModal(null)}
                />
            </LargeModal>

            <Modal open={openModal === "customer"} onClose={() => setOpenModal(null)}>
                <CustomerForm
                    title="Cadastrar novo cliente"
                    onSave={(data) => save(createCustomerApi, data, "Erro ao salvar cliente", "Não foi possível salvar o cliente.")}
                    onCancel={() => setOpenModal(null)}
                />
            </Modal>

            <Modal open={openModal === "movement"} onClose={() => setOpenModal(null)}>
                <StockMovementForm
                    title="Registrar movimentação"
                    onSave={(data) => save(registerStockMovementApi, data, "Erro ao registrar movimentação", "Não foi possível registrar a movimentação.", loadSummaries)}
                    onCancel={() => setOpenModal(null)}
                />
            </Modal>

            <Modal open={openModal === "product"} onClose={() => setOpenModal(null)}>
                <ProductForm
                    title="Adicionar produto"
                    onSave={(data) => save(createProductApi, data, "Erro ao salvar produto", "Não foi possível salvar o produto.")}
                    onCancel={() => setOpenModal(null)}
                />
            </Modal>
        </div>
    );
}
