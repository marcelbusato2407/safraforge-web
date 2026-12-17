import { useEffect, useRef, useState } from "react";
import { LuCalendar, LuCheck, LuChevronDown } from "react-icons/lu";
import DatePicker from "../DatePicker/DatePicker";
import { PERIODS, formatShortDate } from "../../utils/salesStatistics";
import styles from "./PeriodFilter.module.css";

// period: { type, start, end }. type is a preset value or "custom".
export default function PeriodFilter({ period, onChange }) {

    const [open, setOpen] = useState(false);
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const containerRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        function closeOnClickOutside(event) {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        function closeOnEscape(event) {
            if (event.key === "Escape") setOpen(false);
        }

        document.addEventListener("mousedown", closeOnClickOutside);
        document.addEventListener("keydown", closeOnEscape);
        return () => {
            document.removeEventListener("mousedown", closeOnClickOutside);
            document.removeEventListener("keydown", closeOnEscape);
        };
    }, [open]);

    function openPanel() {
        setCustomStart(period.start);
        setCustomEnd(period.end);
        setOpen(true);
    }

    function selectPreset(preset) {
        onChange({ type: preset.value, ...preset.calculate(new Date()) });
        setOpen(false);
    }

    const invalidRange = Boolean(customStart && customEnd && customStart > customEnd);
    const cannotApply = !customStart || !customEnd || invalidRange;

    function applyCustom() {
        if (cannotApply) return;
        onChange({ type: "custom", start: customStart, end: customEnd });
        setOpen(false);
    }

    const currentLabel = period.type === "custom"
        ? `${formatShortDate(period.start)} a ${formatShortDate(period.end)}`
        : PERIODS.find((preset) => preset.value === period.type)?.label;

    return (
        <div className={styles.container} ref={containerRef}>
            <button
                type="button"
                className={styles.trigger}
                aria-expanded={open}
                onClick={() => (open ? setOpen(false) : openPanel())}
            >
                <LuCalendar className={styles.icon} aria-hidden="true" />
                <span className={styles.title}>Período:</span>
                <span className={styles.value}>{currentLabel}</span>
                <LuChevronDown className={styles.arrow} aria-hidden="true" />
            </button>

            {open && (
                <div className={styles.panel}>
                    <ul className={styles.presets}>
                        {PERIODS.map((preset) => {
                            const selected = preset.value === period.type;
                            const dates = preset.calculate(new Date());

                            return (
                                <li key={preset.value}>
                                    <button
                                        type="button"
                                        className={`${styles.preset} ${selected ? styles.selectedPreset : ""}`}
                                        onClick={() => selectPreset(preset)}
                                    >
                                        <span className={styles.marker}>{selected && <LuCheck aria-hidden="true" />}</span>
                                        <span className={styles.presetTexts}>
                                            <span>{preset.label}</span>
                                            <span className={styles.presetDates}>
                                                {formatShortDate(dates.start)} a {formatShortDate(dates.end)}
                                            </span>
                                        </span>
                                    </button>
                                </li>
                            );
                        })}
                    </ul>

                    <div className={styles.custom}>
                        <span className={styles.customTitle}>Escolher as datas</span>

                        <div className={styles.fields}>
                            <div className={styles.field}>
                                <span>De</span>
                                <DatePicker value={customStart} onChange={setCustomStart} placeholder="Início" />
                            </div>
                            <div className={styles.field}>
                                <span>Até</span>
                                <DatePicker value={customEnd} onChange={setCustomEnd} placeholder="Fim" invalid={invalidRange} />
                            </div>
                        </div>

                        {invalidRange && <span className={styles.error}>A data inicial precisa ser antes da data final.</span>}

                        <button type="button" className={styles.apply} disabled={cannotApply} onClick={applyCustom}>
                            Aplicar datas
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
