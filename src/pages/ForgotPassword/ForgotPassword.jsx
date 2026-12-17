import { useState } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeft, LuMailCheck, LuUserRound } from "react-icons/lu";
import logo from "../../assets/images/logo.png";
import { forgotPasswordApi } from "../../api/authApi";
import { useError } from "../../contexts/ErrorContext";
import styles from "./ForgotPassword.module.css";

export default function ForgotPassword() {

    const showError = useError();

    const [email, setEmail] = useState("");
    const [emailFocused, setEmailFocused] = useState(false);
    const [emailSent, setEmailSent] = useState(false);
    const [sending, setSending] = useState(false);

    const showEmailIcon = !emailFocused && email === "";

    async function requestReset() {
        setSending(true);

        try {
            await forgotPasswordApi(email);
            setEmailSent(true);
        } catch (error) {
            showError({
                title: "Erro ao enviar email",
                defaultMessage: "Não foi possível enviar o email de recuperação.",
                error,
                retry: requestReset,
            });
        } finally {
            setSending(false);
        }
    }

    if (emailSent) {
        return (
            <div className={styles.container}>
                <img className={styles.logo} src={logo} alt="Logo SafraForge" />

                <div className={styles.statusIcon}>
                    <LuMailCheck />
                </div>
                <p className={styles.title}>Verifique seu email</p>
                <p className={styles.description}>
                    Se <strong>{email}</strong> estiver cadastrado, você vai receber as instruções para criar uma nova senha.
                    O link vale por 30 minutos. Em caso de dificuldades, fale com o administrador da sua fazenda.
                </p>

                <Link to="/" className={styles.mainButton}>
                    Voltar para o login
                </Link>
            </div>
        );
    }

    return (
        <form
            className={styles.container}
            onSubmit={(e) => {
                e.preventDefault();
                requestReset();
            }}
        >
            <img className={styles.logo} src={logo} alt="Logo SafraForge" />

            <p className={styles.title}>Esqueceu sua senha?</p>
            <p className={styles.description}>
                Informe o email da sua conta e enviaremos as instruções para criar uma nova senha.
            </p>

            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    {showEmailIcon && <LuUserRound className={styles.icon} strokeWidth={1.5} />}
                    <input
                        className={showEmailIcon ? styles.withIcon : ""}
                        type="email"
                        required
                        placeholder="E-mail"
                        aria-label="E-mail"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                    />
                </div>
            </div>

            <button type="submit" className={styles.mainButton} disabled={sending}>
                {sending ? "Enviando..." : "Enviar instruções"}
            </button>

            <Link to="/" className={styles.backLink}>
                <LuArrowLeft /> Voltar para o login
            </Link>
        </form>
    );
}
