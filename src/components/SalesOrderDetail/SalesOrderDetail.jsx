import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LuBan, LuCheck, LuFileText, LuPencil, LuRefreshCw, LuUpload } from "react-icons/lu";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import { StatusBadge } from "../DataTable/DataTable";
import {
    attachSignedContractApi, cancelSalesOrderApi, confirmSalesOrderApi, generateContractApi, getSalesOrderApi,
} from "../../api/salesOrderApi";
import { uploadFileApi } from "../../api/fileApi";
import { useError } from "../../contexts/ErrorContext";
import { getSessionUser, hasModule, isAdmin } from "../../utils/session";
import { openFile } from "../../utils/files";
import {
    DELIVERY_PROGRESS, DELIVERY_STATUSES, PAYMENT_PROGRESS, PAYMENT_STATUSES, SALES_ORDER_STATUSES, labelOf, PAYMENT_METHODS,
} from "../../utils/labels";
import { formatCurrency, formatDate, formatDateTime, formatQuantityWithUnit } from "../../utils/format";
import styles from "../../assets/styles/Details.module.css";

function Info({ label, value }) {
    return (
        <div className={styles.info}>
            <span className={styles.infoLabel}>{label}</span>
            <span className={styles.infoValue}>{value || "-"}</span>
        </div>
    );
}

