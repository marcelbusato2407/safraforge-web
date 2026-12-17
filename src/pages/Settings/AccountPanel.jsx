import { useState } from "react";
import { changePasswordApi, updateProfileApi } from "../../api/authApi";
import { useError } from "../../contexts/ErrorContext";
import { getSessionUser, saveSession, updateSessionUser } from "../../utils/session";
import { formatPhone, onlyDigits } from "../../utils/format";
import { APP_MODULES } from "../../utils/labels";
import formStyles from "../../assets/styles/Form.module.css";
import styles from "./Settings.module.css";

// The logged-in user's own data and password.
export default function AccountPanel() {

    const showError = useError();
    const user = getSessionUser();

    const [name, setName] = useState(user?.name ?? "");
    const [phone, setPhone] = useState(formatPhone(user?.phoneNumber));
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileSaved, setProfileSaved] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [savingPassword, setSavingPassword] = useState(false);
    const [passwordSaved, setPasswordSaved] = useState(false);

    async function saveProfile() {
        setProfileSaved(false);
        setSavingProfile(true);
        try {
            const updated = await updateProfileApi({ name: name.trim(), phoneNumber: onlyDigits(phone) || null });
            updateSessionUser(updated);
            setProfileSaved(true);
        } catch (error) {
            showError({ title: "Erro ao salvar", defaultMessage: "Não foi possível salvar seus dados.", error });
        } finally {
            setSavingProfile(false);
        }
    }

    async function savePassword() {
        setPasswordSaved(false);
        if (newPassword.length < 8) return setPasswordError("A nova senha deve ter pelo menos 8 caracteres");
        if (newPassword !== confirmation) return setPasswordError("As senhas não coincidem");
        setPasswordError("");

        setSavingPassword(true);
        try {
            saveSession(await changePasswordApi(currentPassword, newPassword));
            setCurrentPassword("");
            setNewPassword("");
            setConfirmation("");
            setPasswordSaved(true);
        } catch (error) {
            if (error.status === 422 || error.status === 400) {
                setPasswordError(error.serverMessage ?? "Não foi possível trocar a senha");
            } else {
                showError({ title: "Erro ao trocar senha", defaultMessage: "Não foi possível trocar a senha.", error });
            }
        } finally {
            setSavingPassword(false);
        }
    }

    const modules = user?.admin ? "Administrador (todos os módulos)" : APP_MODULES.filter((module) => user?.modules?.includes(module.value)).map((module) => module.label).join(", ");

    return (
        <div className={styles.sections}>
            <section className={styles.section}>
                <div>
                    <h2 className={styles.sectionTitle}>Meus dados</h2>
                    <p className={styles.sectionDescription}>Seu nome e telefone. O email é usado para entrar no sistema e não pode ser alterado aqui.</p>
                </div>
                <div className={styles.card}>
                    <div className={`${formStyles.fields} ${styles.cardBody}`}>
                        <div className={formStyles.group}>
                            <label>Nome</label>
                            <input type="text" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
                        </div>
                        <div className={formStyles.row}>
                            <div className={formStyles.group}>
                                <label>Email</label>
                                <input type="text" value={user?.email ?? ""} disabled />
                            </div>
                            <div className={formStyles.group}>
                                <label>Telefone</label>
                                <input type="text" inputMode="numeric" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} />
                            </div>
                        </div>
                        <span className={formStyles.hint}>Acesso: {modules}</span>
                    </div>
                    <div className={styles.cardFooter}>
                        {profileSaved && <span className={styles.success}>Dados salvos.</span>}
                        <button className={formStyles.save} onClick={saveProfile} disabled={savingProfile || !name.trim()}>
                            {savingProfile ? "Salvando..." : "Salvar"}
                        </button>
                    </div>
                </div>
            </section>

            <section className={styles.section}>
                <div>
                    <h2 className={styles.sectionTitle}>Trocar senha</h2>
                    <p className={styles.sectionDescription}>Informe a senha atual e escolha uma nova com pelo menos 8 caracteres.</p>
                </div>
                <div className={styles.card}>
                    <div className={`${formStyles.fields} ${styles.cardBody}`}>
                        <div className={formStyles.group}>
                            <label>Senha atual</label>
                            <input type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                        </div>
                        <div className={formStyles.row}>
                            <div className={formStyles.group}>
                                <label>Nova senha</label>
                                <input type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                            </div>
                            <div className={formStyles.group}>
                                <label>Confirmar nova senha</label>
                                <input type="password" autoComplete="new-password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
                            </div>
                        </div>
                        {passwordError && <p className={formStyles.errorMessage}>{passwordError}</p>}
                    </div>
                    <div className={styles.cardFooter}>
                        {passwordSaved && <span className={styles.success}>Senha alterada.</span>}
                        <button className={formStyles.save} onClick={savePassword} disabled={savingPassword || !currentPassword || !newPassword}>
                            {savingPassword ? "Salvando..." : "Trocar senha"}
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
