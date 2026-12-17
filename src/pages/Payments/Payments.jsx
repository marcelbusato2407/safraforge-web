import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LuBan, LuHandCoins, LuListPlus, LuPaperclip, LuPencil, LuPlus, LuRotateCcw, LuUndo2 } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import KpiCard from "../../components/KpiCard/KpiCard";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import Modal from "../../components/Modal/Modal";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import Tabs from "../../components/Tabs/Tabs";
import { InstallmentForm, InstallmentPlanForm, PaymentReceiptForm } from "../../components/PaymentForms/PaymentForms";
import {
    cancelPaymentApi, createInstallmentApi, createInstallmentPlanApi, getOpenOrdersApi, getPaymentSummaryApi, getPaymentsApi,
    receivePaymentApi, refundPaymentApi, setPaymentReceiptApi, undoPaymentApi, updateInstallmentApi,
} from "../../api/paymentApi";
import { getCustomerOptionsApi } from "../../api/customerApi";
import { uploadFileApi } from "../../api/fileApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { openFile } from "../../utils/files";
import { isAdmin } from "../../utils/session";
import { PAYMENT_METHODS, PAYMENT_STATUSES, labelOf } from "../../utils/labels";
import { formatCurrency, formatDate } from "../../utils/format";
import styles from "./Payments.module.css";

const PAYMENT_TABS = [
    { value: "installments", label: "Parcelas" },
    { value: "unplanned", label: "Vendas sem parcelas" },
];

