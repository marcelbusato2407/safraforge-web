import { NavLink } from "react-router-dom";
import { findOption, SALES_ORDER_STATUSES } from "../../utils/labels";
import styles from "./LatestSalesTable.module.css";

// orders: { id, customer, description, status }
export default function LatestSalesTable({ orders, loading }) {
    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.title}>Últimas vendas</span>
                <NavLink to="/vendas" className={styles.viewAll}>Ver todas →</NavLink>
            </div>

            {loading && <p className={styles.emptyMessage}>Carregando...</p>}

            {!loading && orders.length === 0 && <p className={styles.emptyMessage}>Nenhuma venda registrada.</p>}

            {!loading && orders.length > 0 && (
                <ul className={styles.list}>
                    {orders.map((order, index) => {
                        const status = findOption(SALES_ORDER_STATUSES, order.status);

                        return (
                            <li className={styles.item} key={order.id}>
                                <div className={styles.content}>
                                    <div className={styles.text}>
                                        <span className={styles.customer}>{order.customer}</span>
                                        <span className={styles.description}>{order.description}</span>
                                    </div>
                                    <span className={`${styles.status} ${styles[status?.className] ?? ""}`}>
                                        {status?.label ?? order.status}
                                    </span>
                                </div>
                                {index < orders.length - 1 && <hr className={styles.row} />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
