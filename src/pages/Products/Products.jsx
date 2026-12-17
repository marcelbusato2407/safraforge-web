import { useState } from "react";
import { LuPencil, LuPower } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import CreateButton from "../../components/CreateButton/CreateButton";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import Modal from "../../components/Modal/Modal";
import Tabs from "../../components/Tabs/Tabs";
import ProductForm from "../../components/ProductForm/ProductForm";
import ActiveToggleModal from "../../components/ActiveToggleModal/ActiveToggleModal";
import { createProductApi, getProductsApi, setProductActiveApi, updateProductApi } from "../../api/productApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { ACTIVE_STATUSES, UNITS, labelOf } from "../../utils/labels";
import { formatCurrency, formatQuantityWithUnit } from "../../utils/format";
import styles from "./Products.module.css";

const PRODUCT_TABS = [{ value: "products", label: "Produtos cadastrados" }];

export default function Products() {

    const showError = useError();

    const [formOpen, setFormOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);
    const [productToToggle, setProductToToggle] = useState(null);
    const [toggling, setToggling] = useState(false);

    const list = usePagedList(getProductsApi, {
        initialSort: { field: "name", direction: "asc" },
        initialFilters: { active: ["true"] },
        errorTitle: "Erro ao carregar produtos",
        errorMessage: "Não foi possível carregar os produtos.",
    });

    function openCreate() {
        setEditingProduct(null);
        setFormOpen(true);
    }

    function openEdit(product) {
        setEditingProduct(product);
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setEditingProduct(null);
    }

    async function saveProduct(data) {
        try {
            if (editingProduct) {
                await updateProductApi(editingProduct.id, data);
            } else {
                await createProductApi(data);
            }
            closeForm();
            await list.reload();
        } catch (error) {
            showError({ title: "Erro ao salvar produto", defaultMessage: "Não foi possível salvar o produto.", error, closeLabel: "Revisar dados" });
        }
    }

    async function toggleActive() {
        try {
            setToggling(true);
            await setProductActiveApi(productToToggle.id, !productToToggle.active);
            setProductToToggle(null);
            await list.reload();
        } catch (error) {
            showError({ title: "Erro ao alterar produto", defaultMessage: "Não foi possível alterar a situação do produto.", error });
        } finally {
            setToggling(false);
        }
    }

    const columns = [
        { title: "Foto", field: "imageFileId", image: true },
        { title: "Produto", field: "name", sortField: "name" },
        { title: "Unidade", field: "unitText", filter: list.columnFilter("units", UNITS) },
        { title: "Preço", field: "priceText", sortField: "unitPrice" },
        { title: "Estoque mínimo", field: "minimumText" },
        { title: "Descrição", field: "descriptionText" },
        { title: "Situação", field: "activeText", status: ACTIVE_STATUSES, filter: list.columnFilter("active", ACTIVE_STATUSES) },
    ];

    const actions = [
        { title: "Editar produto", Icon: LuPencil, onClick: openEdit },
        { title: "Desativar ou reativar", Icon: LuPower, onClick: setProductToToggle },
    ];

    const rows = list.rows.map((product) => ({
        ...product,
        unitText: labelOf(UNITS, product.unitOfMeasurement),
        priceText: formatCurrency(product.unitPrice),
        minimumText: product.minimumStock != null ? formatQuantityWithUnit(product.minimumStock, product.unitOfMeasurement) : "-",
        descriptionText: product.description || "-",
        activeText: String(product.active),
    }));

    return (
        <div className={styles.products}>
            <div className={styles.top}>
                <Tabs tabs={PRODUCT_TABS} activeTab="products" label="Seções de produtos" />
                <div className={styles.topInputs}>
                    <SearchField name="produto" value={list.search} onChange={list.setSearch} />
                    <ReportsButton report="products-catalog" />
                    <CreateButton label="Novo produto" onClick={openCreate} />
                </div>
            </div>

            <DataTable
                columns={columns}
                data={rows}
                actions={actions}
                sort={list.sort}
                onSort={list.toggleSort}
                loading={list.loading}
                emptyMessage="Nenhum produto encontrado."
            />

            <Pagination
                currentPage={list.page}
                totalPages={list.totalPages}
                totalElements={list.totalElements}
                pageSize={list.pageSize}
                onPageChange={list.setPage}
            />

            <Modal open={formOpen} onClose={closeForm}>
                <ProductForm
                    product={editingProduct}
                    title={editingProduct ? "Editar produto" : "Adicionar produto"}
                    onSave={saveProduct}
                    onCancel={closeForm}
                />
            </Modal>

            <ActiveToggleModal
                item={productToToggle}
                entityName="produto"
                loading={toggling}
                onConfirm={toggleActive}
                onCancel={() => setProductToToggle(null)}
            />
        </div>
    );
}
