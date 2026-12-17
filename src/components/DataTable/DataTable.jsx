import { useLayoutEffect, useRef, useState } from "react";
import { LuChevronDown, LuChevronUp, LuChevronsUpDown, LuImage } from "react-icons/lu";
import ColumnFilter from "../ColumnFilter/ColumnFilter";
import useFileUrl from "../../hooks/useFileUrl";
import { findOption } from "../../utils/labels";
import styles from "./DataTable.module.css";

const MIN_COLUMN_WIDTH = 90;
const ACTIONS_COLUMN_WIDTH = 130;

function Thumbnail({ fileId }) {
    const url = useFileUrl(fileId);

    if (!url) {
        return (
            <div className={styles.emptyThumbnail}>
                <LuImage size={20} />
            </div>
        );
    }

    return <img src={url} alt="" className={styles.thumbnail} />;
}

// Status cells show a colored badge; the options come from utils/labels (value, label, className).
export function StatusBadge({ options, value }) {
    const option = findOption(options, value);
    return <span className={`${styles.badge} ${styles[option?.className] ?? ""}`}>{option?.label ?? value}</span>;
}

/*
 * columns: { field, title, sortField?, filter?: { options, selected, onApply }, status?: options,
 *            image?: true (field holds a file id), render?: (item) => node }
 * actions: { title, Icon, onClick(item), disabled?(item), hidden?(item) }
 */
export default function DataTable({ columns, data, actions = [], stickyActions = false, sort, onSort, onRowClick, loading = false, emptyMessage = "Nenhum registro encontrado." }) {

    const headerRef = useRef(null);
    const [columnWidths, setColumnWidths] = useState({});
    const [widthsReady, setWidthsReady] = useState(false);

    useLayoutEffect(() => {
        if (widthsReady || loading || data.length === 0 || !headerRef.current) return;

        const headers = headerRef.current.querySelectorAll("th");
        const widths = {};
        columns.forEach((column, index) => {
            widths[column.field] = headers[index].getBoundingClientRect().width;
        });

        setColumnWidths(widths);
        setWidthsReady(true);
    }, [widthsReady, loading, data, columns]);

    function startResize(event, field) {
        event.preventDefault();
        event.stopPropagation();

        const initialWidth = event.currentTarget.closest("th").getBoundingClientRect().width;
        const initialX = event.clientX;

        function resize(moveEvent) {
            const newWidth = Math.max(MIN_COLUMN_WIDTH, initialWidth + (moveEvent.clientX - initialX));
            setColumnWidths((current) => ({ ...current, [field]: newWidth }));
        }

        function stopResize() {
            document.removeEventListener("mousemove", resize);
            document.removeEventListener("mouseup", stopResize);
        }

        document.addEventListener("mousemove", resize);
        document.addEventListener("mouseup", stopResize);
    }

    function sortIcon(column) {
        if (!column.sortField) return null;

        if (sort?.field !== column.sortField) {
            return <LuChevronsUpDown className={styles.sortIcon} />;
        }

        return sort.direction === "asc"
            ? <LuChevronUp className={styles.sortIcon} />
            : <LuChevronDown className={styles.sortIcon} />;
    }

    function renderCell(column, item) {
        if (column.render) return column.render(item);
        if (column.image) return <Thumbnail fileId={item[column.field]} />;
        if (column.status) return <StatusBadge options={column.status} value={item[column.field]} />;
        return item[column.field];
    }

    const totalColumns = columns.length + (actions.length > 0 ? 1 : 0);

    return (
        <div className={styles.container}>
            <table className={`${styles.table} ${widthsReady ? styles.resizableTable : ""}`}>
                {widthsReady && (
                    <colgroup>
                        {columns.map((column) => (
                            <col key={column.field} style={{ width: columnWidths[column.field] }} />
                        ))}
                        {actions.length > 0 && <col style={{ width: ACTIONS_COLUMN_WIDTH }} />}
                    </colgroup>
                )}

                <thead ref={headerRef}>
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.field}
                                className={`${styles.column} ${column.status ? styles.statusColumn : ""} ${column.sortField ? styles.sortableColumn : ""}`}
                                onClick={() => column.sortField && onSort(column.sortField)}
                            >
                                <span className={styles.columnHeader}>
                                    {column.title}
                                    {sortIcon(column)}
                                    {column.filter && (
                                        <ColumnFilter
                                            title={column.title}
                                            options={column.filter.options}
                                            selected={column.filter.selected}
                                            onApply={column.filter.onApply}
                                        />
                                    )}
                                </span>
                                <span
                                    className={styles.resizeHandle}
                                    onClick={(e) => e.stopPropagation()}
                                    onMouseDown={(e) => startResize(e, column.field)}
                                />
                            </th>
                        ))}
                        {actions.length > 0 && <th className={`${styles.column} ${stickyActions ? styles.stickyActionsColumn : ""}`}></th>}
                    </tr>
                </thead>

                <tbody>
                    {loading && (
                        Array.from({ length: data.length || 5 }).map((_, index) => (
                            <tr key={`skeleton-${index}`} className={styles.skeletonRow}>
                                {Array.from({ length: totalColumns }).map((_, column) => (
                                    <td key={column} className={styles.skeletonCell}>
                                        <span className={styles.skeletonBar} />
                                    </td>
                                ))}
                            </tr>
                        ))
                    )}

                    {!loading && data.length === 0 && (
                        <tr>
                            <td className={styles.empty} colSpan={totalColumns}>
                                {emptyMessage}
                            </td>
                        </tr>
                    )}

                    {!loading && data.map((item) => (
                        <tr
                            key={item.id}
                            className={`${styles.row} ${onRowClick ? styles.clickableRow : ""}`}
                            onClick={onRowClick ? () => onRowClick(item) : undefined}
                        >
                            {columns.map((column) => (
                                <td
                                    key={column.field}
                                    className={`${styles.cell} ${column.status ? styles.statusCell : ""} ${column.image ? styles.imageCell : ""}`}
                                >
                                    {renderCell(column, item)}
                                </td>
                            ))}

                            {actions.length > 0 && (
                                <td
                                    className={`${styles.actionsCell} ${stickyActions ? styles.stickyActionsCell : ""}`}
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    {actions.filter((action) => !action.hidden?.(item)).map((action) => (
                                        <button
                                            key={action.title}
                                            className={styles.actionButton}
                                            title={action.title}
                                            aria-label={action.title}
                                            disabled={action.disabled ? action.disabled(item) : false}
                                            onClick={() => action.onClick(item)}
                                        >
                                            <action.Icon size={20} />
                                        </button>
                                    ))}
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
