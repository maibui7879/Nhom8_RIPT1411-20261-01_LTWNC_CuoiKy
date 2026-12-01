import { ChevronDown, ClipboardCheck, FileText, Video } from "lucide-react";
import type { CourseOutlineData } from "@/lib/contracts/course";
import { CourseContent, safeMediaUrl } from "./course-content";
import { DetailModal } from "@/components/modals/detail-modal";

export function AdminReviewOutline({
  outline,
}: {
  outline: CourseOutlineData;
}) {
  const lessons = outline.chapters.flatMap((chapter) => chapter.lessons);
  return (
    <section
      className="admin-review-outline"
      aria-labelledby="review-outline-title"
    >
      <div className="admin-review-section-heading">
        <h2 id="review-outline-title">Giáo trình gửi duyệt</h2>
        <span>
          {outline.chapters.length} chương · {lessons.length} bài ·{" "}
          {lessons.reduce((sum, lesson) => sum + lesson.items.length, 0)} nội
          dung
        </span>
      </div>
      {!outline.chapters.length && <p>Chưa có chương trong giáo trình.</p>}
      {outline.chapters.map((chapter, index) => (
        <details key={chapter.id} className="admin-review-chapter" open>
          <summary>
            <span className="admin-review-number">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="admin-review-chapter-title">{chapter.title}</span>
            <small>{chapter.lessons.length} bài học</small>
            <ChevronDown
              className="admin-review-chevron"
              size={16}
              aria-hidden="true"
            />
          </summary>
          {!chapter.lessons.length && <p>Chưa có bài học.</p>}
          {chapter.lessons.map((lesson, lessonIndex) => (
            <div key={lesson.id} className="admin-review-lesson">
              <h3>
                <span className="admin-review-lesson-number">
                  {index + 1}.{lessonIndex + 1}
                </span>
                {lesson.title}
              </h3>
              {!lesson.items.length && <p>Chưa có nội dung.</p>}
              {lesson.items.map((item) => (
                <div key={item.id} className="admin-review-item">
                  <DetailModal
                    title={item.title}
                    subtitle={`${chapter.title} / ${lesson.title} · ${item.required ? "Bắt buộc" : "Tùy chọn"}`}
                    triggerClassName="admin-review-item-trigger"
                    trigger={
                      <>
                        {item.type === "VIDEO" ? (
                          <Video size={16} aria-hidden="true" />
                        ) : item.type === "READING" ? (
                          <FileText size={16} aria-hidden="true" />
                        ) : (
                          <ClipboardCheck size={16} aria-hidden="true" />
                        )}
                        <span>{item.title}</span>
                        <small>
                          {item.type === "VIDEO"
                            ? "Video"
                            : item.type === "READING"
                              ? "Bài đọc"
                              : "Quiz"}
                          {item.required ? " · Bắt buộc" : " · Tùy chọn"}
                        </small>
                        <ChevronDown
                          className="admin-review-chevron"
                          size={15}
                          aria-hidden="true"
                        />
                      </>
                    }
                  >
                    <div className="admin-review-item-body">
                      {item.type === "READING" && (
                        <CourseContent
                          body={item.body}
                          format={item.bodyFormat ?? "PLAIN_TEXT"}
                        />
                      )}
                      {item.type === "VIDEO" && (
                        <>
                          {safeMediaUrl(item.videoUrl) ? (
                            <video
                              src={safeMediaUrl(item.videoUrl)}
                              controls
                              preload="metadata"
                              playsInline
                              aria-label={item.title}
                            />
                          ) : (
                            <p>Đường dẫn video không hợp lệ.</p>
                          )}
                          <p>
                            Thời lượng: {Math.floor(item.durationSeconds / 60)}{" "}
                            phút {item.durationSeconds % 60} giây
                          </p>
                          {!!item.attachments?.length && (
                            <ul>
                              {item.attachments.map(
                                (attachment, attachmentIndex) => (
                                  <li key={attachmentIndex}>
                                    <a
                                      href={safeMediaUrl(attachment.fileUrl)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      {attachment.fileName}
                                    </a>
                                  </li>
                                ),
                              )}
                            </ul>
                          )}
                        </>
                      )}
                      {item.type === "QUIZ" && (
                        <p>
                          Quiz: {item.quizId} · Phiên bản{" "}
                          {item.assessmentVersion}
                        </p>
                      )}
                    </div>
                  </DetailModal>
                </div>
              ))}
            </div>
          ))}
          {chapter.endSectionQuiz && (
            <p className="admin-review-chapter-quiz">
              <ClipboardCheck size={16} aria-hidden="true" />
              Quiz tổng kết chương · Phiên bản{" "}
              {chapter.endSectionQuiz.assessmentVersion} · Điểm đạt{" "}
              {chapter.endSectionQuiz.passingScorePercent}%
            </p>
          )}
        </details>
      ))}
    </section>
  );
}
