import { Download, FileText } from "lucide-react";
import { safeMediaUrl } from "@/components/courses/course-content";
import type { LearningItemData } from "@/lib/contracts/course";

export function LearningResources({ item }: { item: LearningItemData }) {
  const files = item.type === "VIDEO" ? (item.attachments ?? []) : [];
  const safeFiles = files.filter((file) => safeMediaUrl(file.fileUrl));
  return (
    <section
      className="learning-player-resources"
      aria-labelledby="learning-resource-title"
    >
      <h3 id="learning-resource-title">Tài liệu bài học</h3>
      {safeFiles.length ? (
        <ul>
          {safeFiles.map((file) => (
            <li key={`${file.fileUrl}:${file.fileName}`}>
              <FileText size={18} aria-hidden="true" />
              <div>
                <strong>{file.fileName}</strong>
                <span>
                  {file.mimeType}
                  {file.sizeBytes > 0
                    ? ` · ${Math.ceil(file.sizeBytes / 1024)} KB`
                    : ""}
                </span>
              </div>
              <a
                href={safeMediaUrl(file.fileUrl)}
                target="_blank"
                rel="noopener noreferrer"
                download={file.fileName}
                aria-label={`Mở tài liệu ${file.fileName}`}
              >
                <Download size={16} aria-hidden="true" />
                Mở
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có tài liệu đính kèm cho nội dung này.</p>
      )}
    </section>
  );
}
