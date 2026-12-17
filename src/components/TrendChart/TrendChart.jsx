import { useState } from "react";
import useElementWidth from "../../hooks/useElementWidth";
import styles from "./TrendChart.module.css";

const HEIGHT = 320;
const MARGIN = { top: 30, right: 12, bottom: 40, left: 84 };
const MAX_COLUMN_WIDTH = 24;
const COLUMN_RADIUS = 4;
const MIN_LABEL_DISTANCE = 68;
const TIP_WIDTH = 220;

function roundScale(maximum) {
    if (maximum <= 0) return { top: 1, step: 0.25 };

    const rawStep = maximum / 4;
    const power = 10 ** Math.floor(Math.log10(rawStep));
    const factor = [1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= rawStep);
    const step = factor * power;

    return { top: step * Math.ceil(maximum / step), step };
}

function columnPath(x, y, width, height) {
    if (height <= 0) return "";

    const radius = Math.min(COLUMN_RADIUS, height, width / 2);
    const base = y + height;

    return [
        `M${x},${base}`,
        `L${x},${y + radius}`,
        `Q${x},${y} ${x + radius},${y}`,
        `L${x + width - radius},${y}`,
        `Q${x + width},${y} ${x + width},${y + radius}`,
        `L${x + width},${base}`,
        "Z",
    ].join(" ");
}

function TrendTable({ intervals, values, formatValue, metricName }) {
    return (
        <div className={styles.tableContainer}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Período</th>
                        <th>{metricName}</th>
                    </tr>
                </thead>
                <tbody>
                    {intervals.map((interval, index) => (
                        <tr key={interval.start}>
                            <td>{interval.longLabel}</td>
                            <td>{formatValue(values[index] ?? 0)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function TrendChart({ intervals, values, formatValue, formatAxis, metricName, mode = "chart" }) {

    const [containerRef, width] = useElementWidth();
    const [activeIndex, setActiveIndex] = useState(null);

    if (mode === "table") {
        return <TrendTable intervals={intervals} values={values} formatValue={formatValue} metricName={metricName} />;
    }

    const count = intervals.length;
    const plotWidth = Math.max(width - MARGIN.left - MARGIN.right, 0);
    const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
    const band = count > 0 ? plotWidth / count : 0;
    const columnWidth = Math.max(Math.min(MAX_COLUMN_WIDTH, band * 0.62), 2);

    const maximum = Math.max(0, ...values);
    const scale = roundScale(maximum);
    const axisTicks = [];
    for (let value = 0; value <= scale.top + scale.step / 2; value += scale.step) {
        axisTicks.push(value);
    }

    const positionY = (value) => MARGIN.top + plotHeight - (value / scale.top) * plotHeight;
    const centerX = (index) => MARGIN.left + band * index + band / 2;

    const labelSkip = Math.max(1, Math.ceil(MIN_LABEL_DISTANCE / Math.max(band, 1)));
    const maxIndex = values.reduce((best, value, index) => (value > (values[best] ?? -1) ? index : best), 0);
    const noSales = maximum === 0;

    function updateIndexFromPointer(event) {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - rect.left - MARGIN.left;
        const index = Math.floor(x / band);
        setActiveIndex(index >= 0 && index < count ? index : null);
    }

    function navigateWithKeyboard(event) {
        if (count === 0) return;

        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            const direction = event.key === "ArrowRight" ? 1 : -1;
            setActiveIndex((current) => {
                if (current === null) return direction === 1 ? 0 : count - 1;
                return Math.min(count - 1, Math.max(0, current + direction));
            });
        } else if (event.key === "Escape") {
            setActiveIndex(null);
        }
    }

    const tipVisible = activeIndex !== null && width > 0;
    let tipLeft = 0;
    if (tipVisible) {
        const center = centerX(activeIndex);
        tipLeft = center + band / 2 + 12;
        if (tipLeft + TIP_WIDTH > width) {
            tipLeft = Math.max(0, center - band / 2 - 12 - TIP_WIDTH);
        }
    }

    const activeValue = tipVisible ? values[activeIndex] ?? 0 : 0;

    return (
        <div className={styles.container}>
            <div
                ref={containerRef}
                className={styles.area}
                tabIndex={0}
                role="group"
                aria-label={`Gráfico de ${metricName.toLowerCase()}. Use as setas do teclado para ver cada período.`}
                onKeyDown={navigateWithKeyboard}
                onBlur={() => setActiveIndex(null)}
            >
                {width > 0 && (
                    <svg
                        width={width}
                        height={HEIGHT}
                        className={styles.svg}
                        onPointerMove={updateIndexFromPointer}
                        onPointerLeave={() => setActiveIndex(null)}
                    >
                        {axisTicks.map((value) => (
                            <g key={value}>
                                <line
                                    x1={MARGIN.left}
                                    x2={width - MARGIN.right}
                                    y1={positionY(value)}
                                    y2={positionY(value)}
                                    className={value === 0 ? styles.baseline : styles.gridLine}
                                />
                                <text x={MARGIN.left - 12} y={positionY(value)} className={styles.yAxisLabel}>
                                    {formatAxis(value)}
                                </text>
                            </g>
                        ))}

                        {tipVisible && (
                            <rect
                                x={MARGIN.left + band * activeIndex}
                                y={MARGIN.top}
                                width={band}
                                height={plotHeight}
                                rx={6}
                                className={styles.activeRange}
                            />
                        )}

                        {values.map((value, index) => {
                            const y = positionY(value);
                            return (
                                <path
                                    key={intervals[index].start}
                                    d={columnPath(centerX(index) - columnWidth / 2, y, columnWidth, MARGIN.top + plotHeight - y)}
                                    className={`${styles.column} ${index === activeIndex ? styles.activeColumn : ""}`}
                                />
                            );
                        })}

                        {!noSales && !tipVisible && (
                            <text x={centerX(maxIndex)} y={positionY(values[maxIndex]) - 10} className={styles.maxLabel}>
                                {formatAxis(values[maxIndex])}
                            </text>
                        )}

                        {intervals.map((interval, index) => (
                            index % labelSkip === 0 && (
                                <text
                                    key={interval.start}
                                    x={centerX(index)}
                                    y={HEIGHT - MARGIN.bottom + 24}
                                    className={`${styles.xAxisLabel} ${index === activeIndex ? styles.activeXAxisLabel : ""}`}
                                >
                                    {interval.shortLabel}
                                </text>
                            )
                        ))}
                    </svg>
                )}

                {noSales && width > 0 && <div className={styles.empty}>Nenhuma venda encontrada neste período</div>}

                {tipVisible && (
                    <div className={styles.tip} style={{ left: tipLeft, width: TIP_WIDTH }} aria-live="polite">
                        <span className={styles.tipTitle}>{intervals[activeIndex].longLabel}</span>
                        <strong className={styles.tipValue}>{formatValue(activeValue)}</strong>
                    </div>
                )}
            </div>
        </div>
    );
}
