import { useState } from "react";
import { LuCheck, LuChevronDown, LuChevronUp } from "react-icons/lu";
import { pluralizeSales } from "../../utils/salesStatistics";
import styles from "./RankingChart.module.css";

// items: { id, label, value, orders }. Clicking an item toggles it as a filter.
export default function RankingChart({ items, selected = [], onSelect, formatValue, limit = 6, emptyText = "Nenhum dado neste período" }) {

    const [showAll, setShowAll] = useState(false);

    if (items.length === 0) {
        return <div className={styles.empty}>{emptyText}</div>;
    }

    const maximum = Math.max(...items.map((item) => item.value), 1);
    const total = items.reduce((sum, item) => sum + item.value, 0);
    const hasSelection = selected.length > 0;
    const visible = showAll ? items : items.slice(0, limit);
    const hidden = items.length - limit;

    return (
        <div className={styles.container}>
            <ol className={`${styles.list} ${showAll ? styles.scrollableList : ""}`}>
                {visible.map((item, index) => {
                    const isSelected = selected.includes(item.id);
                    const share = total > 0 ? item.value / total : 0;

                    return (
                        <li key={item.id}>
                            <button
                                type="button"
                                className={`${styles.item} ${isSelected ? styles.selectedItem : ""} ${hasSelection && !isSelected ? styles.faded : ""}`}
                                aria-pressed={isSelected}
                                title={isSelected ? "Clique para remover este filtro" : "Clique para filtrar por este item"}
                                onClick={() => onSelect(item.id)}
                            >
                                <span className={styles.position}>
                                    {isSelected ? <LuCheck aria-hidden="true" /> : index + 1}
                                </span>

                                <span className={styles.body}>
                                    <span className={styles.textLine}>
                                        <span className={styles.name}>{item.label}</span>
                                        <span className={styles.value}>{formatValue(item.value)}</span>
                                    </span>

                                    <span className={styles.track} aria-hidden="true">
                                        <span className={styles.bar} style={{ width: `${Math.max((item.value / maximum) * 100, 1)}%` }} />
                                    </span>

                                    <span className={styles.detail}>
                                        {pluralizeSales(item.orders)} · {Math.round(share * 100)}% do total
                                    </span>
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>

            {hidden > 0 && (
                <button type="button" className={styles.viewAll} onClick={() => setShowAll((current) => !current)}>
                    {showAll ? (
                        <>Mostrar menos <LuChevronUp aria-hidden="true" /></>
                    ) : (
                        <>Ver todos ({items.length}) <LuChevronDown aria-hidden="true" /></>
                    )}
                </button>
            )}
        </div>
    );
}
