import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuUserRound } from "react-icons/lu";
import { CiLock } from "react-icons/ci";
import { VscEye, VscEyeClosed } from "react-icons/vsc";
import logo from "../../assets/images/logo.png";
import { loginApi } from "../../api/authApi";
import { saveSession } from "../../utils/session";
import { extractErrorMessage } from "../../utils/errors";
import styles from "./Login.module.css";

export default function Login() {

    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [emailFocused, setEmailFocused] = useState(false);
    const [passwordFocused, setPasswordFocused] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [invalidCredentials, setInvalidCredentials] = useState(false);
    const [serverError, setServerError] = useState("");
    const [sending, setSending] = useState(false);

    const showEmailIcon = !emailFocused && email === "";
    const showPasswordIcon = !passwordFocused && password === "";

    async function login() {
        setInvalidCredentials(false);
        setServerError("");
        setSending(true);

        try {
            const session = await loginApi(email, password);
            saveSession(session);
            navigate(session.user.mustChangePassword ? "/trocar-senha" : "/inicio");
        } catch (error) {
            if (error.status === 401) {
                setInvalidCredentials(true);
            } else {
                setServerError(extractErrorMessage(error, "Não foi possível entrar."));
            }
        } finally {
            setSending(false);
        }
    }

    return (
        <form
            className={styles.container}
            onSubmit={(e) => {
                e.preventDefault();
                login();
            }}
        >
            <img className={styles.logo} src={logo} alt="Logo SafraForge" />
            <p className={styles.title}>Boas-vindas ao SafraForge</p>

            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    {showEmailIcon && <LuUserRound className={styles.icon} strokeWidth={1.5} />}
                    <input
                        className={`${showEmailIcon ? styles.withIcon : ""} ${invalidCredentials ? styles.invalid : ""}`}
                        type="email"
                        placeholder="E-mail"
                        aria-label="E-mail"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        onFocus={() => setEmailFocused(true)}
                        onBlur={() => setEmailFocused(false)}
                    />
                </div>
            </div>

            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    {showPasswordIcon && <CiLock className={styles.icon} strokeWidth={0.4} />}
                    <input
                        className={`${showPasswordIcon ? styles.withIcon : ""} ${invalidCredentials ? styles.invalid : ""}`}
                        type={showPassword ? "text" : "password"}
                        placeholder="Senha"
                        aria-label="Senha"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onFocus={() => setPasswordFocused(true)}
                        onBlur={() => setPasswordFocused(false)}
                    />
                    <button
                        type="button"
                        className={styles.passwordToggle}
                        onClick={() => setShowPassword((current) => !current)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    >
                        {showPassword
                            ? <VscEye className={styles.passwordToggleIcon} />
                            : <VscEyeClosed className={styles.passwordToggleIcon} />}
                    </button>
                </div>
                {invalidCredentials && <p className={styles.invalidFieldMessage}>Email ou senha inválidos</p>}
                {serverError && <p className={styles.invalidFieldMessage}>{serverError}</p>}
            </div>

            <div className={styles.forgotPasswordContainer}>
                <Link to="/recuperar-senha" className={styles.forgotPassword}>
                    Esqueceu a senha?
                </Link>
            </div>

            <button type="submit" className={styles.loginButton} disabled={sending}>
                {sending ? "Entrando..." : "Entrar"}
            </button>
        </form>
    );
}
