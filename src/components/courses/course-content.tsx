import Markdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

export function safeMediaUrl(value: string) {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function CourseContent({
  body,
  format = "PLAIN_TEXT",
}: {
  body: string;
  format?: "PLAIN_TEXT" | "HTML" | "MARKDOWN";
}) {
  return (
    <div className="course-rich-content">
      {format === "PLAIN_TEXT" ? (
        <p className="course-plain-text">{body}</p>
      ) : (
        <Markdown
          rehypePlugins={
            format === "HTML" ? [rehypeRaw, rehypeSanitize] : [rehypeSanitize]
          }
          components={{
            a: ({ href, children }) => (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
          }}
        >
          {body}
        </Markdown>
      )}
    </div>
  );
}
