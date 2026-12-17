import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import styles from "./Pagination.module.css";

export default function Pagination({ currentPage, totalPages, totalElements, pageSize, onPageChange }) {

    if (totalPages <= 1) return null;

    const firstItem = currentPage * pageSize + 1;
    const lastItem = Math.min(firstItem + pageSize - 1, totalElements);
    const pageNumbers = buildPageNumbers(currentPage, totalPages);

    return (
        <div className={styles.container}>
            <span className={styles.summary}>
                Mostrando {firstItem}–{lastItem} de {totalElements}
            </span>

            <div className={styles.pages}>
                <button
                    className={styles.arrow}
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 0}
                    aria-label="Página anterior"
                >
                    <LuChevronLeft />
                </button>

                {pageNumbers.map((number, index) =>
                    number === null ? (
                        <span key={`ellipsis-${index}`} className={styles.ellipsis}>…</span>
                    ) : (
                        <button
                            key={number}
                            className={`${styles.page} ${number === currentPage ? styles.activePage : ""}`}
                            onClick={() => onPageChange(number)}
                        >
                            {number + 1}
                        </button>
                    )
                )}

                <button
                    className={styles.arrow}
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage >= totalPages - 1}
                    aria-label="Próxima página"
                >
                    <LuChevronRight />
                </button>
            </div>
        </div>
    );
}

// Shows the first, the last and the pages next to the current one; the gaps become "…".
function buildPageNumbers(currentPage, totalPages) {
    const numbers = [];

    for (let number = 0; number < totalPages; number++) {
        const nearCurrent = Math.abs(number - currentPage) <= 1;
        const edge = number === 0 || number === totalPages - 1;

        if (nearCurrent || edge) {
            numbers.push(number);
        } else if (numbers[numbers.length - 1] !== null) {
            numbers.push(null);
        }
    }

    return numbers;
}
