import { LuLoaderCircle } from "react-icons/lu";
import Modal from "../Modal/Modal";
import styles from "./ConfirmModal.module.css";

// Confirmation dialog. "danger" is for actions that cannot be undone (cancel a sale...);
// children can add a field, like the reason of a cancellation.
export default function ConfirmModal({
    open, title, message, onConfirm, onCancel, loading = false, confirmLabel = "Confirmar",
    loadingLabel = "Salvando...", variant = "danger", confirmDisabled = false, children,
}) {
    return (
        <Modal open={open} onClose={onCancel}>
            <div className={styles.confirmation}>
                <h2 className={styles.title}>{title}</h2>
                {message && <p className={styles.message}>{message}</p>}
                {children && <div className={styles.extra}>{children}</div>}

                <div className={styles.buttons}>
                    <button type="button" className={styles.cancel} onClick={onCancel} disabled={loading}>
                        Voltar
                    </button>
                    <button
                        type="button"
                        className={variant === "danger" ? styles.danger : styles.primary}
                        onClick={onConfirm}
                        disabled={loading || confirmDisabled}
                    >
                        {loading && <LuLoaderCircle className={styles.loadingIcon} />}
                        {loading ? loadingLabel : confirmLabel}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
