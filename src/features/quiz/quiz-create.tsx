"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { paths } from "@/route/paths";
import { ArrowLeft, Info, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoadingSpinner } from "@/components/shared/loading-spinner";
import { useAlertModal } from "@/components/modals/alert-modal";
import { toast } from "@/components/shared/toast";
import { ApiClientError } from "@/lib/api-client";
import {
  createCourseRevision,
  loadAuthoring,
} from "@/features/courses/authoring-api";
import type { AuthoringData } from "@/features/courses/authoring-types";
import { courseService } from "@/services/course.service";
import { QuizCourseSelect, type QuizCourseOption } from "./quiz-course-select";
import { QuizStepper } from "./quiz-stepper";
import { QuizConfigurationStep } from "./quiz-configuration-step";
import {
  quizConfigurationDefaults,
  quizConfigurationSchema,
  type QuizConfigurationValues,
  type SelectedQuizLocation,
} from "./quiz-configuration";
import { useQuizDraft } from "./use-quiz-draft";
import "./quiz-management.css";

type Placement = "SECTION_END" | "LESSON";
function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

const courseStatusLabels = {
  DRAFT: "Bản nháp",
  REJECTED: "Cần chỉnh sửa",
  IN_REVIEW: "Chờ duyệt",
  PUBLISHED: "Đã xuất bản",
};

function canEditLocation(authoring: AuthoringData | null) {
  if (!authoring) return false;
  const status = authoring.revision?.status ?? authoring.course.status;
  return status === "DRAFT" || status === "REJECTED";
}

function canCreateRevision(authoring: AuthoringData | null) {
  return authoring?.course.status === "PUBLISHED" && !authoring.revision;
}

function validateAuthoring(
  data: AuthoringData,
  courseId: string,
  viewerId: string,
  revisionId?: string,
) {
  if (
    data.course.id !== courseId ||
    data.course.instructorId !== viewerId ||
    data.outline.courseId !== courseId ||
    (data.revision &&
      (data.revision.courseId !== courseId ||
        data.outline.revisionId !== data.revision.id)) ||
    (revisionId && data.revision?.id !== revisionId)
  )
    throw new Error("Giáo trình không thuộc khóa học hoặc bản sửa đã chọn.");
  return data;
}

type LocationStepProps = {
  courses: QuizCourseOption[];
  selectedCourse: QuizCourseOption | null;
  courseSearch: string;
  coursePage: number;
  courseTotal: number;
  coursesLoading: boolean;
  coursesError: string | null;
  authoring: AuthoringData | null;
  outlineLoading: boolean;
  outlineError: string | null;
  chapterId: string;
  placement: Placement;
  lessonId: string;
  formError: string | null;
  revisionPending: boolean;
  locationLocked: boolean;
  onCreateRevision: () => void;
  onSearchCourse: (value: string) => void;
  onCoursePage: (page: number) => void;
  onSelectCourse: (id: string) => void;
  onSelectChapter: (id: string) => void;
  onSelectPlacement: (value: Placement) => void;
  onSelectLesson: (id: string) => void;
  onRetryCourses: () => void;
  onRetryOutline: () => void;
  onCancel: () => void;
  onContinue: (event: FormEvent<HTMLFormElement>) => void;
};

