import { useState } from "react";
import { LuLoaderCircle, LuPaperclip } from "react-icons/lu";
import DatePicker from "../DatePicker/DatePicker";
import { uploadFileApi } from "../../api/fileApi";
import useFieldErrors from "../../hooks/useFieldErrors";
import { PAYMENT_METHODS } from "../../utils/labels";
import { addDays, formatCurrency, formatDate, parseDecimal, today } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";

function FormFrame({ title, children, saving, onCancel, onSave, saveLabel }) {
    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>{title}</h2>
            </div>
            <div className={styles.scrollableBody}>
                <div className={styles.fields}>{children}</div>
            </div>
            <div className={styles.footer}>
                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                    <button className={styles.save} onClick={onSave} disabled={saving}>
                        {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                        {saving ? "Salvando..." : saveLabel}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Marks an installment as received, optionally with the receipt (photo or PDF of the Pix, deposit...).
export function PaymentReceiptForm({ payment, onSave, onCancel }) {

    const { errors, validate } = useFieldErrors();
    const [paidDate, setPaidDate] = useState(today());
    const [paymentMethod, setPaymentMethod] = useState("PIX");
    const [file, setFile] = useState(null);
    const [observation, setObservation] = useState("");
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        if (!validate(paidDate > today() ? { paidDate: "A data não pode ser no futuro" } : {})) return;

        setSaving(true);
        try {
            const receiptFileId = file ? (await uploadFileApi(file)).id : null;
            await onSave({ paidDate, paymentMethod, receiptFileId, observation: observation.trim() || null });
        } finally {
            setSaving(false);
        }
    }

    return (
        <FormFrame title="Receber parcela" saving={saving} onCancel={onCancel} onSave={handleSave} saveLabel="Confirmar recebimento">
            <div className={styles.summaryBox}>
                <div className={styles.summaryLine}><span>Venda nº {payment.orderNumber} · {payment.customerName}</span></div>
                <div className={styles.summaryLine}>
                    <span>{payment.installmentNumber}ª parcela, vence em {formatDate(payment.dueDate)}</span>
                    <strong>{formatCurrency(payment.amount)}</strong>
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.group}>
                    <label>Data do pagamento</label>
                    <DatePicker value={paidDate} onChange={setPaidDate} clearable={false} invalid={Boolean(errors.paidDate)} />
                    {errors.paidDate && <p className={styles.errorMessage}>{errors.paidDate}</p>}
                </div>
                <div className={styles.group}>
                    <label>Forma de pagamento</label>
                    <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                        {PAYMENT_METHODS.map((method) => (
                            <option key={method.value} value={method.value}>{method.label}</option>
                        ))}
                    </select>
                </div>
            </div>

            <div className={styles.group}>
                <label>Comprovante (opcional)</label>
                <label className={styles.linkButton}>
                    <LuPaperclip /> {file ? file.name : "Anexar foto ou PDF"}
                    <input type="file" accept="application/pdf,image/*" hidden onChange={(e) => setFile(e.target.files[0] ?? null)} />
                </label>
            </div>

            <div className={styles.group}>
                <label>Observação (opcional)</label>
                <textarea rows={2} value={observation} onChange={(e) => setObservation(e.target.value)} />
            </div>
        </FormFrame>
    );
}

