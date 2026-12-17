import { Outlet } from "react-router-dom";
import Menu from "../../components/Menu/Menu";
import styles from "./MainLayout.module.css";

export default function MainLayout() {
    return (
        <div className={styles.layout}>
            <Menu />
            <main>
                <Outlet />
            </main>
        </div>
    );
}