function QuizLocationStep({
  courses,
  selectedCourse,
  courseSearch,
  coursePage,
  courseTotal,
  coursesLoading,
  coursesError,
  authoring,
  outlineLoading,
  outlineError,
  chapterId,
  placement,
  lessonId,
  formError,
  revisionPending,
  locationLocked,
  onCreateRevision,
  onSearchCourse,
  onCoursePage,
  onSelectCourse,
  onSelectChapter,
  onSelectPlacement,
  onSelectLesson,
  onRetryCourses,
  onRetryOutline,
  onCancel,
  onContinue,
}: LocationStepProps) {
  const chapter = authoring?.outline.chapters.find(
    (item) => item.id === chapterId,
  );
  const editable = canEditLocation(authoring);
  const lesson = chapter?.lessons.find((item) => item.id === lessonId);
  const waitingForReview =
    (authoring?.revision?.status ?? authoring?.course.status) === "IN_REVIEW";

  return (
    <section className="quiz-create-panel" aria-labelledby="quiz-create-title">
      <h2 id="quiz-create-title">Tạo quiz</h2>
      <QuizStepper step={1} />
      <form className="quiz-location-form" onSubmit={onContinue}>
        <h3>Bước 1: Chọn vị trí Quiz</h3>
        <QuizCourseSelect
          courses={courses}
          selectedCourse={selectedCourse}
          search={courseSearch}
          page={coursePage}
          total={courseTotal}
          loading={coursesLoading}
          error={coursesError}
          disabled={revisionPending || locationLocked}
          onSearch={onSearchCourse}
          onPage={onCoursePage}
          onSelect={onSelectCourse}
          onRetry={onRetryCourses}
        />
        {selectedCourse && outlineLoading && (
          <LoadingSpinner label="Đang tải chương và bài học…" />
        )}
        {outlineError && (
          <p role="alert">
            {outlineError}{" "}
            <button type="button" onClick={onRetryOutline}>
              Thử lại
            </button>
          </p>
        )}
        {authoring && (
          <p className="quiz-course-status">
            <span>Trạng thái khóa học</span>
            <span>{courseStatusLabels[authoring.course.status]}</span>
          </p>
        )}
        {canCreateRevision(authoring) && (
          <div className="quiz-revision-notice" role="status">
            <p className="quiz-revision-notice-title">
              <Info size={16} aria-hidden="true" /> Cần tạo bản sửa giáo trình
            </p>
            <p>
              Khóa học đang được công khai. Bạn cần tạo bản sửa để bổ sung Quiz
              mà không ảnh hưởng đến giáo trình hiện tại của học viên.
            </p>
            <button
              type="button"
              className="course-action"
              disabled={revisionPending || outlineLoading || locationLocked}
              onClick={onCreateRevision}
            >
              <Plus size={16} aria-hidden="true" />{" "}
              {revisionPending ? "Đang xử lý…" : "Tạo bản sửa giáo trình"}
            </button>
          </div>
        )}
        {authoring && waitingForReview && (
          <div className="quiz-revision-notice" role="status">
            <p>
              {authoring.revision
                ? "Bản sửa giáo trình đang chờ duyệt. Bạn chưa thể thêm Quiz khi bản sửa đang ở trạng thái này."
                : "Khóa học đang chờ duyệt. Bạn chưa thể thêm Quiz trong thời gian này."}
            </p>
            <button
              type="button"
              className="instructor-secondary-action"
              onClick={onRetryOutline}
              disabled={revisionPending || locationLocked}
            >
              Tải lại trạng thái
            </button>
          </div>
        )}
        {authoring &&
          !editable &&
          !waitingForReview &&
          !canCreateRevision(authoring) && (
            <div className="quiz-revision-notice" role="status">
              <p>
                Bản giáo trình này không còn cho phép chỉnh sửa. Tải lại trạng
                thái để tiếp tục.
              </p>
              <button
                type="button"
                className="instructor-secondary-action"
                onClick={onRetryOutline}
                disabled={revisionPending || locationLocked}
              >
                Tải lại trạng thái
              </button>
            </div>
          )}
        {authoring?.revision && editable && (
          <p className="quiz-revision-context" role="status">
            {authoring.revision.status === "REJECTED"
              ? "Đang sử dụng bản sửa giáo trình được trả về để chỉnh sửa."
              : "Đang sử dụng bản nháp giáo trình."}
          </p>
        )}
        {authoring && editable && (
          <>
            <label className="quiz-field">
              Chương
              <select
                required
                disabled={locationLocked}
                value={chapterId}
                onChange={(event) => onSelectChapter(event.target.value)}
              >
                <option value="">Chọn chương</option>
                {authoring.outline.chapters.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
            {authoring.outline.chapters.length === 0 && (
              <p role="status">
                Khóa học chưa có chương. Tạo chương trong giáo trình trước khi
                tiếp tục.
              </p>
            )}
            <fieldset className="quiz-placement">
              <legend>Vị trí bài kiểm tra</legend>
              <label>
                <input
                  type="radio"
                  disabled={locationLocked}
                  name="quiz-placement"
                  value="SECTION_END"
                  checked={placement === "SECTION_END"}
                  onChange={() => onSelectPlacement("SECTION_END")}
                />
                Cuối chương
              </label>
              <label>
                <input
                  type="radio"
                  disabled={locationLocked}
                  name="quiz-placement"
                  value="LESSON"
                  checked={placement === "LESSON"}
                  onChange={() => onSelectPlacement("LESSON")}
                />
                Gắn với bài học cụ thể
              </label>
            </fieldset>
            {placement === "LESSON" && (
              <label className="quiz-field">
                Bài học
                <select
                  required
                  disabled={locationLocked}
                  value={lessonId}
                  onChange={(event) => onSelectLesson(event.target.value)}
                >
                  <option value="">Chọn bài học</option>
                  {chapter?.lessons.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {placement === "LESSON" && chapter?.lessons.length === 0 && (
              <p role="status">Chương này chưa có bài học.</p>
            )}
          </>
        )}
        {formError && (
          <p role="alert" className="quiz-form-error">
            {formError}
          </p>
        )}
        <div className="quiz-form-actions">
          <button
            type="button"
            className="instructor-secondary-action"
            onClick={onCancel}
            disabled={revisionPending}
          >
            Hủy
          </button>
          <button
            type="submit"
            className="course-action"
            disabled={
              !editable ||
              revisionPending ||
              outlineLoading ||
              !!outlineError ||
              !chapter ||
              (placement === "LESSON" && !lesson)
            }
          >
            Tiếp tục
          </button>
        </div>
      </form>
    </section>
  );
}

export function QuizCreate({
  viewerId,
  initialCourses,
}: {
  viewerId: string;
  initialCourses?: { items: QuizCourseOption[]; total: number };
}) {
  const router = useRouter();
  const { confirm } = useAlertModal();
  const [step, setStep] = useState<1 | 2>(1);
  const configurationForm = useForm<QuizConfigurationValues>({
    resolver: zodResolver(quizConfigurationSchema),
    defaultValues: quizConfigurationDefaults,
    shouldUnregister: false,
  });
  const draft = useQuizDraft();
  const locationLocked = !!draft.createdQuiz || draft.creationUncertain;
  const revisionBusy = useRef(false);
  const preferredRevisionId = useRef<string | undefined>(undefined);
  const [revisionPending, setRevisionPending] = useState(false);
  const [courses, setCourses] = useState<QuizCourseOption[]>(
    initialCourses?.items ?? [],
  );
  const [courseSearch, setCourseSearch] = useState("");
  const [coursePage, setCoursePage] = useState(1);
  const [courseTotal, setCourseTotal] = useState(initialCourses?.total ?? 0);
  const [coursesLoading, setCoursesLoading] = useState(!initialCourses);
  const [coursesError, setCoursesError] = useState<string | null>(null);
  const [refreshCourses, setRefreshCourses] = useState(0);
  const [selectedCourse, setSelectedCourse] = useState<QuizCourseOption | null>(
    null,
  );
  const [authoring, setAuthoring] = useState<AuthoringData | null>(null);
  const [outlineLoading, setOutlineLoading] = useState(false);
  const [outlineError, setOutlineError] = useState<string | null>(null);
  const [refreshOutline, setRefreshOutline] = useState(0);
  const [chapterId, setChapterId] = useState("");
  const [placement, setPlacement] = useState<Placement>("SECTION_END");
  const [lessonId, setLessonId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [chosenLocation, setChosenLocation] =
    useState<SelectedQuizLocation | null>(null);

  useEffect(() => {
    if (!coursesLoading) return;
    let cancelled = false;
    const timer = window.setTimeout(
      async () => {
        setCoursesError(null);
        try {
          const page = await courseService.listInstructorCourses({
            search: courseSearch.trim() || undefined,
            page: coursePage,
            limit: 20,
            sort: "title",
            direction: "asc",
          });
          if (!cancelled) {
            setCourses(
              page.items.filter((course) => course.instructorId === viewerId),
            );
            setCourseTotal(page.total);
          }
        } catch (error) {
          if (!cancelled)
            setCoursesError(errorMessage(error, "Không tải được khóa học."));
        } finally {
          if (!cancelled) setCoursesLoading(false);
        }
      },
      courseSearch ? 250 : 0,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [coursesLoading, courseSearch, coursePage, refreshCourses, viewerId]);

  useEffect(() => {
    if (!selectedCourse) return;
    const courseId = selectedCourse.id;
    let cancelled = false;
    async function load() {
      try {
        const revisionId = preferredRevisionId.current;
        const data = validateAuthoring(
          await loadAuthoring(courseId, revisionId),
          courseId,
          viewerId,
          revisionId,
        );
        if (!cancelled) {
          setAuthoring(data);
          preferredRevisionId.current = undefined;
        }
      } catch (error) {
        if (!cancelled)
          setOutlineError(
            errorMessage(error, "Không tải được giáo trình khóa học."),
          );
      } finally {
        if (!cancelled) setOutlineLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedCourse, refreshOutline, viewerId]);

  function chooseCourse(id: string) {
    if (revisionBusy.current) return;
    preferredRevisionId.current = undefined;
    const course =
      courses.find((item) => item.id === id) ??
      (selectedCourse?.id === id ? selectedCourse : null);
    setSelectedCourse(course);
    setAuthoring(null);
    setOutlineError(null);
    setOutlineLoading(!!course);
    setChapterId("");
    setLessonId("");
    setFormError(null);
    setChosenLocation(null);
  }

  function retryOutline() {
    if (revisionBusy.current) return;
    setAuthoring(null);
    setOutlineError(null);
    setOutlineLoading(true);
    setChapterId("");
    setLessonId("");
    setChosenLocation(null);
    setFormError(null);
    setRefreshOutline((value) => value + 1);
  }

  async function createRevision() {
    if (
      !authoring ||
      !canCreateRevision(authoring) ||
      revisionBusy.current ||
      outlineLoading
    )
      return;
    const course = authoring.course;
    revisionBusy.current = true;
    setRevisionPending(true);
    let committed = false;
    try {
      const accepted = await confirm({
        title: "Tạo bản sửa giáo trình?",
        message: `Tạo bản nháp từ giáo trình đã xuất bản của khóa “${course.title}” để thêm Quiz. Khóa học vẫn được công khai và học viên đã đăng ký tiếp tục sử dụng phiên bản hiện tại.`,
        confirmLabel: "Tạo bản sửa giáo trình",
        cancelLabel: "Hủy",
        variant: "warning",
      });
      if (!accepted) return;
      setFormError(null);
      setOutlineError(null);
      const { data: created } = await createCourseRevision(course.id, {
        baseContentVersion: course.contentVersion,
        updateType: "NORMAL",
        migrationPolicy: "KEEP_ENROLLED_VERSION",
      });
      committed = true;
      if (created.courseId !== course.id || !created.id)
        throw new Error("Bản sửa không thuộc khóa học đã chọn.");
      preferredRevisionId.current = created.id;
      setAuthoring(null);
      setOutlineLoading(true);
      setChapterId("");
      setLessonId("");
      setChosenLocation(null);
      const data = validateAuthoring(
        await loadAuthoring(course.id, created.id),
        course.id,
        viewerId,
        created.id,
      );
      setAuthoring(data);
      preferredRevisionId.current = undefined;
      if (canEditLocation(data))
        toast.success(
          "Đã tạo bản sửa giáo trình. Bạn có thể tiếp tục chọn chương.",
        );
      else toast.info("Đã tải trạng thái mới nhất của bản sửa giáo trình.");
    } catch (cause) {
      const message = committed
        ? "Đã tạo bản sửa nhưng chưa tải được giáo trình. Nhấn Thử lại để tải bản sửa vừa tạo."
        : cause instanceof ApiClientError &&
            cause.code === "REVISION_ALREADY_EXISTS"
          ? "Khóa học đã có bản sửa. Nhấn Thử lại để tải trạng thái mới nhất."
          : cause instanceof ApiClientError && cause.code === "VERSION_CONFLICT"
            ? "Giáo trình đã thay đổi. Nhấn Thử lại để tải phiên bản mới nhất trước khi tạo bản sửa."
            : `${errorMessage(cause, "Không tạo được bản sửa giáo trình.")} Nhấn Thử lại để kiểm tra trạng thái giáo trình trước khi tiếp tục.`;
      // A failed response may still have committed on the server. Reload before allowing another POST.
      setAuthoring(null);
      setOutlineError(message);
      setChapterId("");
      setLessonId("");
      setChosenLocation(null);
      toast.error(message);
    } finally {
      revisionBusy.current = false;
      setRevisionPending(false);
      setOutlineLoading(false);
    }
  }

  function continueFromLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chapter = authoring?.outline.chapters.find(
      (item) => item.id === chapterId,
    );
    const lesson = chapter?.lessons.find((item) => item.id === lessonId);
    if (
      !selectedCourse ||
      !canEditLocation(authoring) ||
      revisionPending ||
      outlineLoading ||
      !!outlineError ||
      authoring?.course.id !== selectedCourse.id ||
      !chapter ||
      (placement === "LESSON" && !lesson)
    ) {
      setFormError("Chọn khóa học, chương và bài học hợp lệ để tiếp tục.");
      return;
    }
    setChosenLocation({
      courseId: selectedCourse.id,
      courseTitle: selectedCourse.title,
      chapterId: chapter.id,
      chapterTitle: chapter.title,
      placement,
      lessonId: placement === "LESSON" ? lesson!.id : null,
      lessonTitle: placement === "LESSON" ? lesson!.title : null,
      revisionId: authoring.revision?.id ?? null,
    });
    setFormError(null);
    setStep(2);
  }

  return (
    <main className="quiz-management quiz-create-page">
      <Link className="quiz-back-link" href={paths.instructorQuizzes}>
        <ArrowLeft size={18} aria-hidden="true" /> Quay lại quản lý quiz
      </Link>
      {step === 1 && (
        <QuizLocationStep
          courses={courses}
          selectedCourse={selectedCourse}
          courseSearch={courseSearch}
          coursePage={coursePage}
          courseTotal={courseTotal}
          coursesLoading={coursesLoading}
          coursesError={coursesError}
          authoring={authoring}
          outlineLoading={outlineLoading}
          outlineError={outlineError}
          chapterId={chapterId}
          placement={placement}
          lessonId={lessonId}
          formError={formError}
          revisionPending={revisionPending}
          locationLocked={locationLocked}
          onCreateRevision={() => void createRevision()}
          onSearchCourse={(value) => {
            if (value === courseSearch && coursePage === 1) return;
            setCoursesLoading(true);
            setCoursesError(null);
            setCourseSearch(value);
            setCoursePage(1);
          }}
          onCoursePage={(page) => {
            setCoursesLoading(true);
            setCoursesError(null);
            setCoursePage(page);
          }}
          onSelectCourse={chooseCourse}
          onSelectChapter={(id) => {
            setChapterId(id);
            setLessonId("");
            setFormError(null);
            setChosenLocation(null);
          }}
          onSelectPlacement={(value) => {
            setPlacement(value);
            setLessonId("");
            setFormError(null);
            setChosenLocation(null);
          }}
          onSelectLesson={(id) => {
            setLessonId(id);
            setFormError(null);
            setChosenLocation(null);
          }}
          onRetryCourses={() => {
            setCoursesLoading(true);
            setCoursesError(null);
            setRefreshCourses((value) => value + 1);
          }}
          onRetryOutline={retryOutline}
          onCancel={() => router.push(paths.instructorQuizzes)}
          onContinue={continueFromLocation}
        />
      )}
      {step === 2 && chosenLocation && (
        <QuizConfigurationStep
          location={chosenLocation}
          form={configurationForm}
          pending={draft.pending}
          createdQuizId={draft.createdQuiz?.id ?? null}
          creationUncertain={draft.creationUncertain}
          error={draft.error}
          onBack={() => setStep(1)}
          onCreate={(values) => draft.createDraft(chosenLocation, values)}
        />
      )}
    </main>
  );
}
