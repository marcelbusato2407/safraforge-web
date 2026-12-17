import { useEffect, useState } from "react";

// Measures an element's width and follows its changes.
// Uses a callback ref so it keeps working when the element is unmounted and mounted again.
export default function useElementWidth() {

    const [element, setElement] = useState(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        if (!element) return;

        setWidth(Math.floor(element.getBoundingClientRect().width));

        const observer = new ResizeObserver(([entry]) => {
            setWidth(Math.floor(entry.contentRect.width));
        });

        observer.observe(element);
        return () => observer.disconnect();
    }, [element]);

    return [setElement, width];
}