export default function Payments() {

    const userIsAdmin = isAdmin();
    const showError = useError();
    const [retryKey, retry] = useRetry();
    const [searchParams, setSearchParams] = useSearchParams();
    const orderFilter = Number(searchParams.get("venda")) || null;
    const receiptInputRef = useRef(null);

    const [activeTab, setActiveTab] = useState("installments");
    const [summary, setSummary] = useState(null);
    const [customers, setCustomers] = useState([]);
    const [openOrders, setOpenOrders] = useState([]);
    const [loadingOpenOrders, setLoadingOpenOrders] = useState(true);

    const [modal, setModal] = useState(null);
    const [reasonAction, setReasonAction] = useState(null);
    const [reason, setReason] = useState("");
    const [undoing, setUndoing] = useState(null);
    const [receiptTarget, setReceiptTarget] = useState(null);
    const [busy, setBusy] = useState(false);

    const fetchPayments = useCallback(
        (params) => getPaymentsApi({ ...params, salesOrderId: orderFilter ?? undefined, statuses: orderFilter ? [] : params.statuses }),
        [orderFilter]
    );

    const list = usePagedList(fetchPayments, {
        initialSort: { field: "dueDate", direction: "asc" },
        initialFilters: { statuses: ["PENDING"] },
        errorTitle: "Erro ao carregar parcelas",
        errorMessage: "Não foi possível carregar as parcelas.",
    });

    const loadSummary = useCallback(async () => {
        try {
            setSummary(await getPaymentSummaryApi());
        } catch (error) {
            showError({ title: "Erro ao carregar resumo", defaultMessage: "Não foi possível carregar o resumo dos recebimentos.", error, retry });
        }
    }, [showError, retry]);

    const loadOpenOrders = useCallback(async () => {
        try {
            setLoadingOpenOrders(true);
            const orders = await getOpenOrdersApi();
            setOpenOrders(orders.filter((order) => Number(order.remainingAmount) > 0));
        } catch (error) {
            showError({ title: "Erro ao carregar vendas", defaultMessage: "Não foi possível carregar as vendas sem parcelas.", error, retry });
        } finally {
            setLoadingOpenOrders(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        loadSummary();
        loadOpenOrders();
        getCustomerOptionsApi().then(setCustomers).catch(() => {});
    }, [retryKey, loadSummary, loadOpenOrders]);

    async function refreshAll() {
        await Promise.all([list.reload(), loadSummary(), loadOpenOrders()]);
    }

    // Runs an API call and refreshes the page; keeps the modal open when it fails.
    async function run(action, errorTitle, defaultMessage) {
        try {
            setBusy(true);
            await action();
            await refreshAll();
            return true;
        } catch (error) {
            showError({ title: errorTitle, defaultMessage, error });
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function saveModal(data) {
        const calls = {
            receive: () => receivePaymentApi(modal.payment.id, data),
            edit: () => updateInstallmentApi(modal.payment.id, data),
            create: () => createInstallmentApi(modal.order.id, data),
            plan: () => createInstallmentPlanApi(modal.order.id, data),
        };
        const done = await run(calls[modal.type], "Erro ao salvar", "Não foi possível salvar a parcela.");
        if (done) setModal(null);
    }

    async function confirmReasonAction() {
        const apiCall = reasonAction.type === "refund" ? refundPaymentApi : cancelPaymentApi;
        const done = await run(() => apiCall(reasonAction.payment.id, reason.trim()), "Erro ao atualizar parcela", "Não foi possível atualizar a parcela.");
        if (done) {
            setReasonAction(null);
            setReason("");
        }
    }

    async function confirmUndo() {
        const done = await run(() => undoPaymentApi(undoing.id), "Erro ao desfazer recebimento", "Não foi possível desfazer o recebimento.");
        if (done) setUndoing(null);
    }

    function chooseReceipt(payment) {
        if (payment.receiptFileId) {
            openFile(payment.receiptFileId).catch((error) =>
                showError({ title: "Erro ao abrir comprovante", defaultMessage: "Não foi possível abrir o comprovante.", error }));
            return;
        }
        setReceiptTarget(payment);
        receiptInputRef.current.click();
    }

    async function uploadReceipt(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file || !receiptTarget) return;

        await run(async () => {
            const uploaded = await uploadFileApi(file);
            await setPaymentReceiptApi(receiptTarget.id, uploaded.id);
        }, "Erro ao enviar comprovante", "Não foi possível enviar o comprovante.");
        setReceiptTarget(null);
    }

    const columns = [
        { title: "Venda", field: "orderText" },
        { title: "Cliente", field: "customerName", filter: list.columnFilter("customerIds", customers.map((c) => ({ value: c.id, label: c.name }))) },
        { title: "Parcela", field: "installmentText" },
        { title: "Vencimento", field: "dueText", sortField: "dueDate" },
        { title: "Valor", field: "amountText", sortField: "amount" },
        { title: "Pago em", field: "paidText", sortField: "paidDate" },
        { title: "Forma", field: "methodText" },
        { title: "Situação", field: "status", status: PAYMENT_STATUSES, ...(orderFilter ? {} : { filter: list.columnFilter("statuses", PAYMENT_STATUSES) }) },
    ];

    const rows = list.rows.map((payment) => ({
        ...payment,
        orderText: `nº ${payment.orderNumber}`,
        installmentText: `${payment.installmentNumber}ª`,
        dueText: `${formatDate(payment.dueDate)}${payment.overdue ? " (atrasada)" : ""}`,
        amountText: formatCurrency(payment.amount),
        paidText: formatDate(payment.paidDate) || "-",
        methodText: labelOf(PAYMENT_METHODS, payment.paymentMethod) || "-",
    }));

    const pending = (payment) => payment.status !== "PENDING";
    const paid = (payment) => payment.status !== "PAID";

    const actions = [
        { title: "Receber", Icon: LuHandCoins, onClick: (payment) => setModal({ type: "receive", payment }), disabled: pending },
        { title: "Editar parcela", Icon: LuPencil, onClick: (payment) => setModal({ type: "edit", payment }), disabled: pending },
        { title: "Comprovante", Icon: LuPaperclip, onClick: chooseReceipt, disabled: (payment) => payment.status === "CANCELLED" },
        { title: "Desfazer recebimento", Icon: LuUndo2, onClick: setUndoing, disabled: (payment) => paid(payment) || !userIsAdmin },
        { title: "Estornar (devolver ao cliente)", Icon: LuRotateCcw, onClick: (payment) => setReasonAction({ type: "refund", payment }), disabled: paid },
        { title: "Cancelar parcela", Icon: LuBan, onClick: (payment) => setReasonAction({ type: "cancel", payment }), disabled: pending },
    ];

    const openOrderColumns = [
        { title: "Venda", field: "orderText" },
        { title: "Data", field: "dateText" },
        { title: "Cliente", field: "customerName" },
        { title: "Total", field: "totalText" },
        { title: "Já em parcelas", field: "plannedText" },
        { title: "Sem parcela", field: "remainingText" },
    ];

    const openOrderRows = openOrders.map((order) => ({
        ...order,
        orderText: `nº ${order.orderNumber}`,
        dateText: formatDate(order.orderDate),
        totalText: formatCurrency(order.totalAmount),
        plannedText: formatCurrency(order.plannedAmount),
        remainingText: formatCurrency(order.remainingAmount),
    }));

    return (
        <div className={styles.payments}>
            <div className={styles.top}>
                <Tabs tabs={PAYMENT_TABS} activeTab={activeTab} onSelect={setActiveTab} label="Seções de recebimentos" />
                <div className={styles.topInputs}>
                    {activeTab === "installments" && <SearchField name="parcela" value={list.search} onChange={list.setSearch} />}
                    <ReportsButton report={activeTab === "installments" ? "accounts-receivable" : "payments-received"} />
                </div>
            </div>

            <div className={styles.cards}>
                <KpiCard description="A receber" value={summary ? formatCurrency(summary.receivableAmount) : "-"} />
                <KpiCard
                    description={summary?.overdueInstallments ? `Em atraso (${summary.overdueInstallments})` : "Em atraso"}
                    value={summary ? formatCurrency(summary.overdueAmount) : "-"}
                    highlight={Number(summary?.overdueAmount) > 0}
                />
                <KpiCard description="Vence em 30 dias" value={summary ? formatCurrency(summary.dueNext30Days) : "-"} />
                <KpiCard description="Recebido no mês" value={summary ? formatCurrency(summary.receivedThisMonth) : "-"} />
                <KpiCard description="Vendas sem parcela" value={summary ? formatCurrency(summary.unplannedAmount) : "-"} />
            </div>

            {activeTab === "installments" && (
                <>
                    {orderFilter && (
                        <div className={styles.filterNotice}>
                            Mostrando só as parcelas de uma venda.
                            <button onClick={() => setSearchParams({}, { replace: true })}>Ver todas</button>
                        </div>
                    )}

                    <DataTable
                        columns={columns}
                        data={rows}
                        actions={actions}
                        stickyActions
                        sort={list.sort}
                        onSort={list.toggleSort}
                        loading={list.loading}
                        emptyMessage="Nenhuma parcela encontrada."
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

            {activeTab === "unplanned" && (
                <DataTable
                    columns={openOrderColumns}
                    data={openOrderRows}
                    actions={[
                        { title: "Definir parcelas", Icon: LuListPlus, onClick: (order) => setModal({ type: "plan", order }) },
                        { title: "Adicionar uma parcela", Icon: LuPlus, onClick: (order) => setModal({ type: "create", order }) },
                    ]}
                    loading={loadingOpenOrders}
                    emptyMessage="Todas as vendas confirmadas já têm parcelas para o valor total."
                />
            )}

            <input ref={receiptInputRef} type="file" accept="application/pdf,image/*" hidden onChange={uploadReceipt} />

            <Modal open={modal !== null} onClose={() => setModal(null)}>
                {modal?.type === "receive" && <PaymentReceiptForm payment={modal.payment} onSave={saveModal} onCancel={() => setModal(null)} />}
                {modal?.type === "edit" && <InstallmentForm payment={modal.payment} onSave={saveModal} onCancel={() => setModal(null)} />}
                {modal?.type === "create" && <InstallmentForm order={modal.order} onSave={saveModal} onCancel={() => setModal(null)} />}
                {modal?.type === "plan" && <InstallmentPlanForm order={modal.order} onSave={saveModal} onCancel={() => setModal(null)} />}
            </Modal>

            <ConfirmModal
                open={undoing !== null}
                title="Desfazer recebimento"
                message={undoing ? `A ${undoing.installmentNumber}ª parcela da venda nº ${undoing.orderNumber} volta a ficar pendente.` : ""}
                confirmLabel="Desfazer"
                loading={busy}
                onConfirm={confirmUndo}
                onCancel={() => setUndoing(null)}
            />

            <ConfirmModal
                open={reasonAction !== null}
                title={reasonAction?.type === "refund" ? "Estornar parcela" : "Cancelar parcela"}
                message={reasonAction?.type === "refund"
                    ? "Use quando o dinheiro foi devolvido ao cliente. O valor volta a ficar sem parcela na venda."
                    : "A parcela deixa de ser cobrada. O valor volta a ficar sem parcela na venda."}
                confirmLabel={reasonAction?.type === "refund" ? "Estornar" : "Cancelar parcela"}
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
