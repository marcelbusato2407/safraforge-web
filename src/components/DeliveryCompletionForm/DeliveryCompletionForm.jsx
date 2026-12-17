import { useState } from "react";
import { LuLoaderCircle } from "react-icons/lu";
import DatePicker from "../DatePicker/DatePicker";
import useFieldErrors from "../../hooks/useFieldErrors";
import { RETURN_DESTINATIONS } from "../../utils/labels";
import { formatQuantity, parseDecimal, today, unitShort } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";

// Registers what was really delivered. Anything that came back goes to the stock again or is written off as a loss.
export default function DeliveryCompletionForm({ delivery, onSave, onCancel }) {

    const { errors, clearError, validate } = useFieldErrors();

    const [deliveredDate, setDeliveredDate] = useState(today());
    const [recipientName, setRecipientName] = useState("");
    const [observation, setObservation] = useState("");
    const [lines, setLines] = useState(() => delivery.items.map((item) => ({
        ...item,
        deliveredText: String(item.quantity).replace(".", ","),
        returnDestination: "RESTOCK",
    })));
    const [saving, setSaving] = useState(false);

    function updateLine(id, field, value) {
        setLines((current) => current.map((line) => (line.id === id ? { ...line, [field]: value } : line)));
        clearError("items");
    }

    function handleValidate() {
        const newErrors = {};
        if (!deliveredDate) newErrors.deliveredDate = "Informe a data da entrega";
        if (deliveredDate > today()) newErrors.deliveredDate = "A data não pode ser no futuro";

        lines.forEach((line) => {
            const delivered = parseDecimal(line.deliveredText);
            if (delivered === null || delivered < 0) newErrors.items = "Informe a quantidade entregue de todos os produtos";
            else if (delivered > Number(line.quantity)) newErrors.items = `"${line.productName}" não pode ter mais que o carregado`;
        });

        return validate(newErrors);
    }

    async function handleSave() {
        if (!handleValidate()) return;

        setSaving(true);
        try {
            await onSave({
                deliveredDate,
                recipientName: recipientName.trim() || null,
                observation: observation.trim() || null,
                items: lines.map((line) => {
                    const delivered = parseDecimal(line.deliveredText);
                    return {
                        deliveryItemId: line.id,
                        deliveredQuantity: delivered,
                        returnDestination: delivered < Number(line.quantity) ? line.returnDestination : null,
                    };
                }),
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>Registrar entrega nº {delivery.deliveryNumber}</h2>
            </div>

            <div className={styles.scrollableBody}>
                <div className={styles.fields}>
                    <div className={styles.row}>
                        <div className={styles.group}>
                            <label>Data da entrega</label>
                            <DatePicker value={deliveredDate} onChange={setDeliveredDate} clearable={false} invalid={Boolean(errors.deliveredDate)} />
                            {errors.deliveredDate && <p className={styles.errorMessage}>{errors.deliveredDate}</p>}
                        </div>
                        <div className={styles.group}>
                            <label>Quem recebeu (opcional)</label>
                            <input type="text" value={recipientName} maxLength={100} onChange={(e) => setRecipientName(e.target.value)} />
                        </div>
                    </div>

                    <div className={styles.sectionTitle}>
                        <span>Quanto foi entregue</span>
                    </div>

                    {lines.map((line) => {
                        const delivered = parseDecimal(line.deliveredText);
                        const returned = delivered !== null ? Number(line.quantity) - delivered : 0;

                        return (
                            <div key={line.id} className={styles.listRow}>
                                <div className={styles.group}>
                                    <label>{line.productName}</label>
                                    <span className={styles.hint}>Carregado: {formatQuantity(line.quantity)} {unitShort(line.unitOfMeasurement)}</span>
                                </div>
                                <div className={`${styles.group} ${styles.narrow}`}>
                                    <label>Entregue</label>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={line.deliveredText}
                                        onChange={(e) => updateLine(line.id, "deliveredText", e.target.value)}
                                    />
                                </div>
                                {returned > 0 && (
                                    <div className={styles.group}>
                                        <label>Sobra de {formatQuantity(returned)}</label>
                                        <select value={line.returnDestination} onChange={(e) => updateLine(line.id, "returnDestination", e.target.value)}>
                                            {RETURN_DESTINATIONS.map((option) => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                    {errors.items && <p className={styles.errorMessage}>{errors.items}</p>}

                    <div className={styles.group}>
                        <label>Observação (opcional)</label>
                        <textarea rows={2} value={observation} onChange={(e) => setObservation(e.target.value)} />
                    </div>
                </div>
            </div>

            <div className={styles.footer}>
                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                    <button className={styles.save} onClick={handleSave} disabled={saving}>
                        {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                        {saving ? "Salvando..." : "Confirmar entrega"}
                    </button>
                </div>
            </div>
        </div>
    );
}
