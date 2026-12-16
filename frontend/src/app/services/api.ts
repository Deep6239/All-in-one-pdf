const API_BASE = (import.meta as ImportMeta & {
    env?: { VITE_API_BASE_URL?: string };
}).env?.VITE_API_BASE_URL ?? "/api/pdf";

/**
 * Upload files to the backend.
 * Returns an array of { id, originalName, size }.
 */
export async function uploadFiles(
    files: File[],
    onProgress?: (percent: number) => void
): Promise<{ id: string; originalName: string; size: number }[]> {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", `${API_BASE}/upload`);

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && onProgress) {
                const percent = Math.round((event.loaded / event.total) * 100);
                onProgress(percent);
            }
        };

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                const data = JSON.parse(xhr.responseText);
                if (data.success) {
                    resolve(data.files);
                } else {
                    reject(new Error(data.error || "Upload failed"));
                }
            } else {
                try {
                    const data = JSON.parse(xhr.responseText);
                    reject(new Error(data.error || `Upload failed with status ${xhr.status}`));
                } catch {
                    reject(new Error(`Upload failed with status ${xhr.status}`));
                }
            }
        };

        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.send(formData);
    });
}

/**
 * Start a processing job.
 * Returns { jobId, status }.
 */
export async function processFiles(
    operation: string,
    fileIds: string[],
    options: Record<string, any> = {}
): Promise<{ jobId: string; status: string }> {
    const response = await fetch(`${API_BASE}/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation, fileIds, options }),
    });

    const data = await response.json();
    if (!data.success) {
        throw new Error(data.error || "Processing failed");
    }

    return { jobId: data.jobId, status: data.status };
}

export interface JobResult {
    id: string;
    operation: string;
    status: "pending" | "processing" | "completed" | "failed";
    error?: string;
    outputFile?: {
        id: string;
        originalName: string;
        size: number;
    };
    meta?: Record<string, any>;
}

/**
 * Poll job status until completed or failed.
 * Calls onUpdate with each status check.
 */
export async function pollJobStatus(
    jobId: string,
    onUpdate?: (job: JobResult) => void,
    intervalMs = 500,
    maxAttempts = 60
): Promise<JobResult> {
    for (let i = 0; i < maxAttempts; i++) {
        const response = await fetch(`${API_BASE}/job/${jobId}`);
        const data = await response.json();

        if (!data.success) {
            throw new Error(data.error || "Failed to check job status");
        }

        const job: JobResult = data.job;
        onUpdate?.(job);

        if (job.status === "completed" || job.status === "failed") {
            return job;
        }

        await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error("Processing timed out");
}

/**
 * Get the download URL for a file.
 */
export function getDownloadUrl(fileId: string): string {
    return `${API_BASE}/download/${fileId}`;
}

/**
 * Trigger a file download in the browser.
 */
export async function downloadFile(fileId: string, filename?: string): Promise<void> {
    const url = getDownloadUrl(fileId);
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Download failed");
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename || "processed.pdf";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
}

/**
 * Delete a file from the server.
 */
export async function deleteFile(fileId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/file/${fileId}`, {
        method: "DELETE",
    });

    const data = await response.json();
    if (!data.success) {
        throw new Error(data.error || "Delete failed");
    }
}

/**
 * Get page count of a PDF file.
 */
export async function getPageCount(fileId: string): Promise<number> {
    const response = await fetch(`${API_BASE}/pagecount/${fileId}`);
    const data = await response.json();
    if (!data.success) {
        throw new Error(data.error || "Failed to get page count");
    }
    return data.pageCount;
}

/**
 * Get the thumbnail URL for a specific page of a PDF.
 */
export function getPageThumbnailUrl(fileId: string, pageIndex: number, width: number = 200): string {
    return `${API_BASE}/thumbnail/${fileId}/${pageIndex}?width=${width}`;
}
