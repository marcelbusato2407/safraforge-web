import { useState } from "react";
import Tabs from "../../components/Tabs/Tabs";
import AccountPanel from "./AccountPanel";
import FarmPanel from "./FarmPanel";
import UsersPanel from "./UsersPanel";
import { isAdmin } from "../../utils/session";
import styles from "./Settings.module.css";

export default function Settings() {

    const admin = isAdmin();
    const tabs = [
        { value: "account", label: "Minha conta" },
        ...(admin ? [{ value: "farm", label: "Fazenda" }, { value: "users", label: "Usuários" }] : []),
    ];

    const [activeTab, setActiveTab] = useState("account");

    return (
        <div className={styles.settings}>
            <div className={styles.top}>
                <Tabs tabs={tabs} activeTab={activeTab} onSelect={setActiveTab} label="Seções de configurações" />
            </div>

            {activeTab === "account" && <AccountPanel />}
            {activeTab === "farm" && admin && <FarmPanel />}
            {activeTab === "users" && admin && <UsersPanel />}
        </div>
    );
}
