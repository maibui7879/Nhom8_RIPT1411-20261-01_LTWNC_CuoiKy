"use client";
import "@/features/documents/reading.css";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

import { useEffect, useId, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import {
  DefinitionList,
  DefinitionTerm,
  DefinitionDescription,
  PageBreak,
} from "@/features/documents/structure";
import { uploadReadingImage } from "@/features/documents/image-upload";
import { DocumentImport } from "./document-import";
import { Dropdown } from "./dropdown";
import { FontSize, validFontSize } from "@/features/documents/font-size";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Undo2,
  Redo2,
  Link2,
  Unlink,
  ImagePlus,
  Table2,
  FilePlus2,
  BookOpen,
} from "lucide-react";

const ReadingImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: "img[src]",
        getAttrs: (element) =>
          /^https?:\/\//i.test(element.getAttribute("src") ?? "")
            ? null
            : false,
      },
    ];
  },
});

export function RichTextEditor({
  initialContent,
  initialFormat,
  disabled,
  onChange,
  onDirty,
  onBusy,
  courseId,
  revisionId,
}: {
  initialContent: string;
  initialFormat: "HTML" | "PLAIN_TEXT";
  disabled?: boolean;
  onChange: (html: string) => void;
  onDirty: () => void;
  onBusy?: (busy: boolean) => void;
  courseId: string;
  revisionId?: string;
}) {
  const id = useId();
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState("");
  const imageInput = useRef<HTMLInputElement>(null);
  const imageController = useRef<AbortController | null>(null);
  const imageHandler = useRef<(file: File, position?: number) => void>(
    () => {},
  );
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        link: { openOnClick: false, protocols: ["http", "https", "mailto"] },
      }),
      Markdown,
      FontSize,
      TableKit.configure({ table: { resizable: false, renderWrapper: true } }),
      ReadingImage.configure({ allowBase64: false }),
      DefinitionList,
      DefinitionTerm,
      DefinitionDescription,
      PageBreak,
    ],
    content: initialContent,
    contentType: initialFormat === "HTML" ? "html" : "markdown",
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editable: !disabled,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Nội dung bài đọc",
        "aria-multiline": "true",
      },
      handlePaste: (_view, event) => {
        const file = Array.from(event.clipboardData?.files ?? []).find(
          (entry) => entry.type.startsWith("image/"),
        );
        if (!file) return false;
        event.preventDefault();
        imageHandler.current(file);
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        const file = Array.from(event.dataTransfer?.files ?? []).find((entry) =>
          entry.type.startsWith("image/"),
        );
        if (!file || moved) return false;
        event.preventDefault();
        imageHandler.current(
          file,
          view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos,
        );
        return true;
      },
    },
    onCreate: ({ editor }) => onChange(editor.isEmpty ? "" : editor.getHTML()),
    onUpdate: ({ editor }) => {
      onChange(editor.isEmpty ? "" : editor.getHTML());
      onDirty();
    },
  });
  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);
  useEffect(() => () => imageController.current?.abort(), []);
  useEffect(() => {
    imageHandler.current = async (file, position) => {
      if (!editor || editor.isDestroyed || disabled || imageController.current)
        return;
      const abort = new AbortController();
      imageController.current = abort;
      const insertAt = position ?? editor.state.selection.from;
      setImageBusy(true);
      setImageError("");
      onBusy?.(true);
      editor.setEditable(false, false);
      try {
        const src = await uploadReadingImage(
          courseId,
          revisionId,
          file,
          abort.signal,
        );
        abort.signal.throwIfAborted();
        if (!editor.isDestroyed)
          editor
            .chain()
            .insertContentAt(
              Math.min(insertAt, editor.state.doc.content.size),
              { type: "image", attrs: { src, alt: file.name } },
            )
            .run();
      } catch (cause) {
        if (!abort.signal.aborted)
          setImageError(
            cause instanceof Error ? cause.message : "Không tải được ảnh.",
          );
      } finally {
        imageController.current = null;
        if (!editor.isDestroyed) {
          editor.setEditable(true, false);
          setImageBusy(false);
          onBusy?.(false);
        }
      }
    };
  }, [editor, disabled, courseId, revisionId, onBusy]);
  if (!editor)
    return <LoadingSpinner inline label="Đang tải trình soạn thảo…" />;
  const tools = [
    {
      label: "Đậm",
      icon: Bold,
      active: editor.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Nghiêng",
      icon: Italic,
      active: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Danh sách",
      icon: List,
      active: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Danh sách đánh số",
      icon: ListOrdered,
      active: editor.isActive("orderedList"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Trích dẫn",
      icon: Quote,
      active: editor.isActive("blockquote"),
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
  ];
  return (
    <div className="rich-text-editor" aria-disabled={disabled}>
      <DocumentImport
        courseId={courseId}
        revisionId={revisionId}
        disabled={disabled}
        onBusy={onBusy}
        onImport={({ text, html, pageBreaks }) => {
          if (html) {
            let currentPageHasContent = false;
            editor.state.doc.forEach((node) => {
              if (node.type.name === "pageBreak") currentPageHasContent = false;
              else if (!node.isTextblock || node.content.size > 0)
                currentPageHasContent = true;
            });
            const separator =
              pageBreaks !== undefined && currentPageHasContent
                ? '<hr data-page-break="true">'
                : "";
            editor
              .chain()
              .insertContentAt(editor.state.doc.content.size, separator + html)
              .run();
            return;
          }
          const paragraphs = text
            .split(/\n+/)
            .filter((line) => line.trim())
            .map((line) => ({
              type: "paragraph",
              content: [{ type: "text", text: line }],
            }));
          editor
            .chain()
            .insertContentAt(editor.state.doc.content.size, paragraphs)
            .run();
        }}
      />
      <div
        className="rich-text-toolbar"
        role="group"
        aria-label="Định dạng nội dung"
      >
        <Dropdown
          ariaLabel="Kiểu đoạn văn"
          disabled={disabled}
          value={
            editor.isActive("heading", { level: 1 })
              ? "1"
              : editor.isActive("heading", { level: 2 })
                ? "2"
                : editor.isActive("heading", { level: 3 })
                  ? "3"
                  : editor.isActive("heading", { level: 4 })
                    ? "4"
                    : editor.isActive("heading", { level: 5 })
                      ? "5"
                      : editor.isActive("heading", { level: 6 })
                        ? "6"
                        : "p"
          }
          onChange={(value) => {
            if (value === "p") editor.chain().focus().setParagraph().run();
            else
              editor
                .chain()
                .focus()
                .setHeading({ level: Number(value) as 1 | 2 | 3 | 4 | 5 | 6 })
                .run();
          }}
          options={
            [
              { value: "p", label: "Đoạn văn" },
              { value: "1", label: "Tiêu đề 1" },
              { value: "2", label: "Tiêu đề 2" },
              { value: "3", label: "Tiêu đề 3" },
              { value: "4", label: "Tiêu đề 4" },
              { value: "5", label: "Tiêu đề 5" },
              { value: "6", label: "Tiêu đề 6" },
            ] as const
          }
        />
        <label className="editor-font-size">
          <span className="sr-only">Cỡ chữ (pt)</span>
          <input
            type="number"
            min={8}
            max={72}
            step={0.5}
            disabled={disabled}
            key={String(editor.getAttributes("fontSize").size ?? "default")}
            defaultValue={editor.getAttributes("fontSize").size ?? ""}
            placeholder="pt"
            aria-label="Cỡ chữ (pt)"
            onBlur={(event) => {
              const value = event.currentTarget.value;
              if (!value) {
                editor.chain().unsetMark("fontSize").run();
                return;
              }
              const size = validFontSize(value);
              if (size !== null)
                editor.chain().setMark("fontSize", { size }).run();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                event.currentTarget.blur();
                editor.commands.focus();
              }
            }}
          />
        </label>
        {tools.map(({ label, icon: Icon, active, run }) => (
          <button
            key={label}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            disabled={disabled}
            onClick={run}
          >
            <Icon size={17} />
          </button>
        ))}
        <button
          type="button"
          title="Chèn bảng"
          aria-label="Chèn bảng"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 2, withHeaderRow: true })
              .run()
          }
        >
          <Table2 size={17} />
        </button>
        <button
          type="button"
          title="Chèn ảnh"
          aria-label="Chèn ảnh"
          disabled={disabled}
          onClick={() => imageInput.current?.click()}
        >
          <ImagePlus size={17} />
        </button>
        <input
          ref={imageInput}
          className="sr-only"
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          aria-label="Chọn ảnh bài đọc"
          disabled={disabled}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) imageHandler.current(file);
          }}
        />
        <button
          type="button"
          title="Chèn ngắt trang sau khối hiện tại"
          aria-label="Chèn ngắt trang sau khối hiện tại"
          disabled={disabled}
          onClick={() => {
            const selection = editor.state.selection;
            const position = selection.$from.depth
              ? selection.$from.after(1)
              : selection.to;
            editor
              .chain()
              .focus()
              .insertContentAt(position, [
                { type: "pageBreak" },
                { type: "paragraph" },
              ])
              .run();
          }}
        >
          <FilePlus2 size={17} />
        </button>
        <button
          type="button"
          title="Chèn thuật ngữ và định nghĩa"
          aria-label="Chèn thuật ngữ và định nghĩa"
          disabled={disabled}
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertContent({
                type: "definitionList",
                content: [
                  {
                    type: "definitionTerm",
                    content: [{ type: "text", text: "Thuật ngữ" }],
                  },
                  {
                    type: "definitionDescription",
                    content: [
                      {
                        type: "paragraph",
                        content: [{ type: "text", text: "Định nghĩa" }],
                      },
                    ],
                  },
                ],
              })
              .run()
          }
        >
          <BookOpen size={17} />
        </button>
        <button
          type="button"
          title="Chèn liên kết"
          aria-label="Chèn liên kết"
          aria-expanded={linkOpen}
          disabled={disabled}
          onClick={() => {
            setLink(editor.getAttributes("link").href ?? "");
            setLinkError("");
            setLinkOpen(!linkOpen);
          }}
        >
          <Link2 size={17} />
        </button>
        <button
          type="button"
          title="Bỏ liên kết"
          aria-label="Bỏ liên kết"
          disabled={disabled || !editor.isActive("link")}
          onClick={() =>
            editor.chain().focus().extendMarkRange("link").unsetLink().run()
          }
        >
          <Unlink size={17} />
        </button>
        <button
          type="button"
          title="Hoàn tác"
          aria-label="Hoàn tác"
          disabled={disabled || !editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 size={17} />
        </button>
        <button
          type="button"
          title="Làm lại"
          aria-label="Làm lại"
          disabled={disabled || !editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 size={17} />
        </button>
      </div>
      {editor.isActive("table") && (
        <div
          className="rich-text-table-tools"
          role="group"
          aria-label="Chỉnh sửa bảng"
        >
          {[
            {
              label: "Thêm hàng",
              action: () => editor.chain().focus().addRowAfter().run(),
            },
            {
              label: "Thêm cột",
              action: () => editor.chain().focus().addColumnAfter().run(),
            },
            {
              label: "Xóa hàng",
              action: () => editor.chain().focus().deleteRow().run(),
            },
            {
              label: "Xóa cột",
              action: () => editor.chain().focus().deleteColumn().run(),
            },
            {
              label: "Gộp ô",
              action: () => editor.chain().focus().mergeCells().run(),
              unavailable: !editor.can().mergeCells(),
            },
            {
              label: "Tách ô",
              action: () => editor.chain().focus().splitCell().run(),
              unavailable: !editor.can().splitCell(),
            },
            {
              label: "Hàng tiêu đề",
              action: () => editor.chain().focus().toggleHeaderRow().run(),
            },
            {
              label: "Xóa bảng",
              action: () => editor.chain().focus().deleteTable().run(),
            },
          ].map(({ label, action, unavailable }) => (
            <button
              key={label}
              type="button"
              disabled={disabled || unavailable}
              onClick={action}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {imageBusy && (
        <div className="editor-image-feedback" role="status">
          <LoadingSpinner inline label="Đang tải ảnh…" />
          <button
            type="button"
            onClick={() => imageController.current?.abort()}
          >
            Hủy
          </button>
        </div>
      )}
      {imageError && (
        <p className="auth-error editor-image-feedback" role="alert">
          {imageError}
        </p>
      )}
      {linkOpen && (
        <div className="rich-text-link">
          <label htmlFor={id}>Đường dẫn</label>
          <input
            id={id}
            type="url"
            value={link}
            disabled={disabled}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              try {
                const url = new URL(link.trim());
                if (!["http:", "https:", "mailto:"].includes(url.protocol))
                  throw new Error();
                editor
                  .chain()
                  .focus()
                  .extendMarkRange("link")
                  .setLink({ href: url.href })
                  .run();
                setLinkOpen(false);
              } catch {
                setLinkError("Nhập đường dẫn http, https hoặc mailto hợp lệ.");
              }
            }}
          >
            Áp dụng
          </button>
          <button type="button" onClick={() => setLinkOpen(false)}>
            Hủy
          </button>
          {linkError && <p role="alert">{linkError}</p>}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
