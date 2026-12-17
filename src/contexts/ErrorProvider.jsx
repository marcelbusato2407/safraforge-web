import { useCallback, useState } from "react";
import { ErrorContext } from "./ErrorContext";
import ErrorModal from "../components/ErrorModal/ErrorModal";
import { OFFLINE_MESSAGE, extractErrorMessage, isTemporaryError } from "../utils/errors";

// Keeps a queue of errors and shows one at a time. Equal errors are merged so a failing page shows a single modal.
export default function ErrorProvider({ children }) {

    const [queue, setQueue] = useState([]);

    const showError = useCallback(({ title, error, defaultMessage, message, details, retry, closeLabel }) => {
        if (error) console.error(error);
        if (error?.sessionExpired) return;

        const offline = Boolean(error?.offline);
        const canRetry = Boolean(retry) && isTemporaryError(error);
        const text = message ?? extractErrorMessage(error, defaultMessage);

        const newError = {
            key: offline ? "offline" : `${title}|${text}`,
            title: offline ? "Sem conexão com o servidor" : title,
            message: text,
            details,
            offline,
            closeLabel,
            actions: canRetry ? { [title]: retry } : {},
        };

        setQueue((current) => {
            const index = current.findIndex((item) => item.key === newError.key);

            if (index === -1) return [...current, newError];

            const existing = current[index];
            const actions = { ...existing.actions, ...newError.actions };
            const severalFailures = offline && Object.keys(actions).length > 1;

            const copy = [...current];
            copy[index] = {
                ...existing,
                actions,
                message: severalFailures ? `Alguns dados não puderam ser carregados. ${OFFLINE_MESSAGE}` : existing.message,
            };
            return copy;
        });
    }, []);

    const currentError = queue[0] ?? null;

    function close() {
        setQueue((current) => current.slice(1));
    }

    function retry() {
        const actions = Object.values(currentError?.actions ?? {});
        close();
        actions.forEach((action) => action());
    }

    return (
        <ErrorContext.Provider value={showError}>
            {children}
            <ErrorModal error={currentError} onClose={close} onRetry={retry} />
        </ErrorContext.Provider>
    );
}
