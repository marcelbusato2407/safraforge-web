import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuChevronDown, LuFilter } from "react-icons/lu";
import styles from "./ColumnFilter.module.css";

const VIEWPORT_MARGIN = 16;
const PANEL_WIDTH = 240;
const PILL_PANEL_WIDTH = 300;

// Checkbox list filter. options: { value, label }. An empty selection means "all".
export default function ColumnFilter({ title, options, selected, onApply, variant = "icon", selectionText, highlight }) {

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [draft, setDraft] = useState([]);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const containerRef = useRef(null);
    const buttonRef = useRef(null);
    const panelRef = useRef(null);

    const active = highlight ?? selected.length > 0;
    const isPill = variant === "pill";

    useEffect(() => {
        if (!open) return;

        function closeOnClickOutside(event) {
            if (containerRef.current?.contains(event.target)) return;
            if (panelRef.current?.contains(event.target)) return;
            setOpen(false);
        }

        function closeOnScroll(event) {
            if (panelRef.current?.contains(event.target)) return;
            setOpen(false);
        }

        document.addEventListener("mousedown", closeOnClickOutside);
        window.addEventListener("scroll", closeOnScroll, true);
        window.addEventListener("resize", closeOnScroll);

        return () => {
            document.removeEventListener("mousedown", closeOnClickOutside);
            window.removeEventListener("scroll", closeOnScroll, true);
            window.removeEventListener("resize", closeOnScroll);
        };
    }, [open]);

    useLayoutEffect(() => {
        if (!open || !buttonRef.current) return;

        const buttonRect = buttonRef.current.getBoundingClientRect();
        const panelWidth = isPill ? PILL_PANEL_WIDTH : PANEL_WIDTH;
        const left = Math.min(buttonRect.left, window.innerWidth - panelWidth - VIEWPORT_MARGIN);

        setPosition({ top: buttonRect.bottom + 6, left: Math.max(VIEWPORT_MARGIN, left) });
    }, [open, isPill]);

    function openFilter() {
        setSearch("");
        setDraft(selected.length > 0 ? selected : options.map((option) => option.value));
        setOpen(true);
    }

    function toggleOption(value) {
        setDraft((current) =>
            current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
        );
    }

    const visibleOptions = options.filter((option) =>
        option.label.toLowerCase().includes(search.toLowerCase())
    );

    const allVisibleSelected = visibleOptions.length > 0 && visibleOptions.every((option) => draft.includes(option.value));

    function toggleSelectAll() {
        const visibleValues = visibleOptions.map((option) => option.value);

        setDraft((current) =>
            allVisibleSelected
                ? current.filter((value) => !visibleValues.includes(value))
                : [...new Set([...current, ...visibleValues])]
        );
    }

    function applyFilter() {
        onApply(draft.length === options.length ? [] : draft);
        setOpen(false);
    }

    function describeSelection() {
        if (selected.length === 0) return "Todos";
        if (selected.length === 1) {
            return options.find((option) => option.value === selected[0])?.label ?? "1 selecionado";
        }
        return `${selected.length} selecionados`;
    }

    function togglePanel(e) {
        e.stopPropagation();
        if (open) {
            setOpen(false);
        } else {
            openFilter();
        }
    }

    return (
        <div className={styles.container} ref={containerRef}>
            {isPill ? (
                <button
                    ref={buttonRef}
                    type="button"
                    className={`${styles.pill} ${active ? styles.activePill : ""}`}
                    aria-expanded={open}
                    onClick={togglePanel}
                >
                    <span className={styles.pillTitle}>{title}:</span>
                    <span className={styles.pillValue}>{selectionText ?? describeSelection()}</span>
                    <LuChevronDown className={styles.pillIcon} />
                </button>
            ) : (
                <button
                    ref={buttonRef}
                    type="button"
                    className={`${styles.button} ${active ? styles.activeButton : ""}`}
                    title={`Filtrar ${title}`}
                    aria-label={`Filtrar ${title}`}
                    onClick={togglePanel}
                >
                    <LuFilter size={14} />
                </button>
            )}

            {open && createPortal(
                <div
                    ref={panelRef}
                    className={`${styles.panel} ${isPill ? styles.largePanel : ""}`}
                    style={{ top: position.top, left: position.left }}
                    onClick={(e) => e.stopPropagation()}
                >
                    <input
                        className={styles.search}
                        type="text"
                        placeholder="Pesquisar"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        autoFocus
                    />

                    <label className={styles.option}>
                        <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} />
                        Selecionar todos
                    </label>

                    <div className={styles.list}>
                        {visibleOptions.map((option) => (
                            <label key={option.value} className={styles.option}>
                                <input
                                    type="checkbox"
                                    checked={draft.includes(option.value)}
                                    onChange={() => toggleOption(option.value)}
                                />
                                {option.label}
                            </label>
                        ))}

                        {visibleOptions.length === 0 && <span className={styles.empty}>Nenhum resultado</span>}
                    </div>

                    <div className={styles.footer}>
                        <button type="button" className={styles.cancel} onClick={() => setOpen(false)}>
                            Cancelar
                        </button>
                        <button type="button" className={styles.apply} onClick={applyFilter}>
                            Aplicar
                        </button>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
