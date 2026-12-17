import { LuPlus } from "react-icons/lu";
import styles from "./RestockPanel.module.css";

// items: { id, product, minimum, quantity, missing } — products below the minimum stock.
export default function RestockPanel({ items, total, loading, onRegisterEntry }) {
    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.title}>Repor em breve</span>
                {!loading && total > 0 && (
                    <span className={styles.count}>{total} {total === 1 ? "produto" : "produtos"}</span>
                )}
            </div>

            {loading && <p className={styles.emptyMessage}>Carregando...</p>}

            {!loading && items.length === 0 && <p className={styles.emptyMessage}>Nenhum produto abaixo do mínimo.</p>}

            {!loading && items.length > 0 && (
                <ul className={styles.list}>
                    {items.map((item) => (
                        <li className={styles.item} key={item.id}>
                            <div className={styles.text}>
                                <span className={styles.product}>{item.product}</span>
                                <span className={styles.detail}>Mínimo: {item.minimum}</span>
                            </div>
                            <div className={styles.quantity}>
                                <span className={styles.balance}>{item.quantity}</span>
                                <span className={styles.detail}>faltam {item.missing}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            {onRegisterEntry && (
                <button className={styles.button} onClick={onRegisterEntry}>
                    <LuPlus size={18} />
                    Registrar entrada
                </button>
            )}
        </div>
    );
}