// Full view of a sale: items, installments, deliveries, contracts and history, with the actions allowed for the user.
export default function SalesOrderDetail({ orderId, onEdit, onChanged }) {

    const navigate = useNavigate();
    const showError = useError();
    const [retryKey, retry] = useRetry();
    const user = getSessionUser();
    const signedInputRef = useRef(null);

    const [order, setOrder] = useState(null);
    const [busy, setBusy] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState("");
    const [contractForUpload, setContractForUpload] = useState(null);

    const load = useCallback(async () => {
        try {
            setOrder(await getSalesOrderApi(orderId));
        } catch (error) {
            showError({ title: "Erro ao abrir venda", defaultMessage: "Não foi possível carregar a venda.", error, retry });
        }
    }, [orderId, showError, retry]);

    useEffect(() => {
        load();
    }, [retryKey, load]);

    async function run(action, errorTitle, defaultMessage) {
        try {
            setBusy(true);
            const updated = await action();
            if (updated?.id) setOrder(updated); else await load();
            onChanged?.();
            return true;
        } catch (error) {
            showError({ title: errorTitle, defaultMessage, error });
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function cancelOrder() {
        const done = await run(() => cancelSalesOrderApi(order.id, cancelReason.trim()), "Erro ao cancelar venda", "Não foi possível cancelar a venda.");
        if (done) {
            setCancelOpen(false);
            setCancelReason("");
        }
    }

    async function uploadSignedContract(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (!file || !contractForUpload) return;

        await run(async () => {
            const uploaded = await uploadFileApi(file);
            await attachSignedContractApi(order.id, contractForUpload, uploaded.id);
        }, "Erro ao enviar contrato", "Não foi possível enviar o contrato assinado.");
        setContractForUpload(null);
    }

    function chooseSignedFile(contractId) {
        setContractForUpload(contractId);
        signedInputRef.current.click();
    }

    async function open(fileId) {
        try {
            await openFile(fileId);
        } catch (error) {
            showError({ title: "Erro ao abrir arquivo", defaultMessage: "Não foi possível abrir o arquivo.", error });
        }
    }

    if (!order) {
        return <div className={styles.details}><p className={styles.empty}>Carregando venda...</p></div>;
    }

    const canManage = hasModule("SALES") && (isAdmin() || order.sellerId === user?.id);
    const isOpen = order.status === "DRAFT" || order.status === "CONFIRMED";
    const canCancel = canManage && (order.status === "DRAFT" || (order.status === "CONFIRMED" && isAdmin()));
    const hasContract = order.status === "CONFIRMED" || order.status === "COMPLETED";
    const latestContract = order.contracts[0];

    return (
        <div className={styles.details}>
            <div className={styles.header}>
                <div>
                    <h2 className={styles.title}>Venda nº {order.orderNumber}</h2>
                    <p className={styles.subtitle}>{order.customerName} · vendedor: {order.sellerName}</p>
                    <div className={styles.badges}>
                        <StatusBadge options={SALES_ORDER_STATUSES} value={order.status} />
                        {order.status !== "DRAFT" && order.status !== "CANCELLED" && (
                            <>
                                <StatusBadge options={PAYMENT_PROGRESS} value={order.paymentProgress} />
                                <StatusBadge options={DELIVERY_PROGRESS} value={order.deliveryProgress} />
                            </>
                        )}
                    </div>
                </div>

                <div className={styles.actions}>
                    {canManage && order.status === "DRAFT" && (
                        <button className={styles.primaryAction} disabled={busy}
                            onClick={() => run(() => confirmSalesOrderApi(order.id), "Erro ao confirmar venda", "Não foi possível confirmar a venda.")}>
                            <LuCheck /> Confirmar venda
                        </button>
                    )}
                    {canManage && isOpen && (
                        <button className={styles.action} disabled={busy} onClick={() => onEdit(order)}>
                            <LuPencil /> Editar
                        </button>
                    )}
                    {latestContract && (
                        <button className={styles.action} disabled={busy} onClick={() => open(latestContract.fileId)}>
                            <LuFileText /> Contrato
                        </button>
                    )}
                    {canCancel && (
                        <button className={styles.dangerAction} disabled={busy} onClick={() => setCancelOpen(true)}>
                            <LuBan /> Cancelar venda
                        </button>
                    )}
                </div>
            </div>

            <div className={styles.body}>
                {order.status === "CANCELLED" && (
                    <p className={styles.dangerNotice}>
                        Venda cancelada em {formatDateTime(order.cancelledAt)}{order.cancellationReason ? `: ${order.cancellationReason}` : "."}
                    </p>
                )}
                {order.status === "DRAFT" && (
                    <p className={styles.notice}>
                        Rascunho: o estoque ainda não foi reservado e o contrato só é gerado quando a venda for confirmada.
                    </p>
                )}
                {order.deliveryLate && <p className={styles.notice}>A previsão de entrega já passou e ainda há produtos para entregar.</p>}

                <div className={styles.infoGrid}>
                    <Info label="Data da venda" value={formatDate(order.orderDate)} />
                    <Info label="Previsão de entrega" value={formatDate(order.estimatedDeliveryDate)} />
                    <Info label="Total" value={formatCurrency(order.totalAmount)} />
                    <Info label="Falta receber" value={formatCurrency(order.pendingAmount)} />
                    {order.observation && <Info label="Observação" value={order.observation} />}
                </div>

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTitle}>Produtos</span>
                    </div>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Produto</th>
                                <th className={styles.number}>Quantidade</th>
                                <th className={styles.number}>Entregue</th>
                                <th className={styles.number}>Preço</th>
                                <th className={styles.number}>Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.items.map((item) => (
                                <tr key={item.id}>
                                    <td>{item.productName}</td>
                                    <td className={styles.number}>{formatQuantityWithUnit(item.quantity, item.unitOfMeasurement)}</td>
                                    <td className={styles.number}>{formatQuantityWithUnit(item.deliveredQuantity, item.unitOfMeasurement)}</td>
                                    <td className={styles.number}>{formatCurrency(item.unitPrice)}</td>
                                    <td className={styles.number}>{formatCurrency(item.totalAmount)}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            {Number(order.discountAmount) > 0 && (
                                <tr><td colSpan={4}>Desconto</td><td className={styles.number}>− {formatCurrency(order.discountAmount)}</td></tr>
                            )}
                            {Number(order.freightAmount) > 0 && (
                                <tr><td colSpan={4}>Frete</td><td className={styles.number}>{formatCurrency(order.freightAmount)}</td></tr>
                            )}
                            <tr><td colSpan={4}>Total da venda</td><td className={styles.number}>{formatCurrency(order.totalAmount)}</td></tr>
                        </tfoot>
                    </table>
                </section>

                {order.status !== "DRAFT" && (
                    <section className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <span className={styles.sectionTitle}>Parcelas</span>
                            {hasModule("PAYMENTS") && order.status !== "CANCELLED" && (
                                <button className={styles.sectionLink} onClick={() => navigate(`/recebimentos?venda=${order.id}`)}>
                                    Abrir em Recebimentos →
                                </button>
                            )}
                        </div>
                        {order.payments.length === 0 ? (
                            <p className={styles.empty}>Nenhuma parcela definida ainda.</p>
                        ) : (
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Parcela</th>
                                        <th>Vencimento</th>
                                        <th className={styles.number}>Valor</th>
                                        <th>Situação</th>
                                        <th>Pago em</th>
                                        <th>Forma</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.payments.map((payment) => (
                                        <tr key={payment.id}>
                                            <td>{payment.installmentNumber}ª</td>
                                            <td>{formatDate(payment.dueDate)}{payment.overdue && " (atrasada)"}</td>
                                            <td className={styles.number}>{formatCurrency(payment.amount)}</td>
                                            <td><StatusBadge options={PAYMENT_STATUSES} value={payment.status} /></td>
                                            <td>{formatDate(payment.paidDate) || "-"}</td>
                                            <td>{labelOf(PAYMENT_METHODS, payment.paymentMethod) || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </section>
                )}

                {order.status !== "DRAFT" && (
                    <section className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <span className={styles.sectionTitle}>Entregas</span>
                            {hasModule("DELIVERIES") && order.status === "CONFIRMED" && (
                                <button className={styles.sectionLink} onClick={() => navigate(`/entregas?venda=${order.id}`)}>
                                    Abrir em Entregas →
                                </button>
                            )}
                        </div>
                        {order.deliveries.length === 0 ? (
                            <p className={styles.empty}>Nenhuma entrega programada.</p>
                        ) : (
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Entrega</th>
                                        <th>Programada para</th>
                                        <th>Situação</th>
                                        <th>Entregue em</th>
                                        <th>Endereço</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.deliveries.map((delivery) => (
                                        <tr key={delivery.id}>
                                            <td>nº {delivery.deliveryNumber}</td>
                                            <td>{formatDate(delivery.scheduledDate)}</td>
                                            <td><StatusBadge options={DELIVERY_STATUSES} value={delivery.status} /></td>
                                            <td>{formatDate(delivery.deliveredDate) || "-"}</td>
                                            <td>{delivery.deliveryAddress || "-"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </section>
                )}

                {hasContract && (
                    <section className={styles.section}>
                        <div className={styles.sectionHeader}>
                            <span className={styles.sectionTitle}>Contratos</span>
                            {canManage && (
                                <button
                                    className={styles.sectionLink}
                                    disabled={busy}
                                    onClick={() => run(() => generateContractApi(order.id), "Erro ao gerar contrato", "Não foi possível gerar o contrato.")}
                                >
                                    <LuRefreshCw /> Gerar nova versão
                                </button>
                            )}
                        </div>
                        {order.needsNewContract && (
                            <p className={styles.notice}>A venda mudou depois do último contrato. Gere uma nova versão.</p>
                        )}
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Versão</th>
                                    <th>Gerado em</th>
                                    <th>Por</th>
                                    <th>Contrato</th>
                                    <th>Assinado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {order.contracts.map((contract) => (
                                    <tr key={contract.id}>
                                        <td>v{contract.version}</td>
                                        <td>{formatDateTime(contract.generatedAt)}</td>
                                        <td>{contract.generatedByName}</td>
                                        <td>
                                            <button className={styles.linkButton} onClick={() => open(contract.fileId)}>
                                                <LuFileText /> Abrir PDF
                                            </button>
                                        </td>
                                        <td>
                                            {contract.signedFileId ? (
                                                <button className={styles.linkButton} onClick={() => open(contract.signedFileId)}>
                                                    <LuFileText /> Ver assinado
                                                </button>
                                            ) : canManage ? (
                                                <button className={styles.linkButton} disabled={busy} onClick={() => chooseSignedFile(contract.id)}>
                                                    <LuUpload /> Enviar assinado
                                                </button>
                                            ) : "-"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <input ref={signedInputRef} type="file" accept="application/pdf,image/*" hidden onChange={uploadSignedContract} />
                    </section>
                )}

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTitle}>Histórico</span>
                    </div>
                    <div className={styles.timeline}>
                        {order.statusHistory.map((entry, index) => (
                            <div key={index} className={styles.timelineItem}>
                                <span className={styles.timelineDate}>{formatDateTime(entry.changedAt)}</span>
                                <span>
                                    {entry.previousStatus
                                        ? `${labelOf(SALES_ORDER_STATUSES, entry.previousStatus)} → ${labelOf(SALES_ORDER_STATUSES, entry.newStatus)}`
                                        : `Criada como ${labelOf(SALES_ORDER_STATUSES, entry.newStatus).toLowerCase()}`}
                                    {entry.changedByName && ` · ${entry.changedByName}`}
                                    {entry.observation && ` · ${entry.observation}`}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <ConfirmModal
                open={cancelOpen}
                title={`Cancelar a venda nº ${order.orderNumber}`}
                message={order.status === "CONFIRMED"
                    ? "O estoque reservado volta para o estoque, as parcelas pendentes e as entregas programadas são canceladas. Essa ação não pode ser desfeita."
                    : "O rascunho será cancelado. Essa ação não pode ser desfeita."}
                confirmLabel="Cancelar venda"
                loadingLabel="Cancelando..."
                loading={busy}
                confirmDisabled={!cancelReason.trim()}
                onConfirm={cancelOrder}
                onCancel={() => setCancelOpen(false)}
            >
                <textarea rows={3} placeholder="Motivo do cancelamento" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
            </ConfirmModal>
        </div>
    );
}
