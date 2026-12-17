import { useState } from "react";
import { LuLoaderCircle } from "react-icons/lu";
import ImageField from "../ImageField/ImageField";
import { uploadFileApi } from "../../api/fileApi";
import useFileUrl from "../../hooks/useFileUrl";
import useFieldErrors from "../../hooks/useFieldErrors";
import { UNITS } from "../../utils/labels";
import { parseDecimal } from "../../utils/format";
import styles from "./ProductForm.module.css";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function toText(value) {
    return value === null || value === undefined ? "" : String(value).replace(".", ",");
}

export default function ProductForm({ onSave, onCancel, title, product }) {

    const { errors, clearError, validate } = useFieldErrors();
    const savedImageUrl = useFileUrl(product?.imageFileId);

    const [name, setName] = useState(product?.name ?? "");
    const [unitPrice, setUnitPrice] = useState(toText(product?.unitPrice));
    const [unit, setUnit] = useState(product?.unitOfMeasurement ?? "BALE");
    const [minimumStock, setMinimumStock] = useState(toText(product?.minimumStock));
    const [description, setDescription] = useState(product?.description ?? "");
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [imageRemoved, setImageRemoved] = useState(false);
    const [saving, setSaving] = useState(false);

    const shownImage = imagePreview ?? (imageRemoved ? null : savedImageUrl);

    function selectImage(file) {
        if (file.size > MAX_IMAGE_BYTES) {
            validate({ ...errors, image: "A imagem deve ter no máximo 5 MB" });
            return;
        }
        clearError("image");
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
        setImageRemoved(false);
    }

    function removeImage() {
        setImageFile(null);
        setImagePreview(null);
        setImageRemoved(true);
    }

    function handleValidate() {
        const newErrors = {};
        const price = parseDecimal(unitPrice);
        const minimum = parseDecimal(minimumStock);

        if (!name.trim()) newErrors.name = "Informe o nome do produto";
        if (price === null || price < 0) newErrors.unitPrice = "Informe um preço válido";
        if (minimumStock && (minimum === null || minimum < 0)) newErrors.minimumStock = "Informe um estoque mínimo válido";

        return validate(newErrors);
    }

    async function handleSave() {
        if (!handleValidate()) return;

        setSaving(true);
        try {
            let imageFileId = imageRemoved ? null : (product?.imageFileId ?? null);

            if (imageFile) {
                const uploaded = await uploadFileApi(imageFile);
                imageFileId = uploaded.id;
            }

            await onSave({
                name: name.trim(),
                unitOfMeasurement: unit,
                unitPrice: parseDecimal(unitPrice),
                minimumStock: parseDecimal(minimumStock),
                description: description.trim() || null,
                imageFileId,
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
                        <input
                            type="text"
                            placeholder="Ex.: Feno de Tifton"
                            value={name}
                            maxLength={100}
                            className={errors.name ? styles.invalid : ""}
                            onChange={(e) => {
                                setName(e.target.value);
                                clearError("name");
                            }}
                        />
                        {errors.name && <p className={styles.errorMessage}>{errors.name}</p>}
                    </div>

                    <div className={styles.group}>
                        <label>Descrição (opcional)</label>
                        <textarea
                            rows={4}
                            placeholder="Peso médio do fardo, tipo de capim, umidade..."
                            value={description}
                            maxLength={500}
                            onChange={(e) => setDescription(e.target.value)}
                        />
                    </div>

                    <div className={styles.details}>
                        <div className={styles.image}>
                            <span className={styles.imageLabel}>Foto (opcional)</span>
                            <ImageField value={shownImage} onSelect={selectImage} onRemove={removeImage} iconSize={64} />
                            {errors.image && <p className={styles.errorMessage}>{errors.image}</p>}
                        </div>

                        <div className={styles.rightColumn}>
                            <div className={styles.group}>
                                <label>Preço por unidade (R$)</label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="0,00"
                                    value={unitPrice}
                                    className={errors.unitPrice ? styles.invalid : ""}
                                    onChange={(e) => {
                                        setUnitPrice(e.target.value);
                                        clearError("unitPrice");
                                    }}
                                />
                                {errors.unitPrice && <p className={styles.errorMessage}>{errors.unitPrice}</p>}
                            </div>

                            <div className={styles.group}>
                                <label>Unidade de venda</label>
                                <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                                    {UNITS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.group}>
                                <label>Estoque mínimo (opcional)</label>
                                <input
                                    type="text"
                                    inputMode="decimal"
                                    value={minimumStock}
                                    className={errors.minimumStock ? styles.invalid : ""}
                                    onChange={(e) => {
                                        setMinimumStock(e.target.value);
                                        clearError("minimumStock");
                                    }}
                                />
                                {errors.minimumStock && <p className={styles.errorMessage}>{errors.minimumStock}</p>}
                            </div>

                            <div className={styles.buttons}>
                                <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                                <button className={styles.save} onClick={handleSave} disabled={saving}>
                                    {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                                    {saving ? "Salvando..." : (product ? "Salvar" : "Criar")}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
