import { useRef, useState } from "react";
import { LuImagePlus, LuX } from "react-icons/lu";
import styles from "./ImageField.module.css";

// value is an image URL (object URL or loaded file). The parent uploads the chosen file.
export default function ImageField({ value, onSelect, onRemove, iconSize = 28, label = "Adicionar imagem" }) {

    const inputRef = useRef(null);
    const [dragging, setDragging] = useState(false);

    function selectIfImage(file) {
        if (file && file.type.startsWith("image/")) {
            onSelect(file);
        }
    }

    function handleFileChosen(e) {
        selectIfImage(e.target.files[0]);
        e.target.value = "";
    }

    function handleDrop(e) {
        e.preventDefault();
        setDragging(false);
        selectIfImage(e.dataTransfer.files[0]);
    }

    return (
        <div
            className={`${styles.field} ${value ? styles.withImage : ""} ${dragging ? styles.dragging : ""}`}
            onClick={() => inputRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
        >
            <input
                ref={inputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleFileChosen}
            />

            {value ? (
                <>
                    <img src={value} alt="Imagem selecionada" className={styles.preview} />
                    <button
                        type="button"
                        className={styles.remove}
                        onClick={(e) => { e.stopPropagation(); onRemove(); }}
                        aria-label="Remover imagem"
                    >
                        <LuX />
                    </button>
                </>
            ) : (
                <div className={styles.placeholder}>
                    <LuImagePlus size={iconSize} />
                    <span>{label}</span>
                </div>
            )}
        </div>
    );
}
