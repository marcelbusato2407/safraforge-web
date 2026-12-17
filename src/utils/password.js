// Rules for a new password, the same ones the API checks.
export function validateNewPassword(password, confirmation) {
    if (password.length < 8) return "A senha deve ter pelo menos 8 caracteres";
    if (password !== confirmation) return "As senhas não coincidem";
    return "";
}
