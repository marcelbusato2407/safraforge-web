export const OFFLINE_MESSAGE = "O servidor não respondeu. Verifique sua conexão com a internet ou se o sistema está no ar e tente novamente.";

const SERVER_ERROR_MESSAGE = "Ocorreu um erro inesperado no servidor. Tente novamente em instantes.";

// Field names sent by the API validation, shown with their Portuguese label.
const FIELD_LABELS = {
    name: "Nome",
    nickname: "Apelido",
    email: "Email",
    phoneNumber: "Telefone",
    phoneNumbers: "Telefones",
    number: "Número",
    type: "Tipo",
    document: "CPF/CNPJ",
    farmName: "Nome da fazenda",
    farmDocument: "CPF/CNPJ da fazenda",
    postalCode: "CEP",
    street: "Rua",
    district: "Bairro",
    city: "Cidade",
    state: "Estado",
    unitPrice: "Preço unitário",
    unitOfMeasurement: "Unidade",
    minimumStock: "Estoque mínimo",
    description: "Descrição",
    quantity: "Quantidade",
    productId: "Produto",
    customerId: "Cliente",
    sellerId: "Vendedor",
    orderDate: "Data do pedido",
    items: "Itens",
    paymentMethod: "Forma de pagamento",
    amount: "Valor",
    dueDate: "Vencimento",
    paidDate: "Data do pagamento",
    scheduledDate: "Data programada",
    licensePlate: "Placa",
    observation: "Observação",
    reason: "Motivo",
    newPassword: "Nova senha",
    currentPassword: "Senha atual",
    password: "Senha",
    modules: "Módulos",
    count: "Parcelas",
    firstDueDate: "Primeiro vencimento",
};

export function isTemporaryError(error) {
    return Boolean(error?.offline) || (error?.status >= 500 && error?.status !== 502);
}

export function extractErrorMessage(error, defaultMessage) {
    if (error?.offline) return `${defaultMessage} ${OFFLINE_MESSAGE}`;

    if (isTemporaryError(error)) return `${defaultMessage} ${SERVER_ERROR_MESSAGE}`;

    const serverMessage = error?.serverMessage;

    if (!serverMessage) return defaultMessage;

    return formatServerMessage(serverMessage);
}

function formatServerMessage(message) {
    const fieldError = message.match(/^([\w.[\]]+): (.+)$/);

    const text = fieldError ? `${fieldLabel(fieldError[1])}: ${fieldError[2]}` : message;

    return /[.!?]$/.test(text) ? text : `${text}.`;
}

function fieldLabel(path) {
    const field = path.split(".").pop().replace(/\[\d+\]$/, "");
    return FIELD_LABELS[field] ?? field;
}
