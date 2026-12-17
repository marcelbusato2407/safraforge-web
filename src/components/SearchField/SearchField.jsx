import { useState } from "react";
import { IoSearchOutline } from "react-icons/io5";
import styles from "./SearchField.module.css";

export default function SearchField({ name, value, onChange }) {

    const [focused, setFocused] = useState(false);

    const showIcon = !focused && value === "";

    return (
        <div className={styles.container}>
            {showIcon && <IoSearchOutline className={styles.icon} strokeWidth={0.4} />}
            <input
                className={`${styles.input} ${showIcon ? styles.withIcon : ""}`}
                type="text"
                placeholder={"Buscar " + name}
                aria-label={name}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
            />
        </div>
    );
}
