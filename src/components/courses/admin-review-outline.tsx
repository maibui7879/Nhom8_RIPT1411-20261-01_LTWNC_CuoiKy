import { ChevronDown, ClipboardCheck, FileText, Video } from "lucide-react";
import { Suspense } from "react";
import type { CourseOutlineData } from "@/lib/contracts/course";
import { CourseContent, safeMediaUrl } from "./course-content";
import { AdminReviewQuiz } from "./admin-review-quiz";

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
          <summary id={`review-content-${chapter.id}`}>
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
              <h3 id={`review-content-${lesson.id}`}>
                <span className="admin-review-lesson-number">
                  {index + 1}.{lessonIndex + 1}
                </span>
                {lesson.title}
              </h3>
              {!lesson.items.length && <p>Chưa có nội dung.</p>}
              {lesson.items.map((item) => (
                <div key={item.id} className="admin-review-item">
                  <details className="admin-review-preview">
                    <summary
                      className="admin-review-item-trigger"
                      id={`review-content-${item.id}`}
                    >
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
                    </summary>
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
                              preload="none"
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
                        <Suspense
                          fallback={<p role="status">Đang tải Quiz…</p>}
                        >
                          <AdminReviewQuiz
                            courseId={outline.courseId}
                            quizId={item.quizId}
                            assessmentVersion={item.assessmentVersion}
                          />
                        </Suspense>
                      )}
                    </div>
                  </details>
                </div>
              ))}
            </div>
          ))}
          {chapter.endSectionQuiz && (
            <details className="admin-review-preview">
              <summary className="admin-review-item-trigger">
                <ClipboardCheck size={16} aria-hidden="true" />
                <span>Quiz tổng kết chương</span>
                <small>
                  Điểm đạt {chapter.endSectionQuiz.passingScorePercent}%
                </small>
                <ChevronDown
                  className="admin-review-chevron"
                  size={15}
                  aria-hidden="true"
                />
              </summary>
              <div className="admin-review-item-body">
                <Suspense fallback={<p role="status">Đang tải Quiz…</p>}>
                  <AdminReviewQuiz
                    courseId={outline.courseId}
                    quizId={chapter.endSectionQuiz.quizId}
                    assessmentVersion={chapter.endSectionQuiz.assessmentVersion}
                  />
                </Suspense>
              </div>
            </details>
          )}
        </details>
      ))}
    </section>
  );
}
