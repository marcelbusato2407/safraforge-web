import { CiLock } from "react-icons/ci";
import { VscEye, VscEyeClosed } from "react-icons/vsc";
import styles from "./ResetPassword.module.css";

// New password + confirmation, shared by the reset and the forced change screens.
export default function PasswordFields({ password, confirmation, onPasswordChange, onConfirmationChange, showPassword, onToggleShow, error }) {
    return (
        <>
            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    <CiLock className={styles.icon} strokeWidth={0.4} />
                    <input
                        className={`${styles.withIcon} ${error ? styles.invalid : ""}`}
                        type={showPassword ? "text" : "password"}
                        placeholder="Nova senha"
                        aria-label="Nova senha"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => onPasswordChange(e.target.value)}
                    />
                    <button
                        type="button"
                        className={styles.passwordToggle}
                        onClick={onToggleShow}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    >
                        {showPassword
                            ? <VscEye className={styles.passwordToggleIcon} />
                            : <VscEyeClosed className={styles.passwordToggleIcon} />}
                    </button>
                </div>
            </div>

            <div className={styles.field}>
                <div className={styles.inputContainer}>
                    <CiLock className={styles.icon} strokeWidth={0.4} />
                    <input
                        className={`${styles.withIcon} ${error ? styles.invalid : ""}`}
                        type={showPassword ? "text" : "password"}
                        placeholder="Confirmar senha"
                        aria-label="Confirmar senha"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={(e) => onConfirmationChange(e.target.value)}
                    />
                </div>
                {error && <p className={styles.invalidFieldMessage}>{error}</p>}
            </div>
        </>
    );
}
