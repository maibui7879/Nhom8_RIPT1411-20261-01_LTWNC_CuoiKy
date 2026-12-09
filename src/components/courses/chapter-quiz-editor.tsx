"use client";
import { LoadingSpinner } from "@/components/shared/loading-spinner";

import { useAlertModal } from "@/components/modals/alert-modal";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { quizApi } from "@/features/quiz/api";
import {
  loadQuizQuestions,
  quizSkillsApi,
} from "@/features/quiz/authoring-api";
import type { ChapterOutline, SectionEndQuizRef } from "@/lib/contracts/course";
import type { CourseSkillData } from "@/lib/contracts/learning";
import type {
  CreateQuestionRequest,
  QuizData,
  QuestionAuthoringDTO,
} from "@/lib/contracts/quiz";
import { ApiClientError } from "@/lib/api-client";
import { toast } from "@/components/shared/toast";
import { ChapterQuizQuestionForm } from "./chapter-quiz-question-form";
import {
  formatQuizDuration,
  minutesToSeconds,
} from "@/features/quiz/quiz-duration.utils";

export function ChapterQuizEditor({
  courseId,
  chapter,
  revisionId,
  disabled,
  onBusy,
  onDirty,
  onClean,
  onAttach,
}: {
  courseId: string;
  chapter: ChapterOutline;
  revisionId?: string;
  disabled: boolean;
  onBusy: (busy: boolean) => void;
  onDirty: () => void;
  onClean: () => void;
  onAttach: (reference: SectionEndQuizRef) => Promise<boolean>;
}) {
  const prefix = useId();
  const { confirm } = useAlertModal();
  const recoveryKey = `lms:chapter-quiz:${courseId}:${revisionId ?? "original"}:${chapter.id}`;
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [questions, setQuestions] = useState<QuestionAuthoringDTO[]>([]);
  const [skills, setSkills] = useState<CourseSkillData[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<QuestionAuthoringDTO | "new" | null>(
    null,
  );
  const [uncertain, setUncertain] = useState(false);
  const lock = useRef(false);
  const created = useRef<QuizData | null>(null);
  const linkedQuizId = chapter.endSectionQuiz?.quizId;
  const attached = !!quiz && chapter.endSectionQuiz?.quizId === quiz.id;
  const readOnly = disabled || pending || loading || uncertain;
  const draft = quiz?.status === "DRAFT";

  useEffect(() => {
    let cancelled = false;
    async function load() {
      let recovered: string | null = null;
      try {
        recovered = sessionStorage.getItem(recoveryKey);
      } catch {
        /* Storage may be unavailable. */
      }
      const id = linkedQuizId ?? recovered;
      try {
        if (!id) return;
        const { data } = await quizApi.get(id);
        // Published quizzes can be inherited by a cloned course revision.
        const recovering = !linkedQuizId;
        if (
          data.courseId !== courseId ||
          data.placement !== "SECTION_END" ||
          (recovering &&
            (data.chapterId !== chapter.id ||
              (data.revisionId ?? null) !== (revisionId ?? null)))
        ) {
          throw new Error("Quiz không thuộc vị trí chương đang soạn.");
        }
        const list = await loadQuizQuestions(id);
        if (!cancelled) {
          setQuiz(data);
          created.current = data;
          setQuestions(list);
        }
      } catch (cause) {
        if (!cancelled) {
          setUncertain(true);
          setError(
            cause instanceof Error
              ? cause.message
              : "Không tải được quiz. Tải lại giáo trình trước khi tiếp tục.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [chapter.id, linkedQuizId, courseId, recoveryKey, revisionId]);

  async function action(work: () => Promise<void>) {
    if (lock.current || readOnly) return false;
    lock.current = true;
    setPending(true);
    setError(null);
    onBusy(true);
    try {
      await work();
      return true;
    } catch (cause) {
      if (
        cause instanceof TypeError ||
        (cause instanceof ApiClientError &&
          (cause.status === 409 || cause.status >= 500))
      )
        setUncertain(true);
      setError(
        cause instanceof Error
          ? cause.message
          : "Không lưu được quiz. Vui lòng thử lại.",
      );
      return false;
    } finally {
      lock.current = false;
      setPending(false);
      onBusy(false);
    }
  }
  async function attach(data: QuizData) {
    const saved = await onAttach({
      quizId: data.id,
      assessmentVersion: data.assessmentVersion,
      passingScorePercent: data.policy.passingScorePercent,
    });
    if (!saved)
      throw new Error(
        "Quiz đã được tạo nhưng chưa gắn vào chương. Không tạo quiz khác; hãy thử gắn lại sau khi tải lại dữ liệu.",
      );
    try {
      sessionStorage.removeItem(recoveryKey);
    } catch {
      /* The server reference is authoritative. */
    }
    onClean();
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await action(async () => {
      const data =
        created.current ??
        (
          await quizApi.create({
            courseId,
            chapterId: chapter.id,
            placement: "SECTION_END",
            lessonId: null,
            ...(revisionId ? { revisionId } : {}),
            title: String(form.get("title") ?? "").trim(),
            policy: {
              quizType: "GRADED",
              requiredForCompletion: true,
              durationSeconds: minutesToSeconds(Number(form.get("minutes"))),
              passingScorePercent: Number(form.get("passing")),
              maxAttempts: Number(form.get("attempts")),
              shuffleQuestions: form.get("shuffleQuestions") === "on",
              shuffleChoices: form.get("shuffleChoices") === "on",
              reviewPolicy:
                form.get("review") === "on" ? "AFTER_SUBMISSION" : "NEVER",
            },
          })
        ).data;
      created.current = data;
      setQuiz(data);
      try {
        sessionStorage.setItem(recoveryKey, data.id);
      } catch {
        /* Keep the in-memory reference too. */
      }
      await attach(data);
    });
  }
  async function prepareQuestion(question: QuestionAuthoringDTO | "new") {
    await action(async () => {
      const { data } = await quizSkillsApi.list(courseId);
      setSkills(data.skills.filter((skill) => skill.status === "ACTIVE"));
      setEditing(question);
    });
  }
  async function saveQuestion(body: CreateQuestionRequest) {
    if (!quiz) return false;
    return action(async () => {
      if (editing && editing !== "new") {
        await quizApi.updateQuestion(editing.id, {
          ...body,
          expectedVersion: editing.version,
        });
      } else await quizApi.createQuestion(quiz.id, body);
      onClean();
      // The mutation has committed. Block another write if reloading fails.
      try {
        const [list, current] = await Promise.all([
          loadQuizQuestions(quiz.id),
          quizApi.get(quiz.id),
        ]);
        setQuestions(list);
        setQuiz(current.data);
        setEditing(null);
      } catch {
        setUncertain(true);
        throw new Error(
          "Câu hỏi đã lưu nhưng chưa tải lại được. Tải lại giáo trình trước khi sửa tiếp.",
        );
      }
      toast.success("Đã lưu câu hỏi.");
    });
  }
  async function addSkill(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get("name") ?? "").trim();
    if (!name) return;
    await action(async () => {
      const { data } = await quizSkillsApi.create(courseId, {
        name,
        description: "",
      });
      setSkills((rows) => [...rows, data]);
      form.reset();
    });
  }
  async function publish() {
    if (!quiz || !attached || !questions.length || editing) return;
    if (
      !(await confirm({
        title: "Hoàn tất tạo Quiz?",
        message:
          "Sau khi hoàn tất, nội dung Quiz không thể chỉnh sửa trực tiếp.",
        confirmLabel: "Xác nhận hoàn tất",
      }))
    )
      return;
    await action(async () => {
      const current = await quizApi.get(quiz.id);
      const { data } = await quizApi.publish(quiz.id, {
        expectedVersion: current.data.version,
      });
      setQuiz(data);
      onClean();
      toast.success("Đã hoàn tất Quiz cuối chương.");
    });
  }
  return (
    <section
      className="chapter-quiz-editor"
      aria-busy={pending || loading}
      aria-labelledby={`${prefix}-heading`}
    >
      <header>
        <h2 id={`${prefix}-heading`}>Quiz tổng kết chương</h2>
        <p className="editor-parent-context">
          <strong>Chương:</strong> {chapter.title}
        </p>
      </header>
      {error && (
        <p role="alert" className="auth-error">
          {error}
          {uncertain &&
            " Tải lại trang để lấy trạng thái mới nhất trước khi lưu tiếp."}
        </p>
      )}
      {uncertain && (
        <button
          type="button"
          className="instructor-secondary-action"
          disabled={pending}
          onClick={() => window.location.reload()}
        >
          Tải lại trang
        </button>
      )}
      {loading ? (
        <LoadingSpinner label="Đang tải quiz…" />
      ) : !quiz ? (
        <form className="editor-form" onSubmit={create} onChange={onDirty}>
          <fieldset disabled={readOnly}>
            <legend>Tạo quiz chấm điểm cuối chương</legend>
            <label htmlFor={`${prefix}-title`}>Tên quiz</label>
            <input
              id={`${prefix}-title`}
              name="title"
              required
              maxLength={200}
              defaultValue={`Tổng kết: ${chapter.title}`}
            />
            <div className="chapter-quiz-policy">
              <label>
                Thời gian (phút)
                <input
                  name="minutes"
                  type="number"
                  min={1}
                  max={1440}
                  defaultValue={15}
                  required
                />
              </label>
              <label>
                Điểm đạt (%)
                <input
                  name="passing"
                  type="number"
                  min={1}
                  max={100}
                  defaultValue={80}
                  required
                />
              </label>
              <label>
                Số lần làm tối đa
                <input
                  name="attempts"
                  type="number"
                  min={1}
                  max={100}
                  defaultValue={3}
                  required
                />
              </label>
            </div>
            <label className="editor-checkbox">
              <input type="checkbox" name="shuffleQuestions" />
              Đảo thứ tự câu hỏi
            </label>
            <label className="editor-checkbox">
              <input type="checkbox" name="shuffleChoices" />
              Đảo thứ tự đáp án
            </label>
            <label className="editor-checkbox">
              <input type="checkbox" name="review" defaultChecked />
              Cho xem đáp án sau khi nộp
            </label>
            <p className="editor-create-hint">
              Quiz gắn trực tiếp vào chương và là điều kiện hoàn thành chương.
              Không cần tạo bài học trung gian.
            </p>
            <button className="course-action" type="submit">
              Tạo quiz và gắn vào chương
            </button>
          </fieldset>
        </form>
      ) : (
        <>
          <div className="chapter-quiz-summary">
            <h3>{quiz.title}</h3>
            <p>
              {quiz.status === "DRAFT"
                ? "Đã lưu"
                : quiz.status === "PUBLISHED"
                  ? "Đã hoàn tất — chỉ xem"
                  : "Đã lưu trữ"}{" "}
              · {questions.length} câu hỏi ·{" "}
              {formatQuizDuration(quiz.policy.durationSeconds)}
              {" · "}Điểm đạt {quiz.policy.passingScorePercent}%
            </p>
            {!attached && (
              <button
                className="course-action"
                disabled={readOnly}
                onClick={() => void action(() => attach(quiz))}
              >
                Gắn quiz đã tạo vào chương
              </button>
            )}
          </div>
          <ol className="chapter-quiz-question-list">
            {questions.map((question, index) => (
              <li key={question.id}>
                <h3>
                  Câu {index + 1}: {question.prompt}
                </h3>
                <p>
                  {question.points} điểm ·{" "}
                  {question.type === "SINGLE_CHOICE"
                    ? "Một đáp án đúng"
                    : "Nhiều đáp án đúng"}
                </p>
                <ul>
                  {question.choices.map((choice) => (
                    <li key={choice.id}>
                      {question.correctChoiceIds.includes(choice.id)
                        ? "✓ "
                        : ""}
                      {choice.text}
                    </li>
                  ))}
                </ul>
                {question.explanation && (
                  <p>Giải thích: {question.explanation}</p>
                )}
                {draft && (
                  <div className="instructor-course-buttons">
                    <button
                      className="instructor-secondary-action"
                      disabled={readOnly || editing !== null}
                      onClick={() => void prepareQuestion(question)}
                    >
                      Sửa câu hỏi {index + 1}
                    </button>
                    <button
                      className="instructor-delete-action"
                      disabled={readOnly || editing !== null}
                      onClick={async () => {
                        if (
                          !(await confirm({
                            title: "Xóa câu hỏi?",
                            message:
                              "Câu hỏi đã xóa không thể khôi phục từ giao diện.",
                            confirmLabel: "Xóa câu hỏi",
                            variant: "danger",
                          }))
                        )
                          return;
                        void action(async () => {
                          await quizApi.removeQuestion(question.id, {
                            expectedVersion: question.version,
                          });
                          setQuestions((rows) =>
                            rows.filter((row) => row.id !== question.id),
                          );
                        });
                      }}
                    >
                      Xóa câu hỏi {index + 1}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
          {draft && attached && !editing && (
            <div className="instructor-course-buttons">
              <button
                className="instructor-secondary-action"
                disabled={readOnly}
                onClick={() => void prepareQuestion("new")}
              >
                + Thêm câu hỏi
              </button>
              <button
                className="course-action"
                disabled={readOnly || !questions.length}
                onClick={() => void publish()}
              >
                Hoàn tất tạo Quiz
              </button>
            </div>
          )}
          {draft && editing && (
            <>
              <form className="chapter-quiz-skill-create" onSubmit={addSkill}>
                <label htmlFor={`${prefix}-skill`}>Thêm kỹ năng đánh giá</label>
                <input
                  id={`${prefix}-skill`}
                  name="name"
                  required
                  maxLength={200}
                  placeholder="Ví dụ: Phân tích bố cục"
                  disabled={readOnly}
                />
                <button type="submit" disabled={readOnly}>
                  Thêm kỹ năng
                </button>
              </form>
              <ChapterQuizQuestionForm
                key={editing === "new" ? "new" : editing.id}
                initial={editing === "new" ? undefined : editing}
                skills={skills}
                graded={quiz.policy.quizType === "GRADED"}
                disabled={readOnly}
                onDirty={onDirty}
                onSave={saveQuestion}
                onCancel={async () => {
                  if (
                    await confirm({
                      title: "Bỏ câu hỏi chưa lưu?",
                      message: "Đóng form sẽ bỏ nội dung câu hỏi chưa lưu.",
                      confirmLabel: "Bỏ thay đổi",
                    })
                  ) {
                    setEditing(null);
                    onClean();
                  }
                }}
              />
            </>
          )}
        </>
      )}
    </section>
  );
}
