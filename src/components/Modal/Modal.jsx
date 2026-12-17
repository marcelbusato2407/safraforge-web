import { IoCloseCircleOutline } from "react-icons/io5";
import styles from "./Modal.module.css";

export default function Modal({ open, onClose, children, compact = false }) {
    if (!open) return null;

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div
                className={`${styles.modal} ${compact ? styles.compact : ""}`}
                onClick={(e) => e.stopPropagation()}
            >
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
