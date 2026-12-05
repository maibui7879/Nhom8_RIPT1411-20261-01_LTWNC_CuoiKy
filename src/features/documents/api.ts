export interface DocumentImportResult {
  text: string;
  html?: string;
  pageBreaks?: number;
  warnings?: string[];
  images?: {
    id: number;
    source: string;
    contentType: string;
    base64: string;
  }[];
}
export const documentsApi = {
  async importText(
    body: FormData | { url: string },
    signal?: AbortSignal,
  ): Promise<DocumentImportResult> {
    const file = body instanceof FormData;
    const response = await fetch("/api/documents/import", {
      method: "POST",
      credentials: "same-origin",
      signal,
      body: file ? body : JSON.stringify(body),
      ...(!file ? { headers: { "Content-Type": "application/json" } } : {}),
    });
    const payload = await response.json();
    if (!response.ok)
      throw new Error(payload.error?.message ?? "Không nhập được tài liệu.");
    if (
      typeof payload.text !== "string" ||
      (!payload.text.trim() && !payload.images?.length)
    )
      throw new Error("Tài liệu không có văn bản.");
    return {
      text: payload.text,
      ...(typeof payload.html === "string" ? { html: payload.html } : {}),
      ...(Array.isArray(payload.images) ? { images: payload.images } : {}),
      ...(Number.isInteger(payload.pageBreaks) && payload.pageBreaks >= 0
        ? { pageBreaks: payload.pageBreaks }
        : {}),
      ...(Array.isArray(payload.warnings)
        ? {
            warnings: payload.warnings.filter(
              (message: unknown): message is string =>
                typeof message === "string",
            ),
          }
        : {}),
    };
  },
};
