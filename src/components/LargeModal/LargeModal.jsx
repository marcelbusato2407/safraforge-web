import { IoCloseCircleOutline } from "react-icons/io5";
import styles from "./LargeModal.module.css";

export default function LargeModal({ open, onClose, children }) {
    if (!open) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Fechar">
                    <IoCloseCircleOutline size={36} />
                </button>

                <div className={styles.content}>
                    {children}
                </div>
            </div>
        </div>
    );
}
