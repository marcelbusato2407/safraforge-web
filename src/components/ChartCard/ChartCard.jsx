import styles from "./ChartCard.module.css";

export default function ChartCard({ title, subtitle, actions, footer, children, className = "" }) {
    return (
        <section className={`${styles.card} ${className}`}>
            <header className={styles.header}>
                <div className={styles.texts}>
                    <h2 className={styles.title}>{title}</h2>
                    {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
                </div>
                {actions && <div className={styles.actions}>{actions}</div>}
            </header>

            <div className={styles.content}>{children}</div>

            {footer && <footer className={styles.footer}>{footer}</footer>}
        </section>
    );
}
