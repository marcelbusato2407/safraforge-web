import { useRef } from "react";
import { LuBan, LuCheck, LuFileText, LuPencil, LuTruck, LuUpload, LuX } from "react-icons/lu";
import { StatusBadge } from "../DataTable/DataTable";
import { DELIVERY_STATUSES, RETURN_DESTINATIONS, labelOf } from "../../utils/labels";
import { formatCurrency, formatDate, formatQuantityWithUnit } from "../../utils/format";
import styles from "../../assets/styles/Details.module.css";

function Info({ label, value }) {
    return (
        <div className={styles.info}>
            <span className={styles.infoLabel}>{label}</span>
            <span className={styles.infoValue}>{value || "-"}</span>
        </div>
    );
}

// Read-only view of a delivery with the next steps allowed by its status. The actions are handled by the page.
export default function DeliveryDetail({ delivery, busy, onEdit, onDispatch, onComplete, onFail, onCancel, onUploadReceipt, onOpenFile, onOpenOrder }) {

    const receiptInputRef = useRef(null);
    const planned = delivery.status === "PLANNED";
    const inTransit = delivery.status === "IN_TRANSIT";

    function handleReceipt(event) {
        const file = event.target.files[0];
        event.target.value = "";
        if (file) onUploadReceipt(file);
    }

    return (
        <div className={styles.details}>
            <div className={styles.header}>
                <div>
                    <h2 className={styles.title}>Entrega nº {delivery.deliveryNumber}</h2>
                    <p className={styles.subtitle}>
                        <button className={styles.linkButton} onClick={onOpenOrder}>Venda nº {delivery.orderNumber}</button> · {delivery.customerName}
                    </p>
                    <div className={styles.badges}>
                        <StatusBadge options={DELIVERY_STATUSES} value={delivery.status} />
                    </div>
                </div>

                <div className={styles.actions}>
                    {planned && <button className={styles.action} disabled={busy} onClick={onEdit}><LuPencil /> Editar</button>}
                    {planned && <button className={styles.action} disabled={busy} onClick={onDispatch}><LuTruck /> Saiu para entrega</button>}
                    {(planned || inTransit) && <button className={styles.primaryAction} disabled={busy} onClick={onComplete}><LuCheck /> Registrar entrega</button>}
                    {inTransit && <button className={styles.action} disabled={busy} onClick={onFail}><LuX /> Não realizada</button>}
                    {(planned || inTransit) && <button className={styles.dangerAction} disabled={busy} onClick={onCancel}><LuBan /> Cancelar</button>}
                </div>
            </div>

            <div className={styles.body}>
                {delivery.late && <p className={styles.notice}>A data programada já passou e a entrega ainda não foi concluída.</p>}

                <div className={styles.infoGrid}>
                    <Info label="Programada para" value={formatDate(delivery.scheduledDate)} />
                    <Info label="Saiu em" value={formatDate(delivery.dispatchedDate)} />
                    <Info label="Entregue em" value={formatDate(delivery.deliveredDate)} />
                    <Info label="Quem recebeu" value={delivery.recipientName} />
                    <Info label="Motorista" value={delivery.driverName} />
                    <Info label="Placa" value={delivery.licensePlate} />
                    <Info label="Custo do frete" value={delivery.freightCost != null ? formatCurrency(delivery.freightCost) : ""} />
                    <Info label="Endereço" value={delivery.deliveryAddress} />
                    {delivery.observation && <Info label="Observação" value={delivery.observation} />}
                </div>

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTitle}>Produtos</span>
                    </div>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Produto</th>
                                <th className={styles.number}>Carregado</th>
                                <th className={styles.number}>Entregue</th>
                                <th className={styles.number}>Sobra</th>
                                <th>Destino da sobra</th>
                            </tr>
                        </thead>
                        <tbody>
                            {delivery.items.map((item) => (
                                <tr key={item.id}>
                                    <td>{item.productName}</td>
                                    <td className={styles.number}>{formatQuantityWithUnit(item.quantity, item.unitOfMeasurement)}</td>
                                    <td className={styles.number}>{item.deliveredQuantity != null ? formatQuantityWithUnit(item.deliveredQuantity, item.unitOfMeasurement) : "-"}</td>
                                    <td className={styles.number}>{Number(item.returnedQuantity) > 0 ? formatQuantityWithUnit(item.returnedQuantity, item.unitOfMeasurement) : "-"}</td>
                                    <td>{labelOf(RETURN_DESTINATIONS, item.returnDestination) || "-"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <section className={styles.section}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTitle}>Canhoto assinado</span>
                        <button className={styles.sectionLink} disabled={busy} onClick={() => receiptInputRef.current.click()}>
                            <LuUpload /> {delivery.signedReceiptFileId ? "Trocar arquivo" : "Enviar foto ou PDF"}
                        </button>
                    </div>
                    {delivery.signedReceiptFileId ? (
                        <button className={styles.linkButton} onClick={() => onOpenFile(delivery.signedReceiptFileId)}>
                            <LuFileText /> Ver canhoto
                        </button>
                    ) : (
                        <p className={styles.empty}>Nenhum canhoto enviado.</p>
                    )}
                    <input ref={receiptInputRef} type="file" accept="application/pdf,image/*" hidden onChange={handleReceipt} />
                </section>
            </div>
        </div>
    );
}
