import { GoPlus } from "react-icons/go";
import styles from "./CreateButton.module.css";

// Main action button of the pages ("Criar venda", "Criar cliente"...). The icon defaults to "+".
export default function CreateButton({ label, icon: Icon = GoPlus, onClick }) {
    return (
        <button type="button" className={styles.button} onClick={onClick}>
            <Icon className={styles.buttonIcon} />
            <span className={styles.buttonText}>{label}</span>
        </button>
    );
}
