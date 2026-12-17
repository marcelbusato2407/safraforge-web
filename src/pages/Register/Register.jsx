import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuArrowLeft } from "react-icons/lu";
import logo from "../../assets/images/logo.png";
import { registerFarmApi } from "../../api/authApi";
import { extractErrorMessage } from "../../utils/errors";
import { formatDocument, onlyDigits } from "../../utils/format";
import { saveSession } from "../../utils/session";
import styles from "../ForgotPassword/ForgotPassword.module.css";

// Creates a new farm and its first user, who becomes the administrator.
export default function Register() {

    const navigate = useNavigate();

    const [form, setForm] = useState({ farmName: "", farmDocument: "", name: "", email: "", password: "" });
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    function update(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    async function register() {
        setError("");

        if (form.password.length < 8) {
            setError("A senha deve ter pelo menos 8 caracteres.");
            return;
        }

        setSending(true);

        try {
            const session = await registerFarmApi({ ...form, farmDocument: onlyDigits(form.farmDocument) || null });
            saveSession(session);
            navigate("/inicio");
        } catch (requestError) {
            setError(extractErrorMessage(requestError, "Não foi possível cadastrar a fazenda."));
        } finally {
            setSending(false);
        }
    }

    const fields = [
        { field: "farmName", placeholder: "Nome da fazenda", required: true },
        { field: "farmDocument", placeholder: "CPF ou CNPJ da fazenda (opcional)", format: formatDocument },
        { field: "name", placeholder: "Seu nome", required: true, autoComplete: "name" },
        { field: "email", placeholder: "Seu e-mail", type: "email", required: true, autoComplete: "username" },
        { field: "password", placeholder: "Senha (mínimo 8 caracteres)", type: "password", required: true, autoComplete: "new-password" },
    ];

    return (
        <form
            className={styles.container}
            onSubmit={(e) => {
                e.preventDefault();
                register();
            }}
        >
            <img className={styles.logo} src={logo} alt="Logo SafraForge" />

            <p className={styles.title}>Cadastre sua fazenda</p>
            <p className={styles.description}>
                Você será o administrador e poderá convidar os outros usuários depois.
            </p>

            {fields.map((item) => (
                <div key={item.field} className={styles.field}>
                    <div className={styles.inputContainer}>
                        <input
                            type={item.type ?? "text"}
                            required={item.required}
                            placeholder={item.placeholder}
                            aria-label={item.placeholder}
                            autoComplete={item.autoComplete}
                            value={form[item.field]}
                            onChange={(e) => update(item.field, item.format ? item.format(e.target.value) : e.target.value)}
                        />
                    </div>
                </div>
            ))}

            {error && <p className={styles.invalidFieldMessage}>{error}</p>}

            <button type="submit" className={styles.mainButton} disabled={sending}>
                {sending ? "Cadastrando..." : "Cadastrar"}
            </button>

            <Link to="/" className={styles.backLink}>
                <LuArrowLeft /> Voltar para o login
            </Link>
        </form>
    );
}