// Creates one installment for an order, or edits a pending one (amount, due date, observation).
export function InstallmentForm({ payment, order, onSave, onCancel }) {

    const { errors, clearError, validate } = useFieldErrors();
    const [amount, setAmount] = useState(() => {
        const value = payment?.amount ?? order?.remainingAmount;
        return value != null ? String(value).replace(".", ",") : "";
    });
    const [dueDate, setDueDate] = useState(payment?.dueDate ?? addDays(today(), 30));
    const [observation, setObservation] = useState(payment?.observation ?? "");
    const [saving, setSaving] = useState(false);

    async function handleSave() {
        const value = parseDecimal(amount);
        const newErrors = {};
        if (value === null || value <= 0) newErrors.amount = "Informe um valor maior que zero";
        if (!dueDate) newErrors.dueDate = "Informe o vencimento";
        if (!validate(newErrors)) return;

        setSaving(true);
        try {
            await onSave({ amount: value, dueDate, observation: observation.trim() || null });
        } finally {
            setSaving(false);
        }
    }

    const orderNumber = payment?.orderNumber ?? order?.orderNumber;
    const customerName = payment?.customerName ?? order?.customerName;

    return (
        <FormFrame
            title={payment ? `Editar ${payment.installmentNumber}ª parcela` : "Nova parcela"}
            saving={saving}
            onCancel={onCancel}
            onSave={handleSave}
            saveLabel="Salvar"
        >
            <div className={styles.summaryBox}>
                <div className={styles.summaryLine}><span>Venda nº {orderNumber} · {customerName}</span></div>
                {order && (
                    <div className={styles.summaryLine}>
                        <span>Ainda sem parcela</span>
                        <strong>{formatCurrency(order.remainingAmount)}</strong>
                    </div>
                )}
            </div>

            <div className={styles.row}>
                <div className={styles.group}>
                    <label>Valor (R$)</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        value={amount}
                        className={errors.amount ? styles.invalid : ""}
                        onChange={(e) => {
                            setAmount(e.target.value);
                            clearError("amount");
                        }}
                    />
                    {errors.amount && <p className={styles.errorMessage}>{errors.amount}</p>}
                </div>
                <div className={styles.group}>
                    <label>Vencimento</label>
                    <DatePicker value={dueDate} onChange={setDueDate} clearable={false} invalid={Boolean(errors.dueDate)} />
                    {errors.dueDate && <p className={styles.errorMessage}>{errors.dueDate}</p>}
                </div>
            </div>

            <div className={styles.group}>
                <label>Observação (opcional)</label>
                <textarea rows={2} value={observation} onChange={(e) => setObservation(e.target.value)} />
            </div>
        </FormFrame>
    );
}

// Splits what is still unplanned in an order into monthly installments.
export function InstallmentPlanForm({ order, onSave, onCancel }) {

    const [count, setCount] = useState("1");
    const [firstDueDate, setFirstDueDate] = useState(today());
    const [firstInstallmentPaid, setFirstInstallmentPaid] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("PIX");
    const [saving, setSaving] = useState(false);

    const remaining = Number(order.remainingAmount);

    async function handleSave() {
        setSaving(true);
        try {
            await onSave({
                count: Number(count),
                firstDueDate,
                firstInstallmentPaid,
                paymentMethod: firstInstallmentPaid ? paymentMethod : null,
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <FormFrame title="Definir parcelas" saving={saving} onCancel={onCancel} onSave={handleSave} saveLabel="Criar parcelas">
            <div className={styles.summaryBox}>
                <div className={styles.summaryLine}><span>Venda nº {order.orderNumber} · {order.customerName}</span></div>
                <div className={styles.summaryLine}>
                    <span>Valor a parcelar</span>
                    <strong>{formatCurrency(remaining)}</strong>
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.group}>
                    <label>Número de parcelas</label>
                    <select value={count} onChange={(e) => setCount(e.target.value)}>
                        {Array.from({ length: 24 }, (_, index) => index + 1).map((option) => (
                            <option key={option} value={option}>
                                {option === 1 ? `À vista (${formatCurrency(remaining)})` : `${option} parcelas de ${formatCurrency(remaining / option)}`}
                            </option>
                        ))}
                    </select>
                </div>
                <div className={styles.group}>
                    <label>Vencimento da 1ª parcela</label>
                    <DatePicker value={firstDueDate} onChange={setFirstDueDate} clearable={false} />
                    <span className={styles.hint}>As outras vencem no mesmo dia dos meses seguintes.</span>
                </div>
            </div>

            <div className={styles.row}>
                <label className={styles.checkbox}>
                    <input type="checkbox" checked={firstInstallmentPaid} onChange={(e) => setFirstInstallmentPaid(e.target.checked)} />
                    A 1ª parcela já foi paga hoje
                </label>
                {firstInstallmentPaid && (
                    <div className={styles.group}>
                        <label>Forma de pagamento</label>
                        <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                            {PAYMENT_METHODS.map((method) => (
                                <option key={method.value} value={method.value}>{method.label}</option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </FormFrame>
    );
}
