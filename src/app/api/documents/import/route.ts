import { NextResponse, type NextRequest } from "next/server";
import { authError, isSameOrigin, serverUser } from "@/lib/auth-server";
import { BodyTooLarge, readBody } from "@/lib/request-body";
import {
  docxRichText,
  pdfRichText,
} from "@/features/documents/import-formatting";
import type { DocumentImportResult } from "@/features/documents/api";

const MAX_FILE = 10 * 1024 * 1024;
const MAX_TEXT = 200000;

async function googleDocument(link: unknown) {
  if (typeof link !== "string") throw new Error("INVALID_LINK");
  const source = new URL(link);
  const id = source.pathname.match(
    /^\/document\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]+)(?:\/|$)/,
  )?.[1];
  if (
    source.protocol !== "https:" ||
    source.hostname !== "docs.google.com" ||
    source.port ||
    source.username ||
    source.password ||
    !id
  )
    throw new Error("INVALID_LINK");
  let url = `https://docs.google.com/document/d/${id}/export?format=txt`;
  const signal = AbortSignal.timeout(20000);
  for (let hop = 0; hop < 4; hop++) {
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal,
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) break;
      const next = new URL(location, url);
      if (
        next.protocol !== "https:" ||
        next.port ||
        next.username ||
        next.password ||
        !(
          next.hostname === "docs.google.com" ||
          next.hostname.endsWith(".googleusercontent.com") ||
          next.hostname === "drive.usercontent.google.com"
        )
      )
        break;
      url = next.href;
      continue;
    }
    if (
      !response.ok ||
      !response.headers.get("content-type")?.includes("text/plain")
    ) {
      await response.body?.cancel();
      break;
    }
    const bytes = await readBody(response, MAX_FILE);
    return new TextDecoder().decode(bytes);
  }
  throw new Error("GOOGLE_ACCESS");
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request))
    return authError(403, "FORBIDDEN", "Origin không hợp lệ.");
  try {
    const session = await serverUser();
    if (!session.user)
      return authError(
        session.status,
        "UNAUTHORIZED",
        "Phiên đăng nhập không hợp lệ.",
      );
    if (
      session.user.role !== "INSTRUCTOR" ||
      session.user.status === "INACTIVE"
    )
      return authError(403, "FORBIDDEN", "Chỉ giảng viên được nhập tài liệu.");
    const contentType = request.headers.get("content-type") ?? "";
    let text: string;
    let html: string | undefined;
    let images: DocumentImportResult["images"];
    let pageBreaks: number | undefined;
    let warnings: string[] | undefined;
    if (contentType.includes("application/json")) {
      const input = JSON.parse(
        new TextDecoder().decode(await readBody(request, 4096)),
      );
      text = await googleDocument(input.url);
    } else if (contentType.includes("multipart/form-data")) {
      const bytes = await readBody(request, MAX_FILE + 16384);
      const form = await new Response(bytes, {
        headers: { "Content-Type": contentType },
      }).formData();
      const file = form.get("file");
      if (!(file instanceof File) || !file.size || file.size > MAX_FILE)
        return authError(
          400,
          "INVALID_FILE",
          "Chọn file DOCX hoặc PDF, tối đa 10 MB.",
        );
      const data = new Uint8Array(await file.arrayBuffer());
      if (/\.docx$/i.test(file.name) && data[0] === 0x50 && data[1] === 0x4b) {
        ({ text, html, images, pageBreaks, warnings } =
          await docxRichText(data));
      } else if (
        /\.pdf$/i.test(file.name) &&
        new TextDecoder().decode(data.slice(0, 1024)).includes("%PDF-")
      ) {
        const { getDocumentProxy } = await import("unpdf");
        const pdf = await getDocumentProxy(data);
        try {
          if (pdf.numPages > 200)
            return authError(
              400,
              "TOO_MANY_PAGES",
              "Chọn PDF có tối đa 200 trang.",
            );
          ({ text, html, pageBreaks, warnings } = await pdfRichText(
            pdf,
            MAX_TEXT,
          ));
        } finally {
          await pdf.loadingTask.destroy();
        }
      } else
        return authError(
          400,
          "UNSUPPORTED_FILE",
          "File không đúng định dạng DOCX hoặc PDF.",
        );
    } else
      return authError(
        415,
        "UNSUPPORTED_MEDIA_TYPE",
        "Chọn file DOCX/PDF hoặc liên kết Google Docs.",
      );
    text = text
      .replace(/\r\n?/g, "\n")
      .replace(/\u0000/g, "")
      .trim();
    if (!text && !images?.length)
      return authError(
        422,
        "NO_TEXT",
        "Không tìm thấy văn bản. PDF scan cần được nhận dạng chữ (OCR) trước khi nhập.",
      );
    if (text.length > MAX_TEXT || (html && html.length > MAX_TEXT * 8))
      throw new BodyTooLarge();
    return NextResponse.json(
      {
        text,
        ...(html ? { html } : {}),
        ...(images?.length ? { images } : {}),
        ...(pageBreaks !== undefined ? { pageBreaks } : {}),
        ...(warnings?.length ? { warnings } : {}),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "DOCUMENT_IMAGE_LIMIT")
      return authError(
        413,
        "DOCUMENT_IMAGE_LIMIT",
        "Mỗi lần nhập hỗ trợ tối đa 20 ảnh, tổng dung lượng ảnh tối đa 10 MB.",
      );
    if (error instanceof Error && error.message === "DOCUMENT_IMAGE_TYPE")
      return authError(
        422,
        "DOCUMENT_IMAGE_TYPE",
        "Tài liệu có ảnh chưa hỗ trợ. Chuyển ảnh sang PNG, JPEG, GIF hoặc WebP rồi nhập lại.",
      );
    if (
      error instanceof BodyTooLarge ||
      (error instanceof Error && error.message === "DOCUMENT_TEXT_LIMIT")
    )
      return authError(
        413,
        "DOCUMENT_TOO_LARGE",
        "Tài liệu vượt giới hạn 10 MB hoặc 200.000 ký tự.",
      );
    if (error instanceof Error && error.message === "INVALID_LINK")
      return authError(
        400,
        "INVALID_LINK",
        "Nhập liên kết tài liệu docs.google.com/document/d/… hợp lệ.",
      );
    if (error instanceof Error && error.message === "GOOGLE_ACCESS")
      return authError(
        422,
        "GOOGLE_ACCESS",
        "Không đọc được Google Docs. Bật quyền xem bằng liên kết và cho phép tải xuống, hoặc tải tài liệu thành DOCX rồi nhập file.",
      );
    if (error instanceof Error && error.name === "TimeoutError")
      return authError(
        504,
        "DOCUMENT_TIMEOUT",
        "Tài liệu phản hồi quá chậm. Vui lòng thử lại.",
      );
    return authError(
      422,
      "DOCUMENT_IMPORT_FAILED",
      "Không đọc được tài liệu. Kiểm tra file có bị hỏng, đặt mật khẩu hoặc hạn chế truy cập không.",
    );
  }
}
