import { unstable_rethrow } from "next/navigation";
import { courseReviewServer } from "@/services/course-review.server";

export async function AdminReviewQuiz({
  courseId,
  quizId,
  assessmentVersion,
}: {
  courseId: string;
  quizId: string;
  assessmentVersion: number;
}) {
  const preview = await courseReviewServer
    .getQuizPreview(courseId, quizId, assessmentVersion)
    .catch((error) => {
      unstable_rethrow(error);
      return null;
    });
  if (!preview)
    return (
      <p role="status">
        Không tải được Quiz phiên bản {assessmentVersion} của giáo trình này.
      </p>
    );

  const { quiz, questions } = preview;
  const { policy } = quiz;
  return (
    <>
      <p>
        <strong>{quiz.title}</strong> · Phiên bản {quiz.assessmentVersion}
      </p>
      <p>
        Điểm đạt {policy.passingScorePercent}% · Thời lượng{" "}
        {Math.floor(policy.durationSeconds / 60)} phút{" "}
        {policy.durationSeconds % 60} giây · Tối đa {policy.maxAttempts} lượt
      </p>
      {questions.length ? (
        <ol className="admin-review-quiz-questions">
          {questions.map((question) => (
            <li key={question.id}>
              <strong>{question.prompt}</strong> · {question.points} điểm
              <ul>
                {question.choices.map((choice) => (
                  <li key={choice.id}>
                    {choice.text}
                    {question.correctChoiceIds.includes(choice.id) && (
                      <strong> · Đáp án đúng</strong>
                    )}
                  </li>
                ))}
              </ul>
              {question.explanation && (
                <p>Giải thích: {question.explanation}</p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p>Quiz chưa có câu hỏi.</p>
      )}
    </>
  );
}
