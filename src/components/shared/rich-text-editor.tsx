"use client";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

import { useEffect, useId, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import { DocumentImport } from "./document-import";
import { Dropdown } from "./dropdown";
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
} from "lucide-react";

export function RichTextEditor({
  initialContent,
  initialFormat,
  disabled,
  onChange,
  onDirty,
  onBusy,
}: {
  initialContent: string;
  initialFormat: "HTML" | "PLAIN_TEXT";
  disabled?: boolean;
  onChange: (html: string) => void;
  onDirty: () => void;
  onBusy?: (busy: boolean) => void;
}) {
  const id = useId();
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, protocols: ["http", "https", "mailto"] },
      }),
      Markdown,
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
        disabled={disabled}
        onBusy={onBusy}
        onImport={(text) => {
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
            editor.isActive("heading", { level: 2 })
              ? "2"
              : editor.isActive("heading", { level: 3 })
                ? "3"
                : "p"
          }
          onChange={(value) => {
            if (value === "p") editor.chain().focus().setParagraph().run();
            else
              editor
                .chain()
                .focus()
                .setHeading({ level: Number(value) as 2 | 3 })
                .run();
          }}
          options={
            [
              { value: "p", label: "Đoạn văn" },
              { value: "2", label: "Tiêu đề 2" },
              { value: "3", label: "Tiêu đề 3" },
            ] as const
          }
        />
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
