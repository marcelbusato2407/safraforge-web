import { GREEN_SCALE, scaleColor } from "../../utils/chartColors";
import { formatCurrency } from "../../utils/format";
import { formatCompactMoney, pluralizeSales } from "../../utils/salesStatistics";
import styles from "./WeekdayHeatmap.module.css";

export default function WeekdayHeatmap({ days }) {

    const maximum = Math.max(...days.map((day) => day.value), 0);
    const bestDay = maximum > 0 ? days.find((day) => day.value === maximum) : null;

    return (
        <div className={styles.container}>
            <p className={styles.summary}>
                {bestDay ? (
                    <>O dia da semana que mais vende é <strong>{bestDay.long.toLowerCase()}</strong>.</>
                ) : (
                    "Nenhuma venda encontrada neste período."
                )}
            </p>

            <ul className={styles.grid}>
                {days.map((day) => {
                    const hasSales = day.value > 0;
                    const color = hasSales ? scaleColor(day.value / maximum) : null;
                    const description = `${day.long}: ${formatCurrency(day.value)} em ${pluralizeSales(day.orders)}`;

                    return (
                        <li key={day.index} className={styles.day} title={description} aria-label={description} tabIndex={0}>
                            <span className={`${styles.name} ${day === bestDay ? styles.highlightName : ""}`}>{day.short}</span>

                            <span
                                className={`${styles.cell} ${!hasSales ? styles.emptyCell : ""}`}
                                style={color ? { backgroundColor: color.background, color: color.lightText ? "var(--white)" : "var(--black-soft)" } : undefined}
                            >
                                {hasSales ? formatCompactMoney(day.value) : "—"}
                            </span>

                            <span className={styles.quantity}>{pluralizeSales(day.orders)}</span>
                        </li>
                    );
                })}
            </ul>

            <div className={styles.scale} aria-hidden="true">
                <span>Menos</span>
                <span className={styles.colorScale}>
                    {GREEN_SCALE.map((color) => (
                        <span key={color} style={{ backgroundColor: color }} />
                    ))}
                </span>
                <span>Mais</span>
            </div>
        </div>
    );
}
