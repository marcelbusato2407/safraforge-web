import { useState } from "react";

// Keeps the validation messages of a form, one per field.
export default function useFieldErrors() {

    const [errors, setErrors] = useState({});

    function clearError(field) {
        setErrors((current) => {
            if (!current[field]) return current;
            const rest = { ...current };
            delete rest[field];
            return rest;
        });
    }

    // Replaces all errors and tells whether the form is valid.
    function validate(newErrors) {
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    return { errors, clearError, validate };
}
