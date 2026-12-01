export interface DocumentImportResult {
  text: string;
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
    if (typeof payload.text !== "string" || !payload.text.trim())
      throw new Error("Tài liệu không có văn bản.");
    return { text: payload.text };
  },
};
