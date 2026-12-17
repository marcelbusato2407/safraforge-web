import { useState } from "react";
import { LuPencil, LuPower } from "react-icons/lu";
import SearchField from "../../components/SearchField/SearchField";
import CreateButton from "../../components/CreateButton/CreateButton";
import ReportsButton from "../../components/ReportsButton/ReportsButton";
import DataTable from "../../components/DataTable/DataTable";
import Pagination from "../../components/Pagination/Pagination";
import Modal from "../../components/Modal/Modal";
import Tabs from "../../components/Tabs/Tabs";
import CustomerForm from "../../components/CustomerForm/CustomerForm";
import ActiveToggleModal from "../../components/ActiveToggleModal/ActiveToggleModal";
import { createCustomerApi, getCustomersApi, setCustomerActiveApi, updateCustomerApi } from "../../api/customerApi";
import { useError } from "../../contexts/ErrorContext";
import usePagedList from "../../hooks/usePagedList";
import { ACTIVE_STATUSES, CUSTOMER_TYPES, labelOf } from "../../utils/labels";
import { formatDocument, formatPhone } from "../../utils/format";
import styles from "./Customers.module.css";

// Single tab, only so the top follows the same layout as the other modules.
const CUSTOMER_TABS = [{ value: "customers", label: "Clientes cadastrados" }];

function primary(list) {
    return list?.find((item) => item.primary) ?? list?.[0];
}

export default function Customers() {

    const showError = useError();

    const [formOpen, setFormOpen] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);
    const [customerToToggle, setCustomerToToggle] = useState(null);
    const [toggling, setToggling] = useState(false);

    const list = usePagedList(getCustomersApi, {
        initialSort: { field: "name", direction: "asc" },
        initialFilters: { active: ["true"] },
        errorTitle: "Erro ao carregar clientes",
        errorMessage: "Não foi possível carregar os clientes.",
    });

    function openCreate() {
        setEditingCustomer(null);
        setFormOpen(true);
    }

    function openEdit(customer) {
        setEditingCustomer(customer);
        setFormOpen(true);
    }

    function closeForm() {
        setFormOpen(false);
        setEditingCustomer(null);
    }

    async function saveCustomer(data) {
        try {
            if (editingCustomer) {
                await updateCustomerApi(editingCustomer.id, data);
            } else {
                await createCustomerApi(data);
            }
            closeForm();
            await list.reload();
        } catch (error) {
            showError({ title: "Erro ao salvar cliente", defaultMessage: "Não foi possível salvar o cliente.", error, closeLabel: "Revisar dados" });
        }
    }

    async function toggleActive() {
        try {
            setToggling(true);
            await setCustomerActiveApi(customerToToggle.id, !customerToToggle.active);
            setCustomerToToggle(null);
            await list.reload();
        } catch (error) {
            showError({ title: "Erro ao alterar cliente", defaultMessage: "Não foi possível alterar a situação do cliente.", error });
        } finally {
            setToggling(false);
        }
    }

    const columns = [
        { title: "Nome", field: "name", sortField: "name" },
        { title: "Apelido", field: "nicknameText" },
        { title: "Tipo", field: "typeText", filter: list.columnFilter("types", CUSTOMER_TYPES) },
        { title: "CPF/CNPJ", field: "documentText" },
        { title: "Telefone", field: "phoneText" },
        { title: "Cidade", field: "cityText" },
        { title: "Situação", field: "activeText", status: ACTIVE_STATUSES, filter: list.columnFilter("active", ACTIVE_STATUSES) },
    ];

    const actions = [
        { title: "Editar cliente", Icon: LuPencil, onClick: openEdit },
        { title: "Desativar ou reativar", Icon: LuPower, onClick: setCustomerToToggle },
    ];

    const rows = list.rows.map((customer) => {
        const phone = primary(customer.phoneNumbers);
        const address = primary(customer.addresses);

        return {
            ...customer,
            nicknameText: customer.nickname || "-",
            typeText: labelOf(CUSTOMER_TYPES, customer.type),
            documentText: customer.document ? formatDocument(customer.document) : "-",
            phoneText: phone ? `${formatPhone(phone.number)}${phone.whatsapp ? " (WhatsApp)" : ""}` : "-",
            cityText: address ? `${address.city}/${address.state}` : "-",
            activeText: String(customer.active),
        };
    });

    return (
        <div className={styles.customers}>
            <div className={styles.top}>
                <Tabs tabs={CUSTOMER_TABS} activeTab="customers" label="Seções de clientes" />
                <div className={styles.topInputs}>
                    <SearchField name="cliente" value={list.search} onChange={list.setSearch} />
                    <ReportsButton report="customers-register" />
                    <CreateButton label="Novo cliente" onClick={openCreate} />
                </div>
            </div>

            <DataTable
                columns={columns}
                data={rows}
                actions={actions}
                sort={list.sort}
                onSort={list.toggleSort}
                loading={list.loading}
                emptyMessage="Nenhum cliente encontrado."
            />

            <Pagination
                currentPage={list.page}
                totalPages={list.totalPages}
                totalElements={list.totalElements}
                pageSize={list.pageSize}
                onPageChange={list.setPage}
            />

            <Modal open={formOpen} onClose={closeForm}>
                <CustomerForm
                    customer={editingCustomer}
                    title={editingCustomer ? "Editar cliente" : "Cadastrar novo cliente"}
                    onSave={saveCustomer}
                    onCancel={closeForm}
                />
            </Modal>

            <ActiveToggleModal
                item={customerToToggle}
                entityName="cliente"
                loading={toggling}
                onConfirm={toggleActive}
                onCancel={() => setCustomerToToggle(null)}
            />
        </div>
    );
}
