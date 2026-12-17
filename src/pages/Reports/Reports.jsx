import useRetry from "../../hooks/useRetry";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
    LuChevronDown, LuDownload, LuEye, LuFileText, LuHandCoins, LuLock, LuPackage, LuRotateCcw, LuSearch, LuShoppingCart,
    LuSprout, LuTruck, LuUsers,
} from "react-icons/lu";
import PeriodFilter from "../../components/PeriodFilter/PeriodFilter";
import ColumnFilter from "../../components/ColumnFilter/ColumnFilter";
import Tabs from "../../components/Tabs/Tabs";
import LargeModal from "../../components/LargeModal/LargeModal";
import { generateReportApi, getReportCatalogApi } from "../../api/reportApi";
import { getCustomerOptionsApi } from "../../api/customerApi";
import { getProductOptionsApi } from "../../api/productApi";
import { getUserOptionsApi } from "../../api/userApi";
import { useError } from "../../contexts/ErrorContext";
import { isAdmin } from "../../utils/session";
import { downloadBlob } from "../../utils/files";
import { CUSTOMER_TYPES, DELIVERY_STATUSES, MOVEMENT_TYPES, PAYMENT_METHODS, SALES_ORDER_STATUSES } from "../../utils/labels";
import { PERIODS } from "../../utils/salesStatistics";
import styles from "./Reports.module.css";

const CATEGORY_ICONS = {
    Vendas: LuShoppingCart,
    Financeiro: LuHandCoins,
    Entregas: LuTruck,
    Clientes: LuUsers,
    Estoque: LuPackage,
    Produtos: LuSprout,
};

// List filters a report can declare (ReportFilter in the API), in the order they show on screen.
// "source" means options loaded from the API; "options" are fixed lists.
const LIST_FILTERS = [
    { key: "CUSTOMERS", field: "customerIds", title: "Clientes", source: "customers" },
    { key: "SELLERS", field: "sellerIds", title: "Vendedores", source: "sellers", adminOnly: true },
    { key: "PRODUCTS", field: "productIds", title: "Produtos", source: "products" },
    { key: "ORDER_STATUSES", field: "orderStatuses", title: "Situação da venda", options: SALES_ORDER_STATUSES.filter((s) => s.value !== "DRAFT") },
    { key: "PAYMENT_METHODS", field: "paymentMethods", title: "Forma de pagamento", options: PAYMENT_METHODS },
    { key: "CUSTOMER_TYPES", field: "customerTypes", title: "Tipo de cliente", options: CUSTOMER_TYPES },
    { key: "MOVEMENT_TYPES", field: "movementTypes", title: "Tipo", options: MOVEMENT_TYPES },
    { key: "DELIVERY_STATUSES", field: "deliveryStatuses", title: "Situação da entrega", options: DELIVERY_STATUSES },
    { key: "SITUATIONS", field: "situations", title: "Situação" },
];

const DEFAULT_PERIOD = "this_month";

function createDefaultPeriod() {
    const preset = PERIODS.find((period) => period.value === DEFAULT_PERIOD);
    return { type: preset.value, ...preset.calculate(new Date()) };
}

function createDefaultSettings(report) {
    return {
        filters: {},
        columns: report.columns.filter((column) => column.selectedByDefault || column.required).map((column) => column.key),
        grouping: report.groupings[0]?.value ?? null,
        sorting: report.sortings[0]?.value ?? null,
    };
}

