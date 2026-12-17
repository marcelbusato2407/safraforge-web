import { getFileApi } from "../api/fileApi";

// Opens a protected file (PDF or image) in a new tab.
export async function openFile(fileId) {
    const tab = window.open("", "_blank");
    const blob = await getFileApi(fileId);
    const url = URL.createObjectURL(blob);

    if (tab) {
        tab.location.href = url;
    } else {
        window.location.href = url;
    }

    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
