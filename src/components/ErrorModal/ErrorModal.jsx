import { LuCircleAlert, LuRefreshCw, LuWifiOff } from "react-icons/lu";
import Modal from "../Modal/Modal";
import styles from "./ErrorModal.module.css";

export default function ErrorModal({ error, onClose, onRetry }) {
    if (!error) return null;

    const canRetry = Object.keys(error.actions).length > 0;
    const Icon = error.offline ? LuWifiOff : LuCircleAlert;

    return (
        <div className={styles.layer}>
            <Modal open onClose={onClose} compact>
                <div className={styles.error} role="alertdialog" aria-labelledby="error-modal-title">
                    <div className={styles.icon}>
                        <Icon size={34} strokeWidth={1.8} />
                    </div>

                    <h2 id="error-modal-title" className={styles.title}>{error.title}</h2>
                    <p className={styles.message}>{error.message}</p>

                    {error.details?.length > 0 && (
                        <ul className={styles.details}>
                            {error.details.map((detail) => (
                                <li key={detail}>{detail}</li>
                            ))}
                        </ul>
                    )}

                    <div className={styles.buttons}>
                        {canRetry ? (
                            <>
                                <button type="button" className={styles.close} onClick={onClose}>
                                    Fechar
                                </button>
                                <button type="button" className={styles.main} onClick={onRetry} autoFocus>
                                    <LuRefreshCw />
                                    Tentar novamente
                                </button>
                            </>
                        ) : (
                            <button type="button" className={styles.main} onClick={onClose} autoFocus>
                                {error.closeLabel ?? "Entendi"}
                            </button>
                        )}
                    </div>
                </div>
            </Modal>
        </div>
    );
}
