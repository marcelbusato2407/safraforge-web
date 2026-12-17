import { useCallback, useEffect, useState } from "react";
import { LuKeyRound, LuPencil, LuPower } from "react-icons/lu";
import CreateButton from "../../components/CreateButton/CreateButton";
import DataTable from "../../components/DataTable/DataTable";
import Modal from "../../components/Modal/Modal";
import ConfirmModal from "../../components/ConfirmModal/ConfirmModal";
import UserForm from "../../components/UserForm/UserForm";
import { createUserApi, getUsersApi, resetUserPasswordApi, setUserActiveApi, updateUserApi } from "../../api/userApi";
import { useError } from "../../contexts/ErrorContext";
import { getSessionUser } from "../../utils/session";
import { ACTIVE_STATUSES, APP_MODULES } from "../../utils/labels";
import { formatDateTime, formatPhone } from "../../utils/format";
import styles from "./Settings.module.css";
import useRetry from "../../hooks/useRetry";

function describeModules(user) {
    if (user.admin) return "Administrador";
    return APP_MODULES.filter((module) => user.modules.includes(module.value)).map((module) => module.label).join(", ");
}

export default function UsersPanel() {

    const showError = useError();

    const [retryKey, retry] = useRetry();
    const me = getSessionUser();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(null);
    const [userToToggle, setUserToToggle] = useState(null);
    const [userForPassword, setUserForPassword] = useState(null);
    const [newPassword, setNewPassword] = useState("");
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setUsers(await getUsersApi());
        } catch (error) {
            showError({ title: "Erro ao carregar usuários", defaultMessage: "Não foi possível carregar os usuários.", error, retry });
        } finally {
            setLoading(false);
        }
    }, [showError, retry]);

    useEffect(() => {
        load();
    }, [retryKey, load]);

    async function run(action, errorTitle, defaultMessage) {
        try {
            setBusy(true);
            await action();
            await load();
            return true;
        } catch (error) {
            showError({ title: errorTitle, defaultMessage, error });
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function saveUser(data) {
        const done = await run(
            () => (form.user ? updateUserApi(form.user.id, data) : createUserApi(data)),
            "Erro ao salvar usuário", "Não foi possível salvar o usuário."
        );
        if (done) setForm(null);
    }

    async function toggleActive() {
        const done = await run(() => setUserActiveApi(userToToggle.id, !userToToggle.active), "Erro ao alterar usuário", "Não foi possível alterar o usuário.");
        if (done) setUserToToggle(null);
    }

    async function resetPassword() {
        const done = await run(() => resetUserPasswordApi(userForPassword.id, newPassword), "Erro ao redefinir senha", "Não foi possível redefinir a senha.");
        if (done) {
            setUserForPassword(null);
            setNewPassword("");
        }
    }

    const columns = [
        { title: "Nome", field: "name" },
        { title: "Email", field: "email" },
        { title: "Telefone", field: "phoneText" },
        { title: "Acesso", field: "modulesText" },
        { title: "Último acesso", field: "lastLoginText" },
        { title: "Situação", field: "activeText", status: ACTIVE_STATUSES },
    ];

    const rows = users.map((user) => ({
        ...user,
        phoneText: user.phoneNumber ? formatPhone(user.phoneNumber) : "-",
        modulesText: describeModules(user),
        lastLoginText: user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Nunca entrou",
        activeText: String(user.active),
    }));

    const isMe = (user) => user.id === me?.id;

    const actions = [
        { title: "Editar usuário", Icon: LuPencil, onClick: (user) => setForm({ user }) },
        { title: "Definir senha provisória", Icon: LuKeyRound, onClick: setUserForPassword, disabled: isMe },
        { title: "Desativar ou reativar", Icon: LuPower, onClick: setUserToToggle, disabled: isMe },
    ];

    return (
        <>
            <div className={styles.filterNotice}>
                Cada pessoa entra com o próprio email e só vê os módulos liberados. Vendedores sem acesso de administrador só veem as próprias vendas.
            </div>

            <div className={styles.top}>
                <span />
                <CreateButton label="Novo usuário" onClick={() => setForm({})} />
            </div>

            <DataTable columns={columns} data={rows} actions={actions} loading={loading} emptyMessage="Nenhum usuário cadastrado." />

            <Modal open={form !== null} onClose={() => setForm(null)}>
                {form && <UserForm user={form.user} onSave={saveUser} onCancel={() => setForm(null)} />}
            </Modal>

            <ConfirmModal
                open={userToToggle !== null}
                title={userToToggle?.active ? "Desativar usuário" : "Reativar usuário"}
                message={userToToggle?.active
                    ? `${userToToggle?.name} não vai mais conseguir entrar no sistema. O histórico continua salvo.`
                    : `${userToToggle?.name} volta a conseguir entrar no sistema.`}
                confirmLabel={userToToggle?.active ? "Desativar" : "Reativar"}
                variant={userToToggle?.active ? "danger" : "primary"}
                loading={busy}
                onConfirm={toggleActive}
                onCancel={() => setUserToToggle(null)}
            />

            <ConfirmModal
                open={userForPassword !== null}
                title="Definir senha provisória"
                message={`Passe a senha para ${userForPassword?.name ?? ""}. No próximo acesso a pessoa vai criar uma senha nova.`}
                confirmLabel="Salvar senha"
                variant="primary"
                loading={busy}
                confirmDisabled={newPassword.length < 8}
                onConfirm={resetPassword}
                onCancel={() => setUserForPassword(null)}
            >
                <input type="text" placeholder="Senha provisória (mínimo 8 caracteres)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </ConfirmModal>
        </>
    );
}
