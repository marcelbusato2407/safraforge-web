import styles from "./Tabs.module.css";

export default function Tabs({ tabs, activeTab, onSelect, size = "normal", label }) {
    return (
        <nav className={`${styles.menu} ${size === "small" ? styles.small : ""}`} aria-label={label}>
            {tabs.map((tab) => (
                <button
                    key={tab.value}
                    type="button"
                    className={`${styles.tab} ${tab.value === activeTab ? styles.activeTab : ""}`}
                    aria-pressed={tab.value === activeTab}
                    onClick={() => onSelect?.(tab.value)}
                >
                    {tab.label}
                </button>
            ))}
        </nav>
    );
}
