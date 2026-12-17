import { LuTriangleAlert } from "react-icons/lu";
import styles from "./KpiCard.module.css";

export default function KpiCard({ description, value, highlight = false }) {
    return (
        <div className={`${styles.card} ${highlight ? styles.highlight : ""}`}>
            {highlight && <LuTriangleAlert className={styles.highlightIcon} size={28} />}
            <span className={styles.description}>{description}</span>
            <span className={styles.value}>{value}</span>
        </div>
    );
}
