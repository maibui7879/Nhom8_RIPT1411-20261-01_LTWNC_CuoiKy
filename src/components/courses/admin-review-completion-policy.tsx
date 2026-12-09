import { unstable_rethrow } from "next/navigation";
import type {
  CourseOutlineData,
  RequiredAssessment,
} from "@/lib/contracts/course";
import { courseReviewServer } from "@/services/course-review.server";

export async function AdminReviewCompletionPolicy({
  outline,
  revisionId,
}: {
  outline: CourseOutlineData;
  revisionId?: string;
}) {
  const policy = await courseReviewServer
    .getCompletionPolicy(outline.courseId, revisionId)
    .catch((error) => {
      unstable_rethrow(error);
      return null;
    });
  const quizTitles = new Map<string, string>();
  const chapterTitles = new Map<string, string>();
  for (const chapter of outline.chapters) {
    chapterTitles.set(chapter.id, chapter.title);
    if (chapter.endSectionQuiz)
      quizTitles.set(
        chapter.endSectionQuiz.quizId,
        `Quiz cuối chương ${chapter.title}`,
      );
    for (const lesson of chapter.lessons)
      for (const item of lesson.items)
        if (item.type === "QUIZ") quizTitles.set(item.quizId, item.title);
  }
  const assessmentList = (assessments: RequiredAssessment[]) =>
    assessments.length ? (
      <ul>
        {assessments.map((assessment) => (
          <li key={assessment.quizId}>
            {quizTitles.get(assessment.quizId) ?? "Quiz"} · v
            {assessment.assessmentVersion} · Điểm đạt{" "}
            {assessment.passingScorePercent}%
          </li>
        ))}
      </ul>
    ) : (
      <span>Không có</span>
    );

  return (
    <section
      className="admin-review-metadata"
      aria-labelledby="review-policy-title"
    >
      <h2 id="review-policy-title">Điều kiện hoàn thành &amp; chứng chỉ</h2>
      {policy?.courseId === outline.courseId &&
      policy.contentVersion === outline.contentVersion ? (
        <dl>
          <div>
            <dt>Thứ tự học</dt>
            <dd>
              {policy.sequence === "SEQUENTIAL" ? "Học tuần tự" : "Học tự do"}
            </dd>
          </div>
          <div>
            <dt>Chứng chỉ</dt>
            <dd>
              {policy.certificateEnabled
                ? "Cấp khi hoàn thành"
                : "Tắt cấp chứng chỉ"}
            </dd>
          </div>
          <div>
            <dt>Nội dung bắt buộc</dt>
            <dd>{policy.requiredItemIds.length} mục học</dd>
          </div>
          <div>
            <dt>Quiz bắt buộc của khóa</dt>
            <dd>{assessmentList(policy.requiredAssessments)}</dd>
          </div>
          {policy.chapterPolicies.map((chapter) => (
            <div key={chapter.chapterId}>
              <dt>{chapterTitles.get(chapter.chapterId) ?? "Chương"}</dt>
              <dd>
                {chapter.requiredItemIds.length} mục học bắt buộc
                {chapter.requiredAssessments.length > 0 &&
                  assessmentList(chapter.requiredAssessments)}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p role="status">
          Không tải được điều kiện hoàn thành của giáo trình này.
        </p>
      )}
    </section>
  );
}
