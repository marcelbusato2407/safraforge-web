import { useEffect, useRef, useState } from "react";
import { LuCalendar, LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { parseIsoDate, toIsoDate } from "../../utils/format";
import styles from "./DatePicker.module.css";

const WEEK_DAYS = ["D", "S", "T", "Q", "Q", "S", "S"];

function isSameDay(a, b) {
    return a && b
        && a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

function buildMonthDays(shownMonth) {
    const year = shownMonth.getFullYear();
    const month = shownMonth.getMonth();
    const firstWeekDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const days = new Array(firstWeekDay).fill(null);
    for (let day = 1; day <= totalDays; day++) {
        days.push(new Date(year, month, day));
    }
    return days;
}

// Value is an ISO date ("yyyy-MM-dd") or "".
export default function DatePicker({ value, onChange, placeholder, invalid = false, clearable = true }) {

    const [open, setOpen] = useState(false);
    const [shownMonth, setShownMonth] = useState(() => parseIsoDate(value) ?? new Date());
    const containerRef = useRef(null);

    const selectedDate = parseIsoDate(value);
    const now = new Date();

    useEffect(() => {
        if (!open) return;

        function closeOnClickOutside(event) {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        }

        document.addEventListener("mousedown", closeOnClickOutside);
        return () => document.removeEventListener("mousedown", closeOnClickOutside);
    }, [open]);

    function openPicker() {
        setShownMonth(selectedDate ?? new Date());
        setOpen(true);
    }

    function selectDay(day) {
        onChange(toIsoDate(day));
        setOpen(false);
    }

    function clearDate() {
        onChange("");
        setOpen(false);
    }

    function goToPreviousMonth() {
        setShownMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
    }

    function goToNextMonth() {
        setShownMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));
    }

    const rawMonthName = shownMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const monthName = rawMonthName.charAt(0).toUpperCase() + rawMonthName.slice(1);

    return (
        <div className={styles.container} ref={containerRef}>
            <button type="button" className={`${styles.input} ${invalid ? styles.invalid : ""}`} onClick={openPicker}>
                <span className={!value ? styles.placeholder : undefined}>
                    {selectedDate ? selectedDate.toLocaleDateString("pt-BR") : placeholder}
                </span>
                <LuCalendar className={styles.icon} />
            </button>

            {open && (
                <div className={styles.panel}>
                    <div className={styles.header}>
                        <button type="button" onClick={goToPreviousMonth} aria-label="Mês anterior">
                            <LuChevronLeft />
                        </button>
                        <span className={styles.monthName}>{monthName}</span>
                        <button type="button" onClick={goToNextMonth} aria-label="Próximo mês">
                            <LuChevronRight />
                        </button>
                    </div>

                    <div className={styles.weekDays}>
                        {WEEK_DAYS.map((day, index) => (
                            <span key={index}>{day}</span>
                        ))}
                    </div>

                    <div className={styles.grid}>
                        {buildMonthDays(shownMonth).map((day, index) => (
                            day ? (
                                <button
                                    type="button"
                                    key={day.getDate()}
                                    className={`${styles.day} ${isSameDay(day, selectedDate) ? styles.selectedDay : ""} ${isSameDay(day, now) ? styles.today : ""}`}
                                    onClick={() => selectDay(day)}
                                >
                                    {day.getDate()}
                                </button>
                            ) : (
                                <span key={`empty-${index}`} />
                            )
                        ))}
                    </div>

                    {value && clearable && (
                        <button type="button" className={styles.clear} onClick={clearDate}>
                            Limpar
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}
