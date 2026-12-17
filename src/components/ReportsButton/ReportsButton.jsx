import { useNavigate } from "react-router-dom";
import { LuFileText } from "react-icons/lu";
import styles from "./ReportsButton.module.css";

// Shortcut from a module to the reports page, already opening the given report.
export default function ReportsButton({ report }) {

    const navigate = useNavigate();

    return (
        <button
            type="button"
            className={styles.button}
            onClick={() => navigate(`/relatorios?relatorio=${report}`)}
        >
            <LuFileText className={styles.icon} aria-hidden="true" />
            <span className={styles.text}>Relatórios</span>
        </button>
    );
}
