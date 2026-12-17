import { useCallback, useEffect, useState } from "react";
import { LuLoaderCircle } from "react-icons/lu";
import SearchableSelect from "../SearchableSelect/SearchableSelect";
import DatePicker from "../DatePicker/DatePicker";
import { getProductOptionsApi } from "../../api/productApi";
import { useError } from "../../contexts/ErrorContext";
import useFieldErrors from "../../hooks/useFieldErrors";
import { MANUAL_MOVEMENT_TYPES } from "../../utils/labels";
import { formatQuantityWithUnit, parseDecimal, today } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";
import useRetry from "../../hooks/useRetry";

const QUANTITY_LABELS = {
    ENTRY: "Quantidade que entrou",
    OWN_USE: "Quantidade usada",
    LOSS: "Quantidade perdida",
    ADJUSTMENT: "Quantidade contada no estoque",
};

export default function StockMovementForm({ onSave, onCancel, title, preselectedProductId, initialType = "ENTRY" }) {

    const showError = useError();

    const [retryKey, retry] = useRetry();
    const { errors, clearError, validate } = useFieldErrors();

    const [products, setProducts] = useState([]);
    const [loadingOptions, setLoadingOptions] = useState(true);

    const [productId, setProductId] = useState(preselectedProductId ?? "");
    const [movementType, setMovementType] = useState(initialType);
    const [quantity, setQuantity] = useState("");
    const [movementDate, setMovementDate] = useState(today());
    const [observation, setObservation] = useState("");
    const [saving, setSaving] = useState(false);

    const loadOptions = useCallback(async () => {
        try {
            setLoadingOptions(true);
            setProducts(await getProductOptionsApi());
        } catch (error) {
            showError({
                title: "Erro ao carregar formulário",
                defaultMessage: "Não foi possível carregar os produtos.",
                error,
                retry,
            });
        } finally {
            setLoadingOptions(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        loadOptions();
    }, [retryKey, loadOptions]);

    const selectedProduct = products.find((product) => String(product.id) === String(productId));
    const reasonRequired = movementType === "LOSS" || movementType === "ADJUSTMENT";

    function handleValidate() {
        const newErrors = {};
        const number = parseDecimal(quantity);

        if (!productId) newErrors.product = "Selecione um produto";

        if (number === null || number < 0 || (number === 0 && movementType !== "ADJUSTMENT")) {
            newErrors.quantity = "Informe uma quantidade válida";
        }

        if (!movementDate) newErrors.movementDate = "Informe a data";
        if (reasonRequired && !observation.trim()) newErrors.observation = "Explique o motivo";

        return validate(newErrors);
    }

    async function handleSave() {
        if (!handleValidate()) return;

        setSaving(true);
        try {
            await onSave({
                productId: Number(productId),
                movementType,
                quantity: parseDecimal(quantity),
                movementDate,
                observation: observation.trim() || null,
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>{title}</h2>
            </div>

            <div className={styles.scrollableBody}>
                <div className={styles.fields}>
                    <div className={styles.group}>
                        <label>Produto</label>
                        {loadingOptions ? (
                            <span className={styles.skeletonField} />
                        ) : (
                            <SearchableSelect
                                options={products}
                                value={productId}
                                placeholder="Selecione um produto"
                                invalid={Boolean(errors.product)}
                                onSelect={(id) => {
                                    setProductId(id);
                                    clearError("product");
                                }}
                            />
                        )}
                        {selectedProduct && (
                            <span className={styles.hint}>
                                Saldo atual: {formatQuantityWithUnit(selectedProduct.stockQuantity, selectedProduct.unitOfMeasurement)}
                            </span>
                        )}
                        {errors.product && <p className={styles.errorMessage}>{errors.product}</p>}
                    </div>

                    <div className={styles.row}>
                        <div className={styles.group}>
                            <label>Tipo de lançamento</label>
                            <select value={movementType} onChange={(e) => setMovementType(e.target.value)}>
                                {MANUAL_MOVEMENT_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>{type.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.group}>
                            <label>Data</label>
                            <DatePicker value={movementDate} onChange={setMovementDate} clearable={false} invalid={Boolean(errors.movementDate)} />
                            {errors.movementDate && <p className={styles.errorMessage}>{errors.movementDate}</p>}
                        </div>
                    </div>

                    <div className={styles.group}>
                        <label>{QUANTITY_LABELS[movementType]}</label>
                        <input
                            type="text"
                            inputMode="decimal"
                            placeholder="0"
                            value={quantity}
                            className={errors.quantity ? styles.invalid : ""}
                            onChange={(e) => {
                                setQuantity(e.target.value);
                                clearError("quantity");
                            }}
                        />
                        {movementType === "ADJUSTMENT" && (
                            <span className={styles.hint}>O sistema lança a diferença entre o que foi contado e o saldo atual.</span>
                        )}
                        {errors.quantity && <p className={styles.errorMessage}>{errors.quantity}</p>}
                    </div>

                    <div className={styles.group}>
                        <label>{reasonRequired ? "Motivo" : "Observação (opcional)"}</label>
                        <textarea
                            rows={3}
                            value={observation}
                            maxLength={500}
                            placeholder={reasonRequired ? "Ex.: fardos molhados pela chuva" : ""}
                            className={errors.observation ? styles.invalid : ""}
                            onChange={(e) => {
                                setObservation(e.target.value);
                                clearError("observation");
                            }}
                        />
                        {errors.observation && <p className={styles.errorMessage}>{errors.observation}</p>}
                    </div>
                </div>
            </div>

            <div className={styles.footer}>
                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                    <button className={styles.save} onClick={handleSave} disabled={saving || loadingOptions}>
                        {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                        {saving ? "Salvando..." : "Registrar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
