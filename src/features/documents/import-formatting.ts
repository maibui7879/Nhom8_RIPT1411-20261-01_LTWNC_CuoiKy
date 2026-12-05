import type { PDFDocumentProxy } from "unpdf/pdfjs";
import type { DocumentImportResult } from "./api";
import {
  prepareDocxPagination,
  SOURCE_PAGE_STYLE,
  splitWordPages,
  type WordElement,
} from "./docx-pagination";

const PAGE_BREAK_HTML = '<hr data-page-break="true">';

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type Run = { text: string; size: number; bold: boolean; italic: boolean };
type Line = { runs: Run[]; y: number; end: number };

/** PDF usually contains positioned glyphs, not semantic headings. */
export async function pdfRichText(pdf: PDFDocumentProxy, maxText: number) {
  const lines: Line[] = [];
  const pageLines: Line[][] = [];
  let length = 0;
  const sizes = new Map<number, number>();
  for (let index = 1; index <= pdf.numPages; index++) {
    const page = await pdf.getPage(index);
    const content = await page.getTextContent();
    await page.getOperatorList();
    let line: Line | undefined;
    const currentPage: Line[] = [];
    pageLines.push(currentPage);
    for (const item of content.items) {
      if (!("str" in item)) continue;
      length += item.str.length + 1;
      if (length > maxText) throw new Error("DOCUMENT_TEXT_LIMIT");
      const size =
        Math.round(Math.hypot(item.transform[2], item.transform[3]) * 2) / 2 ||
        Math.abs(item.height) ||
        12;
      const y = item.transform[5];
      const x = item.transform[4];
      if (!line || Math.abs(line.y - y) > Math.max(2, size * 0.3)) {
        line = { runs: [], y, end: x };
        lines.push(line);
        currentPage.push(line);
      }
      let font: {
        name?: string;
        bold?: boolean;
        black?: boolean;
        italic?: boolean;
      } = {};
      try {
        font = page.commonObjs.get(item.fontName) as typeof font;
      } catch {
        /* Some PDFs omit embedded font metadata. */
      }
      const family = `${font?.name ?? ""} ${content.styles[item.fontName]?.fontFamily ?? ""}`;
      const previous = line.runs.at(-1)?.text ?? "";
      const gap =
        line.runs.length &&
        x - line.end > size * 0.12 &&
        !/\s$/.test(previous) &&
        !/^\s/.test(item.str)
          ? " "
          : "";
      line.runs.push({
        text: gap + item.str,
        size,
        bold: Boolean(
          font?.bold || font?.black || /bold|black|heavy|demi/i.test(family),
        ),
        italic: Boolean(
          font?.italic ||
          /italic|oblique/i.test(family) ||
          Math.abs(item.transform[2]) > size * 0.1,
        ),
      });
      line.end = x + item.width;
      if (item.str.trim())
        sizes.set(size, (sizes.get(size) ?? 0) + item.str.trim().length);
      if (item.hasEOL) line = undefined;
    }
    page.cleanup();
  }
  const bodySize = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 12;
  const html = pageLines
    .map((page) =>
      page
        .filter((line) => line.runs.some((run) => run.text.trim()))
        .map((line) => {
          const text = line.runs.map((run) => run.text).join("");
          const size = Math.max(...line.runs.map((run) => run.size));
          const ratio = size / bodySize;
          const short = text.trim().length <= 160;
          const tag =
            short && ratio >= 1.65
              ? "h1"
              : short && ratio >= 1.3
                ? "h2"
                : short && ratio >= 1.15
                  ? "h3"
                  : "p";
          const content = line.runs
            .map((run) => {
              let value = escapeHtml(run.text);
              if (run.bold) value = `<strong>${value}</strong>`;
              if (run.italic) value = `<em>${value}</em>`;
              const fontSize = Math.min(72, Math.max(8, run.size));
              return `<span data-font-size="${fontSize}">${value}</span>`;
            })
            .join("");
          return `<${tag}>${content}</${tag}>`;
        })
        .join(""),
    )
    .join(PAGE_BREAK_HTML);
  const emptyPages = pageLines.filter(
    (page) => !page.some((line) => line.runs.some((run) => run.text.trim())),
  ).length;
  return {
    text: lines
      .map((line) => line.runs.map((run) => run.text).join(""))
      .join("\n"),
    html,
    pageBreaks: Math.max(0, pdf.numPages - 1),
    warnings: emptyPages
      ? [
          `Có ${emptyPages} trang PDF không có văn bản đọc được; ảnh và nội dung scan chưa được nhập.`,
        ]
      : [],
  };
}

