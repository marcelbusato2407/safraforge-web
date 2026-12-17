import { useState } from "react";
import { LuLoaderCircle, LuPlus, LuTrash2 } from "react-icons/lu";
import useFieldErrors from "../../hooks/useFieldErrors";
import { CUSTOMER_TYPES } from "../../utils/labels";
import { formatDocument, formatPhone, formatPostalCode, onlyDigits } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";

const EMPTY_PHONE = { number: "", whatsapp: false, primary: false };
const EMPTY_ADDRESS = { postalCode: "", street: "", number: "", complement: "", district: "", city: "", state: "", observation: "", primary: false };

function toFormPhone(phone) {
    return { ...phone, number: formatPhone(phone.number) };
}

function toFormAddress(address) {
    const fields = Object.fromEntries(Object.entries(address).map(([key, value]) => [key, value ?? ""]));
    return { ...fields, postalCode: formatPostalCode(address.postalCode), primary: address.primary };
}

// One customer with several phones and delivery addresses. The first of each list is the primary one.
export default function CustomerForm({ onSave, onCancel, title, customer }) {

    const { errors, clearError, validate } = useFieldErrors();

    const [type, setType] = useState(customer?.type ?? "INDIVIDUAL");
    const [name, setName] = useState(customer?.name ?? "");
    const [nickname, setNickname] = useState(customer?.nickname ?? "");
    const [document, setDocument] = useState(formatDocument(customer?.document));
    const [email, setEmail] = useState(customer?.email ?? "");
    const [observation, setObservation] = useState(customer?.observation ?? "");
    const [phones, setPhones] = useState(() => customer?.phoneNumbers?.length ? customer.phoneNumbers.map(toFormPhone) : [{ ...EMPTY_PHONE }]);
    const [addresses, setAddresses] = useState(() => customer?.addresses?.map(toFormAddress) ?? []);
    const [saving, setSaving] = useState(false);

    function updatePhone(index, field, value) {
        setPhones((current) => current.map((phone, i) => (i === index ? { ...phone, [field]: value } : phone)));
        clearError(`phone${index}`);
    }

    function updateAddress(index, field, value) {
        setAddresses((current) => current.map((address, i) => (i === index ? { ...address, [field]: value } : address)));
        clearError(`address${index}`);
    }

    function handleValidate() {
        const newErrors = {};
        const documentDigits = onlyDigits(document);

        if (!name.trim()) newErrors.name = "Informe o nome do cliente";

        if (documentDigits && documentDigits.length !== 11 && documentDigits.length !== 14) {
            newErrors.document = "Informe um CPF (11 números) ou CNPJ (14 números)";
        }

        if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            newErrors.email = "Informe um email válido";
        }

        phones.forEach((phone, index) => {
            const digits = onlyDigits(phone.number).length;
            if (digits < 10 || digits > 11) newErrors[`phone${index}`] = "Informe o DDD e o número";
        });

        addresses.forEach((address, index) => {
            if (!address.street.trim() || !address.city.trim() || address.state.trim().length !== 2) {
                newErrors[`address${index}`] = "Preencha pelo menos rua, cidade e a sigla do estado";
            } else if (address.postalCode && onlyDigits(address.postalCode).length !== 8) {
                newErrors[`address${index}`] = "O CEP deve ter 8 números";
            }
        });

        return validate(newErrors);
    }

    async function handleSave() {
        if (!handleValidate()) return;

        setSaving(true);
        try {
            await onSave({
                type,
                name: name.trim(),
                nickname: nickname.trim() || null,
                document: onlyDigits(document) || null,
                email: email.trim() || null,
                observation: observation.trim() || null,
                phoneNumbers: phones.map((phone, index) => ({
                    id: phone.id ?? null,
                    number: onlyDigits(phone.number),
                    whatsapp: phone.whatsapp,
                    primary: index === 0,
                })),
                addresses: addresses.map((address, index) => ({
                    id: address.id ?? null,
                    postalCode: onlyDigits(address.postalCode) || null,
                    street: address.street.trim(),
                    number: address.number.trim() || null,
                    complement: address.complement.trim() || null,
                    district: address.district.trim() || null,
                    city: address.city.trim(),
                    state: address.state.trim().toUpperCase(),
                    observation: address.observation.trim() || null,
                    primary: index === 0,
                })),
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
                        <label>Nome</label>
                        <input
                            type="text"
                            placeholder="Nome do cliente ou da empresa"
                            value={name}
                            maxLength={150}
                            className={errors.name ? styles.invalid : ""}
                            onChange={(e) => {
                                setName(e.target.value);
                                clearError("name");
                            }}
                        />
                        {errors.name && <p className={styles.errorMessage}>{errors.name}</p>}
                    </div>

                    <div className={styles.tripleRow}>
                        <div className={styles.group}>
                            <label>Tipo</label>
                            <select value={type} onChange={(e) => setType(e.target.value)}>
                                {CUSTOMER_TYPES.map((option) => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.group}>
                            <label>{type === "LEGAL_ENTITY" ? "CNPJ (opcional)" : "CPF (opcional)"}</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={document}
                                className={errors.document ? styles.invalid : ""}
                                onChange={(e) => {
                                    setDocument(formatDocument(e.target.value));
                                    clearError("document");
                                }}
                            />
                            {errors.document && <p className={styles.errorMessage}>{errors.document}</p>}
                        </div>

                        <div className={styles.group}>
                            <label>Apelido (opcional)</label>
                            <input type="text" value={nickname} maxLength={50} onChange={(e) => setNickname(e.target.value)} />
                        </div>
                    </div>

                    <div className={styles.group}>
                        <label>Email (opcional)</label>
                        <input
                            type="text"
                            placeholder="email@exemplo.com"
                            value={email}
                            maxLength={254}
                            className={errors.email ? styles.invalid : ""}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearError("email");
                            }}
                        />
                        {errors.email && <p className={styles.errorMessage}>{errors.email}</p>}
                    </div>

                    <div className={styles.sectionTitle}>
                        <span>Telefones</span>
                        <button type="button" className={styles.linkButton} onClick={() => setPhones((current) => [...current, { ...EMPTY_PHONE }])}>
                            <LuPlus /> Adicionar telefone
                        </button>
                    </div>

                    {phones.map((phone, index) => (
                        <div key={index}>
                            <div className={styles.listRow}>
                                <div className={styles.group}>
                                    <label>{index === 0 ? "Telefone principal" : `Telefone ${index + 1}`}</label>
                                    <input
                                        type="text"
                                        inputMode="numeric"
                                        placeholder="(00) 00000-0000"
                                        value={phone.number}
                                        className={errors[`phone${index}`] ? styles.invalid : ""}
                                        onChange={(e) => updatePhone(index, "number", formatPhone(e.target.value))}
                                    />
                                </div>
                                <label className={styles.checkbox}>
                                    <input type="checkbox" checked={phone.whatsapp} onChange={(e) => updatePhone(index, "whatsapp", e.target.checked)} />
                                    WhatsApp
                                </label>
                                {phones.length > 1 && (
                                    <button
                                        type="button"
                                        className={styles.removeButton}
                                        aria-label="Remover telefone"
                                        onClick={() => setPhones((current) => current.filter((_, i) => i !== index))}
                                    >
                                        <LuTrash2 size={20} />
                                    </button>
                                )}
                            </div>
                            {errors[`phone${index}`] && <p className={styles.errorMessage}>{errors[`phone${index}`]}</p>}
                        </div>
                    ))}

                    <div className={styles.sectionTitle}>
                        <span>Endereços de entrega</span>
                        <button type="button" className={styles.linkButton} onClick={() => setAddresses((current) => [...current, { ...EMPTY_ADDRESS }])}>
                            <LuPlus /> Adicionar endereço
                        </button>
                    </div>

                    {addresses.length === 0 && <span className={styles.hint}>Nenhum endereço cadastrado. Ele é usado nas entregas.</span>}

                    {addresses.map((address, index) => (
                        <div key={index} className={styles.summaryBox}>
                            <div className={styles.summaryLine}>
                                <strong>{index === 0 ? "Endereço principal" : `Endereço ${index + 1}`}</strong>
                                <button
                                    type="button"
                                    className={styles.linkButton}
                                    onClick={() => setAddresses((current) => current.filter((_, i) => i !== index))}
                                >
                                    <LuTrash2 /> Remover
                                </button>
                            </div>
                            <div className={styles.tripleRow}>
                                <div className={styles.group}>
                                    <label>CEP</label>
                                    <input type="text" inputMode="numeric" value={address.postalCode} onChange={(e) => updateAddress(index, "postalCode", formatPostalCode(e.target.value))} />
                                </div>
                                <div className={styles.group}>
                                    <label>Cidade</label>
                                    <input type="text" value={address.city} maxLength={100} onChange={(e) => updateAddress(index, "city", e.target.value)} />
                                </div>
                                <div className={styles.group}>
                                    <label>Estado (sigla)</label>
                                    <input type="text" value={address.state} maxLength={2} placeholder="SP" onChange={(e) => updateAddress(index, "state", e.target.value.toUpperCase())} />
                                </div>
                            </div>
                            <div className={styles.tripleRow}>
                                <div className={styles.group}>
                                    <label>Rua ou estrada</label>
                                    <input type="text" value={address.street} maxLength={150} onChange={(e) => updateAddress(index, "street", e.target.value)} />
                                </div>
                                <div className={styles.group}>
                                    <label>Número</label>
                                    <input type="text" value={address.number} maxLength={20} placeholder="s/n" onChange={(e) => updateAddress(index, "number", e.target.value)} />
                                </div>
                                <div className={styles.group}>
                                    <label>Bairro</label>
                                    <input type="text" value={address.district} maxLength={100} onChange={(e) => updateAddress(index, "district", e.target.value)} />
                                </div>
                            </div>
                            <div className={styles.row}>
                                <div className={styles.group}>
                                    <label>Complemento</label>
                                    <input type="text" value={address.complement} maxLength={100} onChange={(e) => updateAddress(index, "complement", e.target.value)} />
                                </div>
                                <div className={styles.group}>
                                    <label>Ponto de referência</label>
                                    <input type="text" value={address.observation} onChange={(e) => updateAddress(index, "observation", e.target.value)} />
                                </div>
                            </div>
                            {errors[`address${index}`] && <p className={styles.errorMessage}>{errors[`address${index}`]}</p>}
                        </div>
                    ))}

                    <div className={styles.group}>
                        <label>Observação (opcional)</label>
                        <textarea rows={3} value={observation} onChange={(e) => setObservation(e.target.value)} />
                    </div>
                </div>
            </div>

            <div className={styles.footer}>
                <div className={styles.buttons}>
                    <button className={styles.cancel} onClick={onCancel} disabled={saving}>Cancelar</button>
                    <button className={styles.save} onClick={handleSave} disabled={saving}>
                        {saving && <LuLoaderCircle className={styles.loadingIcon} />}
                        {saving ? "Salvando..." : "Salvar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
