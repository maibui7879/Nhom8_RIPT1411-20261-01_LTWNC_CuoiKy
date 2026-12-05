"use client";
import "./reading.css";

import { useId, useRef, useState } from "react";
import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { readingPages } from "./reading-pages";

const richTextSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "dl",
    "dt",
    "dd",
    "tfoot",
    "caption",
  ],
  attributes: {
    ...defaultSchema.attributes,
    span: [
      ...(defaultSchema.attributes?.span ?? []),
      ["dataFontSize", /^(?:[89]|[1-6]\d|7[0-2])(?:\.5)?$/],
    ],
    hr: [...(defaultSchema.attributes?.hr ?? []), ["dataPageBreak", "true"]],
    th: [
      ...(defaultSchema.attributes?.th ?? []),
      "colSpan",
      "rowSpan",
      ["scope", "row", "col", "rowgroup", "colgroup"],
    ],
    td: [...(defaultSchema.attributes?.td ?? []), "colSpan", "rowSpan"],
  },
};

export function ReadingContent({
  body,
  format,
}: {
  body: string;
  format: "PLAIN_TEXT" | "HTML" | "MARKDOWN";
}) {
  const [position, setPosition] = useState({ body, format, page: 0 });
  const page =
    position.body === body && position.format === format ? position.page : 0;
  if (position.body !== body || position.format !== format)
    setPosition({ body, format, page: 0 });
  const content = useRef<HTMLDivElement>(null);
  const id = useId();
  function goTo(index: number) {
    setPosition({ body, format, page: index });
    content.current?.focus({ preventScroll: true });
    content.current?.scrollIntoView({ block: "start" });
  }
  return (
    <div className="course-rich-content" ref={content} tabIndex={-1} id={id}>
      {format === "PLAIN_TEXT" ? (
        <p className="course-plain-text">{body}</p>
      ) : (
        <Markdown
          rehypePlugins={
            format === "HTML"
              ? [rehypeRaw, [rehypeSanitize, richTextSchema], readingPages]
              : [rehypeSanitize]
          }
          components={{
            section: ({ node, children }) => {
              const index = Number(node?.properties.dataReadingPage);
              const total = Number(node?.properties.dataReadingTotal);
              if (!Number.isInteger(index) || !Number.isInteger(total))
                return <section>{children}</section>;
              if (index !== page) return null;
              return (
                <section aria-label={`Trang ${index + 1} / ${total}`}>
                  <div className="reading-page-content">{children}</div>
                  <nav
                    className="reading-pagination"
                    aria-label="Phân trang bài đọc"
                  >
                    <button
                      type="button"
                      disabled={page === 0}
                      aria-controls={id}
                      onClick={() => goTo(page - 1)}
                    >
                      Trước
                    </button>
                    <span role="status">
                      Trang {page + 1} / {total}
                    </span>
                    <button
                      type="button"
                      disabled={page >= total - 1}
                      aria-controls={id}
                      onClick={() => goTo(page + 1)}
                    >
                      Tiếp
                    </button>
                  </nav>
                </section>
              );
            },
            span: ({ node, children }) => {
              const size = Number(node?.properties.dataFontSize);
              return (
                <span
                  style={
                    Number.isFinite(size) && size >= 8 && size <= 72
                      ? { fontSize: `${size}pt` }
                      : undefined
                  }
                >
                  {children}
                </span>
              );
            },
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
            img: ({ src, alt, title }) => {
              if (typeof src !== "string" || !/^https?:\/\//i.test(src))
                return null;
              // Arbitrary instructor-uploaded URLs; dimensions are unknown at render time.
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt={alt ?? ""} title={title} loading="lazy" />
              );
            },
          }}
        >
          {body}
        </Markdown>
      )}
    </div>
  );
}
