import { ReadingContent } from "@/features/documents/reading-content";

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
  return <ReadingContent body={body} format={format} />;
}
