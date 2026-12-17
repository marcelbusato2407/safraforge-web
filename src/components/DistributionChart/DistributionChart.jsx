import { useState } from "react";
import { LuCheck } from "react-icons/lu";
import { formatPercentage, pluralizeSales } from "../../utils/salesStatistics";
import styles from "./DistributionChart.module.css";

// items: { id, label, value, orders }; colors: { [id]: color }.
export default function DistributionChart({ items, colors, selected = [], onSelect, formatValue }) {

    const [focusedId, setFocusedId] = useState(null);

    const total = items.reduce((sum, item) => sum + item.value, 0);
    const hasSelection = selected.length > 0;
    const withValue = items.filter((item) => item.value > 0);

    function isFaded(item) {
        if (focusedId !== null) return item.id !== focusedId;
        return hasSelection && !selected.includes(item.id);
    }

    return (
        <div className={styles.container}>
            <div className={styles.bar} aria-hidden="true">
                {total === 0 && <span className={styles.emptyBar} />}

                {withValue.map((item) => (
                    <span
                        key={item.id}
                        className={`${styles.segment} ${isFaded(item) ? styles.fadedSegment : ""}`}
                        style={{ flexGrow: item.value, backgroundColor: colors[item.id] }}
                        onPointerEnter={() => setFocusedId(item.id)}
                        onPointerLeave={() => setFocusedId(null)}
                        onClick={() => onSelect(item.id)}
                    />
                ))}
            </div>

            <ul className={styles.list}>
                {items.map((item) => {
                    const isSelected = selected.includes(item.id);
                    const share = total > 0 ? item.value / total : 0;
                    const noSales = item.orders === 0 && !isSelected;

                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                className={`${styles.item} ${isSelected ? styles.selectedItem : ""} ${focusedId === item.id ? styles.focusedItem : ""} ${isFaded(item) ? styles.faded : ""}`}
                                aria-pressed={isSelected}
                                disabled={noSales}
                                onClick={() => onSelect(item.id)}
                                onPointerEnter={() => setFocusedId(item.id)}
                                onPointerLeave={() => setFocusedId(null)}
                                onFocus={() => setFocusedId(item.id)}
                                onBlur={() => setFocusedId(null)}
                            >
                                <span className={styles.key} style={{ backgroundColor: colors[item.id] }} aria-hidden="true">
                                    {isSelected && <LuCheck />}
                                </span>

                                <span className={styles.texts}>
                                    <span className={styles.name}>{item.label}</span>
                                    <span className={styles.detail}>{pluralizeSales(item.orders)}</span>
                                </span>

                                <span className={styles.numbers}>
                                    <span className={styles.value}>{formatValue(item.value)}</span>
                                    <span className={styles.percent}>{formatPercentage(share)}</span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
