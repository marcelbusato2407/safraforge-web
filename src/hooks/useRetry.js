import { useCallback, useState } from "react";

// Gives a key to put in the dependencies of the effects that load data, and a function
// that changes it. The error dialog calls retry() and those effects run again.
export default function useRetry() {
    const [retryKey, setRetryKey] = useState(0);
    const retry = useCallback(() => setRetryKey((key) => key + 1), []);
    return [retryKey, retry];
}
