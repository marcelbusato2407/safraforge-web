import { useCallback, useEffect, useState } from "react";
import ImageField from "../../components/ImageField/ImageField";
import { getMeApi } from "../../api/authApi";
import { getFarmApi, updateFarmApi } from "../../api/farmApi";
import { uploadFileApi } from "../../api/fileApi";
import { useError } from "../../contexts/ErrorContext";
import useFileUrl from "../../hooks/useFileUrl";
import { updateSessionUser } from "../../utils/session";
import { formatDocument, formatPhone, formatPostalCode, onlyDigits } from "../../utils/format";
import formStyles from "../../assets/styles/Form.module.css";
import styles from "./Settings.module.css";

const TEXT_FIELDS = ["name", "stateRegistration", "email", "street", "number", "complement", "district", "city", "state"];

// Farm data printed on the contracts and reports, and the logo shown in the menu.
export default function FarmPanel() {

    const showError = useError();

    const [farm, setFarm] = useState(null);
    const [form, setForm] = useState({});
    const [logoFile, setLogoFile] = useState(null);
    const [logoPreview, setLogoPreview] = useState(null);
    const [logoRemoved, setLogoRemoved] = useState(false);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const savedLogoUrl = useFileUrl(farm?.logoFileId);

    const load = useCallback(async () => {
        try {
            const data = await getFarmApi();
            setFarm(data);
            setForm({
                ...Object.fromEntries(TEXT_FIELDS.map((field) => [field, data[field] ?? ""])),
                document: formatDocument(data.document),
                phoneNumber: formatPhone(data.phoneNumber),
                postalCode: formatPostalCode(data.postalCode),
            });
        } catch (error) {
            showError({ title: "Erro ao carregar fazenda", defaultMessage: "Não foi possível carregar os dados da fazenda.", error, retry: load });
        }
    }, [showError]);

    useEffect(() => {
        load();
    }, [load]);

    function update(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
        setSaved(false);
    }

    async function save() {
        setSaving(true);
        try {
            let logoFileId = logoRemoved ? null : farm.logoFileId;
            if (logoFile) logoFileId = (await uploadFileApi(logoFile)).id;

            const data = Object.fromEntries(TEXT_FIELDS.map((field) => [field, form[field].trim() || null]));
            const updated = await updateFarmApi({
                ...data,
                state: data.state?.toUpperCase() ?? null,
                document: onlyDigits(form.document) || null,
                phoneNumber: onlyDigits(form.phoneNumber) || null,
                postalCode: onlyDigits(form.postalCode) || null,
                logoFileId,
            });

            setFarm(updated);
            setLogoFile(null);
            setLogoPreview(null);
            setLogoRemoved(false);
            updateSessionUser(await getMeApi());
            setSaved(true);
        } catch (error) {
            showError({ title: "Erro ao salvar fazenda", defaultMessage: "Não foi possível salvar os dados da fazenda.", error });
        } finally {
            setSaving(false);
        }
    }

    if (!farm) return <p className={formStyles.hint}>Carregando...</p>;

    const input = (field, label, props = {}) => (
        <div className={formStyles.group}>
            <label>{label}</label>
            <input type="text" value={form[field]} onChange={(e) => update(field, props.format ? props.format(e.target.value) : e.target.value)} maxLength={props.maxLength} />
        </div>
    );

    return (
        <div className={styles.sections}>
            <section className={styles.section}>
                <div>
                    <h2 className={styles.sectionTitle}>Dados da fazenda</h2>
                    <p className={styles.sectionDescription}>Identificação e contato que aparecem nos contratos e relatórios.</p>
                </div>
                <div className={styles.card}>
                    <div className={`${formStyles.fields} ${styles.cardBody}`}>
                        {input("name", "Nome da fazenda", { maxLength: 100 })}
                        <div className={formStyles.row}>
                            {input("document", "CPF ou CNPJ", { format: formatDocument })}
                            {input("stateRegistration", "Inscrição estadual", { maxLength: 20 })}
                        </div>
                        <div className={formStyles.row}>
                            {input("phoneNumber", "Telefone", { format: formatPhone })}
                            {input("email", "Email", { maxLength: 254 })}
                        </div>
                    </div>
                </div>
            </section>

            <section className={styles.section}>
                <div>
                    <h2 className={styles.sectionTitle}>Logo</h2>
                    <p className={styles.sectionDescription}>Aparece no menu, nos contratos e nos relatórios.</p>
                </div>
                <div className={styles.card}>
                    <div className={styles.cardBody}>
                        <div className={styles.logoField}>
                            <ImageField
                                value={logoPreview ?? (logoRemoved ? null : savedLogoUrl)}
                                label="Adicionar logo"
                                onSelect={(file) => {
                                    setLogoFile(file);
                                    setLogoPreview(URL.createObjectURL(file));
                                    setLogoRemoved(false);
                                    setSaved(false);
                                }}
                                onRemove={() => {
                                    setLogoFile(null);
                                    setLogoPreview(null);
                                    setLogoRemoved(true);
                                    setSaved(false);
                                }}
                            />
                        </div>
                    </div>
                </div>
            </section>

            <section className={styles.section}>
                <div>
                    <h2 className={styles.sectionTitle}>Endereço</h2>
                    <p className={styles.sectionDescription}>Endereço da fazenda impresso nos documentos.</p>
                </div>
                <div className={styles.card}>
                    <div className={`${formStyles.fields} ${styles.cardBody}`}>
                        <div className={formStyles.tripleRow}>
                            {input("postalCode", "CEP", { format: formatPostalCode })}
                            {input("city", "Cidade", { maxLength: 100 })}
                            {input("state", "Estado (sigla)", { maxLength: 2 })}
                        </div>
                        <div className={formStyles.row}>
                            {input("street", "Rua ou estrada", { maxLength: 150 })}
                            {input("number", "Número", { maxLength: 20 })}
                        </div>
                        <div className={formStyles.row}>
                            {input("district", "Bairro", { maxLength: 100 })}
                            {input("complement", "Complemento", { maxLength: 100 })}
                        </div>
                    </div>
                </div>
            </section>

            <div className={styles.pageFooter}>
                {saved && <span className={styles.success}>Dados da fazenda salvos.</span>}
                <button className={formStyles.save} onClick={save} disabled={saving || !form.name?.trim()}>
                    {saving ? "Salvando..." : "Salvar"}
                </button>
            </div>
        </div>
    );
}
