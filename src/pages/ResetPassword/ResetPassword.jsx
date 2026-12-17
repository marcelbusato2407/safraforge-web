import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { LuArrowLeft, LuCircleAlert, LuCircleCheck } from "react-icons/lu";
import logo from "../../assets/images/logo.png";
import { resetPasswordApi } from "../../api/authApi";
import { useError } from "../../contexts/ErrorContext";
import { isTemporaryError } from "../../utils/errors";
import PasswordFields from "./PasswordFields";
import { validateNewPassword } from "../../utils/password";
import styles from "./ResetPassword.module.css";

export default function ResetPassword() {

    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const showError = useError();

    const [newPassword, setNewPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [invalidLink, setInvalidLink] = useState(!token);
    const [passwordReset, setPasswordReset] = useState(false);
    const [sending, setSending] = useState(false);

    async function resetPassword() {
        const validation = validateNewPassword(newPassword, confirmation);
        setError(validation);
        if (validation) return;

        setSending(true);

        try {
            await resetPasswordApi(token, newPassword);
            setPasswordReset(true);
        } catch (requestError) {
            if (isTemporaryError(requestError)) {
                showError({
                    title: "Erro ao redefinir senha",
                    defaultMessage: "Não foi possível redefinir sua senha.",
                    error: requestError,
                    retry: resetPassword,
                });
            } else {
                setInvalidLink(true);
            }
        } finally {
            setSending(false);
        }
    }

    if (invalidLink) {
        return (
            <div className={styles.container}>
                <img className={styles.logo} src={logo} alt="Logo SafraForge" />

                <div className={`${styles.statusIcon} ${styles.errorIcon}`}>
                    <LuCircleAlert />
                </div>
                <p className={styles.title}>Link inválido ou expirado</p>
                <p className={styles.description}>
                    Este link de redefinição não é mais válido. Solicite uma nova recuperação de senha para receber outro link.
                </p>

                <Link to="/recuperar-senha" className={styles.mainButton}>
                    Solicitar novo link
                </Link>
                <Link to="/" className={styles.backLink}>
                    <LuArrowLeft /> Voltar para o login
                </Link>
            </div>
        );
    }

    if (passwordReset) {
        return (
            <div className={styles.container}>
                <img className={styles.logo} src={logo} alt="Logo SafraForge" />

                <div className={`${styles.statusIcon} ${styles.successIcon}`}>
                    <LuCircleCheck />
                </div>
                <p className={styles.title}>Senha redefinida</p>
                <p className={styles.description}>
                    Sua senha foi alterada com sucesso. Você já pode entrar no sistema com a nova senha.
                </p>

                <Link to="/" className={styles.mainButton}>
                    Ir para o login
                </Link>
            </div>
        );
    }

    return (
        <form
            className={styles.container}
            onSubmit={(e) => {
                e.preventDefault();
                resetPassword();
            }}
        >
            <img className={styles.logo} src={logo} alt="Logo SafraForge" />

            <p className={styles.title}>Crie uma nova senha</p>
            <p className={styles.description}>A senha deve ter pelo menos 8 caracteres.</p>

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
                {sending ? "Salvando..." : "Redefinir senha"}
            </button>

            <Link to="/" className={styles.backLink}>
                <LuArrowLeft /> Voltar para o login
            </Link>
        </form>
    );
}
