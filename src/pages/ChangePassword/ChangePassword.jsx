import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { CiLock } from "react-icons/ci";
import { LuArrowLeft } from "react-icons/lu";
import logo from "../../assets/images/logo.png";
import { changePasswordApi } from "../../api/authApi";
import { extractErrorMessage } from "../../utils/errors";
import { isAuthenticated, logout, saveSession } from "../../utils/session";
import PasswordFields from "../ResetPassword/PasswordFields";
import { validateNewPassword } from "../../utils/password";
import styles from "../ResetPassword/ResetPassword.module.css";

// Shown on the first login of a user created by the admin (temporary password).
export default function ChangePassword() {

    const navigate = useNavigate();

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    if (!isAuthenticated()) {
        return <Navigate to="/" replace />;
    }

    async function changePassword() {
        const validation = validateNewPassword(newPassword, confirmation);
        setError(validation);
        if (validation) return;

        setSending(true);

        try {
            const session = await changePasswordApi(currentPassword, newPassword);
            saveSession(session);
            navigate("/inicio", { replace: true });
        } catch (requestError) {
            setError(extractErrorMessage(requestError, "Não foi possível trocar a senha."));
        } finally {
            setSending(false);
        }
    }

    function backToLogin() {
        logout();
        navigate("/");
    }

    return (
        <form
            className={styles.container}
            onSubmit={(e) => {
                e.preventDefault();
                changePassword();
            }}
        >
            <img className={styles.logo} src={logo} alt="Logo SafraForge" />

            <p className={styles.title}>Crie sua senha</p>
            <p className={styles.description}>
                Você entrou com uma senha provisória. Para continuar, escolha uma senha só sua, com pelo menos 8 caracteres.
            </p>

            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    <CiLock className={styles.icon} strokeWidth={0.4} />
                    <input
                        className={styles.withIcon}
                        type={showPassword ? "text" : "password"}
                        placeholder="Senha provisória"
                        aria-label="Senha provisória"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                </div>
            </div>

            <PasswordFields
                password={newPassword}
                confirmation={confirmation}
                onPasswordChange={setNewPassword}
                onConfirmationChange={setConfirmation}
                showPassword={showPassword}
                onToggleShow={() => setShowPassword((current) => !current)}
                error={error}
            />

            <button type="submit" className={styles.mainButton} disabled={sending}>
                {sending ? "Salvando..." : "Salvar senha"}
            </button>

            <button type="button" className={styles.backLink} onClick={backToLogin}>
                <LuArrowLeft /> Sair
            </button>
        </form>
    );
}
