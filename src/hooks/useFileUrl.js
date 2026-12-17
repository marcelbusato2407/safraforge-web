import { useEffect, useState } from "react";
import { getFileApi } from "../api/fileApi";

// Files are protected by the JWT, so images are downloaded as blobs and shown through an object URL.
export default function useFileUrl(fileId) {

    const [loaded, setLoaded] = useState({ fileId: null, url: null });

    useEffect(() => {
        if (!fileId) return;

        let active = true;
        let objectUrl = null;

        getFileApi(fileId)
            .then((blob) => {
                if (!active) return;
                objectUrl = URL.createObjectURL(blob);
                setLoaded({ fileId, url: objectUrl });
            })
            .catch(() => {
                if (active) setLoaded({ fileId, url: null });
            });

        return () => {
            active = false;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [fileId]);

    return fileId && loaded.fileId === fileId ? loaded.url : null;
}
