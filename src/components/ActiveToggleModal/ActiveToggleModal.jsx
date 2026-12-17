import ConfirmModal from "../ConfirmModal/ConfirmModal";

// Confirms deactivating or reactivating a record. Inactive records stay in the history but leave the selectors.
export default function ActiveToggleModal({ item, entityName, onConfirm, onCancel, loading }) {
    const deactivating = item?.active;

    return (
        <ConfirmModal
            open={item !== null}
            title={deactivating ? `Desativar ${entityName}` : `Reativar ${entityName}`}
            message={item
                ? deactivating
                    ? `“${item.name}” não vai mais aparecer para novas vendas, mas continua no histórico. Você pode reativar depois.`
                    : `“${item.name}” volta a aparecer para novas vendas.`
                : ""}
            confirmLabel={deactivating ? "Desativar" : "Reativar"}
            loadingLabel={deactivating ? "Desativando..." : "Reativando..."}
            variant={deactivating ? "danger" : "primary"}
            loading={loading}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}
