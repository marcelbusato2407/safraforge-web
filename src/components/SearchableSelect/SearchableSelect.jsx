import { useEffect, useRef, useState } from "react";
import styles from "./SearchableSelect.module.css";

const LIST_HEIGHT = 220 + 6;

function findScrollableAncestor(element) {
    let current = element.parentElement;
    while (current) {
        const { overflowY } = getComputedStyle(current);
        if (overflowY === "auto" || overflowY === "scroll") return current;
        current = current.parentElement;
    }
    return null;
}

function sortByName(options) {
    return [...options].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

// Text input with a filtered list. options: { id, name }.
export default function SearchableSelect({ options, value, onSelect, placeholder, clearAfterSelect = false, invalid = false, disabled = false }) {

    const [search, setSearch] = useState("");
    const [open, setOpen] = useState(false);
    const [filtering, setFiltering] = useState(false);
    const [openAbove, setOpenAbove] = useState(false);
    const containerRef = useRef(null);

    const selectedOption = options.find((option) => String(option.id) === String(value));
    // When opening, the field shows the selected name; the list is only filtered after the user types,
    // otherwise it would open with just the current option.
    const visibleOptions = sortByName(options).filter((option) =>
        !filtering || option.name.toLowerCase().includes(search.toLowerCase())
    );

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

    function openSelect() {
        const field = containerRef.current.getBoundingClientRect();
        const bounds = findScrollableAncestor(containerRef.current)?.getBoundingClientRect();
        const spaceBelow = (bounds?.bottom ?? window.innerHeight) - field.bottom;
        const spaceAbove = field.top - (bounds?.top ?? 0);
        setOpenAbove(spaceBelow < LIST_HEIGHT && spaceAbove > spaceBelow);

        setSearch(clearAfterSelect ? "" : (selectedOption?.name ?? ""));
        setFiltering(false);
        setOpen(true);
    }

    function selectOption(option) {
        onSelect(option.id);
        setSearch(clearAfterSelect ? "" : option.name);
        setOpen(false);
    }

    const displayedValue = open ? search : (selectedOption?.name ?? "");

    return (
        <div className={styles.container} ref={containerRef}>
            <input
                type="text"
                className={`${styles.input} ${invalid ? styles.invalid : ""}`}
                placeholder={placeholder}
                value={displayedValue}
                disabled={disabled}
                onFocus={openSelect}
                onChange={(e) => {
                    setSearch(e.target.value);
                    setFiltering(true);
                }}
            />

            {open && (
                <ul className={`${styles.list} ${openAbove ? styles.listAbove : ""}`}>
                    {visibleOptions.map((option) => (
                        <li key={option.id} className={styles.option} onMouseDown={() => selectOption(option)}>
                            {option.name}
                        </li>
                    ))}

                    {visibleOptions.length === 0 && <li className={styles.empty}>Nenhum resultado</li>}
                </ul>
            )}
        </div>
    );
}
