import { useCallback, useEffect, useState } from "react";
import { useError } from "../contexts/ErrorContext";
import useRetry from "./useRetry";

/*
 * State of a paged table: page, debounced search, sort and column filters.
 * fetchPage receives { page, size, search, sortBy, direction, ...filters } and must be stable
 * (an API function or a useCallback).
 */
export default function usePagedList(fetchPage, { initialSort, initialFilters = {}, pageSize = 10, errorTitle, errorMessage }) {

    const showError = useError();

    const [retryKey, retry] = useRetry();

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [sort, setSort] = useState(initialSort);
    const [filters, setFilters] = useState(initialFilters);

    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(0);
        }, 400);

        return () => clearTimeout(timer);
    }, [search]);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setResult(await fetchPage({
                page,
                size: pageSize,
                search: debouncedSearch,
                sortBy: sort.field,
                direction: sort.direction,
                ...filters,
            }));
        } catch (error) {
            showError({ title: errorTitle, defaultMessage: errorMessage, error, retry });
        } finally {
            setLoading(false);
        }
    }, [fetchPage, page, pageSize, debouncedSearch, sort, filters, showError, errorTitle, errorMessage, retry]);

    useEffect(() => {
        load();
    }, [retryKey, load]);

    function toggleSort(field) {
        setSort((current) =>
            current.field === field
                ? { field, direction: current.direction === "asc" ? "desc" : "asc" }
                : { field, direction: "asc" }
        );
        setPage(0);
    }

    function setFilter(field, values) {
        setFilters((current) => ({ ...current, [field]: values }));
        setPage(0);
    }

    // Column filter props for DataTable.
    function columnFilter(field, options) {
        return { options, selected: filters[field] ?? [], onApply: (values) => setFilter(field, values) };
    }

    return {
        rows: result?.content ?? [],
        loading,
        reload: load,
        page,
        setPage,
        totalPages: result?.totalPages ?? 0,
        totalElements: result?.totalElements ?? 0,
        pageSize,
        search,
        setSearch,
        sort,
        toggleSort,
        filters,
        setFilter,
        columnFilter,
    };
}
