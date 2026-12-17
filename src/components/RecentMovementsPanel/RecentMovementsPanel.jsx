import styles from "./RecentMovementsPanel.module.css";

// movements: { id, product, type, date, quantity, entry, user }
export default function RecentMovementsPanel({ movements, loading, onViewHistory }) {
    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.title}>Movimentações recentes</span>
                <button className={styles.viewHistory} onClick={onViewHistory}>Ver histórico →</button>
            </div>

            {loading && <p className={styles.emptyMessage}>Carregando...</p>}

            {!loading && movements.length === 0 && <p className={styles.emptyMessage}>Nenhuma movimentação registrada.</p>}

            {!loading && movements.length > 0 && (
                <ul className={styles.list}>
                    {movements.map((movement) => (
                        <li className={styles.item} key={movement.id}>
                            <div className={styles.text}>
                                <span className={styles.product}>{movement.product}</span>
                                <span className={styles.detail}>{movement.type} · {movement.date}</span>
                            </div>
                            <div className={styles.quantity}>
                                <span className={movement.entry ? styles.entry : styles.exit}>{movement.quantity}</span>
                                <span className={styles.detail}>{movement.user}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