function withoutAccents(text) {
    return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export default function Reports() {

    const showError = useError();

    const [retryKey, retry] = useRetry();
    const admin = isAdmin();
    const [searchParams, setSearchParams] = useSearchParams();

    const [catalog, setCatalog] = useState([]);
    const [loadingCatalog, setLoadingCatalog] = useState(true);
    const [search, setSearch] = useState("");
    // Categories the user opened or closed. Without an explicit choice, only the category of the
    // selected report stays open, so the catalog does not take the whole screen.
    const [openCategories, setOpenCategories] = useState({});
    const [sourceOptions, setSourceOptions] = useState({ customers: [], products: [], sellers: [] });

    const [period, setPeriod] = useState(createDefaultPeriod);
    // Settings of each report, kept by key: coming back to a report keeps the user's choices.
    const [allSettings, setAllSettings] = useState({});
    const [generating, setGenerating] = useState(null);
    const [preview, setPreview] = useState(null);

    const selectedKey = searchParams.get("relatorio");
    const report = catalog.find((item) => item.key === selectedKey) ?? catalog[0] ?? null;
    const settings = report ? (allSettings[report.key] ?? createDefaultSettings(report)) : null;

    const loadCatalog = useCallback(async () => {
        setLoadingCatalog(true);
        try {
            setCatalog(await getReportCatalogApi());
        } catch (error) {
            showError({ title: "Erro ao carregar relatórios", defaultMessage: "Não foi possível carregar o catálogo de relatórios.", error, retry });
        } finally {
            setLoadingCatalog(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        loadCatalog();
    }, [retryKey, loadCatalog]);

    // Options of the customers, products and sellers filters are loaded once.
    // A failure here does not block the reports: the filter just has no options.
    useEffect(() => {
        const toOptions = (list) => list.map((item) => ({ value: item.id, label: item.name }));

        Promise.allSettled([getCustomerOptionsApi(), getProductOptionsApi(), admin ? getUserOptionsApi() : Promise.resolve([])])
            .then(([customers, products, sellers]) => {
                setSourceOptions({
                    customers: customers.status === "fulfilled" ? toOptions(customers.value) : [],
                    products: products.status === "fulfilled" ? toOptions(products.value) : [],
                    sellers: sellers.status === "fulfilled" ? toOptions(sellers.value) : [],
                });
            });
    }, [admin]);

    useEffect(() => () => {
        if (preview) URL.revokeObjectURL(preview.url);
    }, [preview]);

    const categories = useMemo(() => {
        const term = withoutAccents(search.trim());
        const visible = catalog.filter((item) =>
            !term || withoutAccents(`${item.title} ${item.description} ${item.category}`).includes(term)
        );

        return visible.reduce((groups, item) => {
            const group = groups.find((existing) => existing.name === item.category);
            if (group) group.reports.push(item);
            else groups.push({ name: item.category, reports: [item] });
            return groups;
        }, []);
    }, [catalog, search]);

    function isCategoryOpen(name) {
        if (search.trim()) return true;
        return openCategories[name] ?? name === report?.category;
    }

    function toggleCategory(name) {
        setOpenCategories((current) => ({ ...current, [name]: !isCategoryOpen(name) }));
    }

    function selectReport(key) {
        setSearchParams({ relatorio: key }, { replace: true });
    }

    function updateSettings(change) {
        setAllSettings((all) => ({ ...all, [report.key]: { ...settings, ...change } }));
    }

    function changeFilter(field, values) {
        updateSettings({ filters: { ...settings.filters, [field]: values } });
    }

    function toggleColumn(key) {
        updateSettings({
            columns: settings.columns.includes(key)
                ? settings.columns.filter((column) => column !== key)
                : [...settings.columns, key],
        });
    }

    function restoreDefaults() {
        setAllSettings((all) => ({ ...all, [report.key]: createDefaultSettings(report) }));
        setPeriod(createDefaultPeriod());
    }

    function buildRequest() {
        const usesPeriod = report.filters.includes("PERIOD");
        return {
            ...settings.filters,
            startDate: usesPeriod ? period.start : null,
            endDate: usesPeriod ? period.end : null,
            columns: settings.columns,
            grouping: settings.grouping,
            sorting: settings.sorting,
        };
    }

    async function generate(action) {
        setGenerating(action);
        try {
            const pdf = await generateReportApi(report.key, buildRequest());
            const fileName = `relatorio-${report.key}-${new Date().toISOString().slice(0, 10)}.pdf`;

            if (action === "download") {
                downloadBlob(pdf, fileName);
            } else {
                setPreview({ url: URL.createObjectURL(pdf), fileName, title: report.title, blob: pdf });
            }
        } catch (error) {
            showError({ title: "Erro ao gerar relatório", defaultMessage: "Não foi possível gerar o relatório.", error });
        } finally {
            setGenerating(null);
        }
    }

    const visibleFilters = report
        ? LIST_FILTERS.filter((filter) => report.filters.includes(filter.key) && (!filter.adminOnly || admin))
        : [];

    function filterOptions(filter) {
        if (filter.key === "SITUATIONS") return report.situations;
        return filter.options ?? sourceOptions[filter.source];
    }

    return (
        <div className={styles.reports}>
            <div className={styles.top}>
                <div>
                    <h1 className={styles.title}>Relatórios</h1>
                    <p className={styles.subtitle}>Escolha um relatório, ajuste os filtros e gere o PDF para imprimir ou compartilhar</p>
                </div>
            </div>

            <div className={styles.body}>
                <aside className={styles.catalog} aria-label="Catálogo de relatórios">
                    <div className={styles.search}>
                        <LuSearch className={styles.searchIcon} aria-hidden="true" />
                        <input type="text" placeholder="Buscar relatório" value={search} onChange={(e) => setSearch(e.target.value)} />
                    </div>

                    {loadingCatalog && <p className={styles.emptyCatalog}>Carregando relatórios...</p>}

                    {!loadingCatalog && categories.length === 0 && <p className={styles.emptyCatalog}>Nenhum relatório encontrado.</p>}

                    <div className={styles.categories}>
                        {categories.map((category) => {
                            const Icon = CATEGORY_ICONS[category.name] ?? LuFileText;
                            const open = isCategoryOpen(category.name);
                            const listId = `reports-${category.name}`;

                            return (
                                <section key={category.name} className={`${styles.category} ${open ? styles.categoryOpen : ""}`}>
                                    <button
                                        type="button"
                                        className={styles.categoryTitle}
                                        aria-expanded={open}
                                        aria-controls={listId}
                                        onClick={() => toggleCategory(category.name)}
                                    >
                                        <Icon className={styles.categoryIcon} aria-hidden="true" />
                                        <span className={styles.categoryName}>{category.name}</span>
                                        <span className={styles.categoryCount}>{category.reports.length}</span>
                                        <LuChevronDown className={styles.categoryArrow} aria-hidden="true" />
                                    </button>

                                    {open && (
                                        <ul id={listId} className={styles.list}>
                                            {category.reports.map((item) => (
                                                <li key={item.key}>
                                                    <button
                                                        type="button"
                                                        className={`${styles.item} ${item.key === report?.key ? styles.activeItem : ""}`}
                                                        aria-current={item.key === report?.key}
                                                        onClick={() => selectReport(item.key)}
                                                    >
                                                        <span className={styles.itemTitle}>{item.title}</span>
                                                        <span className={styles.itemDescription}>{item.description}</span>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>
                            );
                        })}
                    </div>
                </aside>

                {report && (
                    <section className={styles.panel} aria-label={`Personalizar ${report.title}`}>
                        <header className={styles.panelHeader}>
                            <span className={styles.panelCategory}>{report.category}</span>
                            <h2 className={styles.panelTitle}>{report.title}</h2>
                            <p className={styles.panelDescription}>{report.description}</p>
                        </header>

                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>Filtros</h3>
                            {report.filters.includes("PERIOD") && report.periodLabel !== "Período" && (
                                <span className={styles.sectionTip}>{report.periodLabel}</span>
                            )}

                            <div className={styles.filters}>
                                {report.filters.includes("PERIOD") && <PeriodFilter period={period} onChange={setPeriod} />}

                                {visibleFilters.map((filter) => (
                                    <ColumnFilter
                                        key={filter.key}
                                        variant="pill"
                                        title={filter.title}
                                        options={filterOptions(filter)}
                                        selected={settings.filters[filter.field] ?? []}
                                        onApply={(values) => changeFilter(filter.field, values)}
                                    />
                                ))}

                                {!report.filters.includes("PERIOD") && visibleFilters.length === 0 && (
                                    <span className={styles.sectionTip}>Este relatório não tem filtros.</span>
                                )}
                            </div>
                        </div>

                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>Colunas</h3>
                            <span className={styles.sectionTip}>Escolha o que aparece na tabela. As colunas com cadeado são sempre exibidas.</span>

                            <div className={styles.columns}>
                                {report.columns.map((column) => {
                                    const checked = column.required || settings.columns.includes(column.key);

                                    return (
                                        <label
                                            key={column.key}
                                            className={`${styles.column} ${checked ? styles.checkedColumn : ""} ${column.required ? styles.fixedColumn : ""}`}
                                        >
                                            <input type="checkbox" checked={checked} disabled={column.required} onChange={() => toggleColumn(column.key)} />
                                            {column.title}
                                            {column.required && <LuLock className={styles.lockedColumn} aria-label="Coluna obrigatória" />}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>

                        {(report.groupings.length > 1 || report.sortings.length > 1) && (
                            <div className={styles.section}>
                                <h3 className={styles.sectionTitle}>Organização</h3>

                                <div className={styles.organization}>
                                    {report.groupings.length > 1 && (
                                        <div className={styles.field}>
                                            <span className={styles.fieldLabel}>Agrupar por</span>
                                            <Tabs
                                                size="small"
                                                label="Agrupar por"
                                                tabs={report.groupings}
                                                activeTab={settings.grouping}
                                                onSelect={(value) => updateSettings({ grouping: value })}
                                            />
                                        </div>
                                    )}

                                    {report.sortings.length > 1 && (
                                        <div className={styles.field}>
                                            <span className={styles.fieldLabel}>Ordenar por</span>
                                            <Tabs
                                                size="small"
                                                label="Ordenar por"
                                                tabs={report.sortings}
                                                activeTab={settings.sorting}
                                                onSelect={(value) => updateSettings({ sorting: value })}
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <footer className={styles.footer}>
                            <button type="button" className={styles.restoreButton} onClick={restoreDefaults}>
                                <LuRotateCcw aria-hidden="true" />
                                Restaurar padrão
                            </button>

                            <div className={styles.footerActions}>
                                <span className={styles.format}>PDF · A4 retrato</span>
                                <button type="button" className={styles.secondaryButton} disabled={generating !== null} onClick={() => generate("preview")}>
                                    <LuEye aria-hidden="true" />
                                    {generating === "preview" ? "Gerando..." : "Visualizar"}
                                </button>
                                <button type="button" className={styles.primaryButton} disabled={generating !== null} onClick={() => generate("download")}>
                                    <LuDownload aria-hidden="true" />
                                    {generating === "download" ? "Gerando..." : "Baixar PDF"}
                                </button>
                            </div>
                        </footer>
                    </section>
                )}
            </div>

            <LargeModal open={preview !== null} onClose={() => setPreview(null)}>
                {preview && (
                    <div className={styles.preview}>
                        <div className={styles.previewTop}>
                            <h2 className={styles.previewTitle}>{preview.title}</h2>
                            <button type="button" className={styles.primaryButton} onClick={() => downloadBlob(preview.blob, preview.fileName)}>
                                <LuDownload aria-hidden="true" />
                                Baixar PDF
                            </button>
                        </div>
                        <iframe className={styles.pdfPreview} src={preview.url} title={`Pré-visualização: ${preview.title}`} />
                    </div>
                )}
            </LargeModal>
        </div>
    );
}
