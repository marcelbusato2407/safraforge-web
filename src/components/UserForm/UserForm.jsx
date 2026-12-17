import { useState } from "react";
import { LuLoaderCircle } from "react-icons/lu";
import useFieldErrors from "../../hooks/useFieldErrors";
import { APP_MODULES } from "../../utils/labels";
import { formatPhone, onlyDigits } from "../../utils/format";
import styles from "../../assets/styles/Form.module.css";

const ADMIN_MODULE = "USERS";

// Creates or edits a user. The administrator gets every module; other users only the ones checked.
export default function UserForm({ user, onSave, onCancel }) {

    const { errors, clearError, validate } = useFieldErrors();

    const [name, setName] = useState(user?.name ?? "");
    const [email, setEmail] = useState(user?.email ?? "");
    const [phone, setPhone] = useState(formatPhone(user?.phoneNumber));
    const [password, setPassword] = useState("");
    const [admin, setAdmin] = useState(user?.admin ?? false);
    const [modules, setModules] = useState(() => user?.modules?.filter((module) => module !== ADMIN_MODULE) ?? ["SALES"]);
    const [saving, setSaving] = useState(false);

    function toggleModule(value) {
        setModules((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]));
        clearError("modules");
    }

    async function handleSave() {
        const newErrors = {};
        if (!name.trim()) newErrors.name = "Informe o nome";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) newErrors.email = "Informe um email válido";
        if (!user && password.length < 8) newErrors.password = "A senha provisória deve ter pelo menos 8 caracteres";
        if (!admin && modules.length === 0) newErrors.modules = "Escolha pelo menos um módulo";
        if (!validate(newErrors)) return;

        setSaving(true);
        try {
            await onSave({
                name: name.trim(),
                email: email.trim(),
                phoneNumber: onlyDigits(phone) || null,
                ...(user ? {} : { password }),
                modules: admin ? APP_MODULES.map((module) => module.value) : modules,
            });
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className={styles.form}>
            <div className={styles.header}>
                <h2 className={styles.title}>{user ? "Editar usuário" : "Novo usuário"}</h2>
            </div>

            <div className={styles.scrollableBody}>
                <div className={styles.fields}>
                    <div className={styles.group}>
                        <label>Nome</label>
                        <input type="text" value={name} maxLength={100} className={errors.name ? styles.invalid : ""}
                            onChange={(e) => { setName(e.target.value); clearError("name"); }} />
                        {errors.name && <p className={styles.errorMessage}>{errors.name}</p>}
                    </div>

                    <div className={styles.row}>
                        <div className={styles.group}>
                            <label>Email (usado para entrar)</label>
                            <input type="text" value={email} maxLength={254} className={errors.email ? styles.invalid : ""}
                                onChange={(e) => { setEmail(e.target.value); clearError("email"); }} />
                            {errors.email && <p className={styles.errorMessage}>{errors.email}</p>}
                        </div>
                        <div className={styles.group}>
                            <label>Telefone (opcional)</label>
                            <input type="text" inputMode="numeric" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} />
                        </div>
                    </div>

                    {!user && (
                        <div className={styles.group}>
                            <label>Senha provisória</label>
                            <input type="text" value={password} className={errors.password ? styles.invalid : ""}
                                onChange={(e) => { setPassword(e.target.value); clearError("password"); }} />
                            <span className={styles.hint}>No primeiro acesso a pessoa vai criar a própria senha.</span>
                            {errors.password && <p className={styles.errorMessage}>{errors.password}</p>}
                        </div>
                    )}

                    <div className={styles.sectionTitle}>
                        <span>O que a pessoa pode acessar</span>
                    </div>

                    <label className={styles.checkbox}>
                        <input type="checkbox" checked={admin} onChange={(e) => setAdmin(e.target.checked)} />
                        Administrador: acessa tudo, cuida dos usuários e dos dados da fazenda
                    </label>

                    {!admin && (
                        <div className={styles.checkboxGrid}>
                            {APP_MODULES.filter((module) => module.value !== ADMIN_MODULE).map((module) => (
                                <label key={module.value} className={styles.checkbox}>
                                    <input type="checkbox" checked={modules.includes(module.value)} onChange={() => toggleModule(module.value)} />
                                    {module.label}
                                </label>
                            ))}
                        </div>
                    )}
                    {errors.modules && <p className={styles.errorMessage}>{errors.modules}</p>}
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
