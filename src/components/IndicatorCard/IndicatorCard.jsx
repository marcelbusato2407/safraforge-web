import styles from "./IndicatorCard.module.css";

export default function IndicatorCard({ title, value, detail }) {
    return (
        <div className={styles.card}>
            <span className={styles.title}>{title}</span>
            <span className={styles.value}>{value}</span>
            {detail && <span className={styles.detail}>{detail}</span>}
        </div>
    );
}
