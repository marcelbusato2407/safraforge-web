import { NavLink, useNavigate } from "react-router-dom";
import { LuLogOut, LuSettings } from "react-icons/lu";
import logo from "../../assets/images/logo.png";
import MenuLink from "../MenuLink/MenuLink";
import useFileUrl from "../../hooks/useFileUrl";
import { getSessionUser, hasModule, logout } from "../../utils/session";
import styles from "./Menu.module.css";

// Each link shows only when the user has access to its module.
const LINKS = [
    { to: "/inicio", label: "Início" },
    { to: "/vendas", label: "Vendas", module: "SALES" },
    { to: "/entregas", label: "Entregas", module: "DELIVERIES" },
    { to: "/recebimentos", label: "Recebimentos", module: "PAYMENTS" },
    { to: "/clientes", label: "Clientes", module: "CUSTOMERS" },
    { to: "/estoque", label: "Estoque", module: "INVENTORY" },
    { to: "/produtos", label: "Produtos", module: "PRODUCTS" },
    { to: "/relatorios", label: "Relatórios", module: "REPORTS" },
];

export default function Menu() {

    const navigate = useNavigate();
    const user = getSessionUser();
    const farmLogo = useFileUrl(user?.farmLogoFileId);

    function handleLogout() {
        logout();
        navigate("/");
    }

    return (
        <header className={styles.header}>
            <div className={styles.items}>
                <div className={styles.logos}>
                    <NavLink to="/inicio" className={styles.logoLink} aria-label="Ir para o início">
                        <img className={styles.logo} src={logo} alt="Logo SafraForge" />
                    </NavLink>
                    {farmLogo && (
                        <>
                            <span className={styles.separator} aria-hidden="true" />
                            <img className={styles.farmLogo} src={farmLogo} alt={`Logo ${user?.farmName ?? "da fazenda"}`} />
                        </>
                    )}
                </div>
                <nav className={styles.nav}>
                    {LINKS.filter((link) => !link.module || hasModule(link.module)).map((link) => (
                        <MenuLink key={link.to} to={link.to}>{link.label}</MenuLink>
                    ))}
                </nav>
                <div className={styles.userActions}>
                    <NavLink
                        to="/configuracoes"
                        className={({ isActive }) => `${styles.logout} ${isActive ? styles.activeAction : ""}`}
                        title={user?.name}
                    >
                        <LuSettings className={styles.logoutIcon} strokeWidth={1.5} />
                        Configurações
                    </NavLink>
                    <button className={styles.logout} onClick={handleLogout} aria-label="Sair">
                        <LuLogOut className={styles.logoutIcon} strokeWidth={1.5} />
                        Sair
                    </button>
                </div>
            </div>
        </header>
    );
}