export async function docxRichText(data: Uint8Array) {
  const mammoth = await import("mammoth");
  const images: NonNullable<DocumentImportResult["images"]> = [];
  let imageBytes = 0;
  let imageError: Error | undefined;
  let imageCount = 0;
  let pageBreaks = 0;
  let skippedTableBreaks = 0;
  const sizes = Array.from({ length: 129 }, (_, index) => 8 + index / 2);
  const convert = (element: WordElement): WordElement => ({
    ...element,
    ...(element.type === "run" && element.fontSize
      ? {
          styleName: `ImportedFont${Math.min(72, Math.max(8, Math.round(element.fontSize * 2) / 2))}`,
        }
      : {}),
    ...(element.children ? { children: element.children.map(convert) } : {}),
  });
  const result = await mammoth.convertToHtml(
    { buffer: await prepareDocxPagination(data) },
    {
      externalFileAccess: false,
      includeEmbeddedStyleMap: false,
      ignoreEmptyParagraphs: false,
      convertImage: mammoth.images.imgElement(async (image) => {
        try {
          if (
            !["image/png", "image/jpeg", "image/gif", "image/webp"].includes(
              image.contentType,
            )
          )
            throw new Error("DOCUMENT_IMAGE_TYPE");
          const id = imageCount++;
          if (id >= 20) throw new Error("DOCUMENT_IMAGE_LIMIT");
          const buffer = await image.read();
          imageBytes += buffer.length;
          if (imageBytes > 10 * 1024 * 1024)
            throw new Error("DOCUMENT_IMAGE_LIMIT");
          const source = `https://document-import.invalid/images/${id}`;
          images.push({
            id,
            source,
            contentType: image.contentType,
            base64: buffer.toString("base64"),
          });
          return { src: source };
        } catch (cause) {
          imageError =
            cause instanceof Error ? cause : new Error("DOCUMENT_IMAGE_READ");
          throw cause;
        }
      }),
      transformDocument: (document: WordElement) => {
        const split = splitWordPages(convert(document));
        pageBreaks = split.pageBreaks;
        skippedTableBreaks = split.skippedTableBreaks;
        return split.document;
      },
      styleMap: [
        `p[style-name='${SOURCE_PAGE_STYLE}'] => hr.lms-source-page-break:fresh`,
        ...sizes.map(
          (size) =>
            `r[style-name='ImportedFont${size}'] => span.import-font-${String(size).replace(".", "-")}`,
        ),
      ],
    },
  );
  // Mammoth normally downgrades image failures to warnings. Do not import a
  // silently incomplete lesson when an embedded image cannot be processed.
  if (imageError) throw imageError;
  const html = result.value
    .replace(/<hr class="lms-source-page-break"\s*\/?\s*>/g, PAGE_BREAK_HTML)
    .replace(
      /class="import-font-(\d+)(?:-(5))?"/g,
      (_, size: string, half: string | undefined) =>
        `data-font-size="${size}${half ? ".5" : ""}"`,
    );
  const text = html
    .replace(/<\/(?:p|h[1-6]|li)>/g, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  const warnings: string[] = [];
  if (!pageBreaks)
    warnings.push(
      "DOCX không có mốc phân trang dùng được. Nội dung được nhập liên tục; xuất PDF nếu cần giữ đúng từng trang gốc.",
    );
  if (skippedTableBreaks)
    warnings.push(
      "Có mốc ngắt trang bên trong bảng; bảng được giữ nguyên để không làm mất cấu trúc ô. Các mốc này chưa được áp dụng.",
    );
  return { text, html, images, pageBreaks, warnings };
}
