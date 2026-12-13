"use client";
import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Download,
  List,
  LockKeyhole,
  Save,
} from "lucide-react";
import { CourseContent } from "@/components/courses/course-content";
import { CoursePatchNotices } from "@/components/courses/course-patch-notices";
import { paths } from "@/route/paths";
import type { LearningPlayerData } from "./player.types";
import { LearningCurriculum } from "./learning-curriculum";
import { LearningResources } from "./learning-resources";
import { LearningVideo } from "./learning-video";
import { useLearningActions } from "./use-learning-actions";
import { chapterLockMessages, formatDuration } from "./player.utils";
import { learningStatusLabels } from "../shared/learning-display";
import "./player.css";

export function LearningPlayer({ data }: { data: LearningPlayerData }) {
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState<"overview" | "resources">("overview");
  const actions = useLearningActions(data);
  const item = data.selected?.item;
  const done = actions.itemProgress?.status === "COMPLETED";
  const lessonDone = actions.lessonProgress?.status === "COMPLETED";
  const accessible = data.chapters
    .filter((chapter) => chapter.access && chapter.access.status !== "LOCKED")
    .flatMap((chapter) => chapter.lessons.flatMap((lesson) => lesson.items));
  const index = accessible.findIndex((entry) => entry.id === item?.id);
  const files = item?.type === "VIDEO" ? (item.attachments?.length ?? 0) : 0;
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (actions.busy || !actions.prepareNavigation()) event.preventDefault();
  };
  return (
    <div className="learning-player-shell">
      <a className="learning-player-skip" href="#learning-content">
        Đến bài học
      </a>
      <LearningCurriculum
        data={data}
        open={menu}
        onClose={() => setMenu(false)}
        busy={actions.busy}
        lessonProgress={actions.lessonProgress}
        itemProgress={actions.itemProgress}
        prepareNavigation={actions.prepareNavigation}
      />
      {menu && (
        <button
          type="button"
          className="learning-player-backdrop"
          aria-label="Đóng giáo trình"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="learning-player-workspace">
        <header className="learning-player-topbar">
          <div>
            <Link href={paths.dashboard} onClick={navigate} prefetch={false}>
              <ArrowLeft size={16} aria-hidden="true" />
              Về Dashboard
            </Link>
            <span aria-hidden="true">/</span>
            <h1>{data.title}</h1>
          </div>
          <span className="learning-player-status">
            {learningStatusLabels[data.progress.status]}
          </span>
          <Link
            className="learning-player-top-account"
            href={paths.profile}
            aria-label={`Hồ sơ ${data.user.displayName || data.user.email}`}
            onClick={navigate}
            prefetch={false}
          >
            {(data.user.displayName || data.user.email)
              .charAt(0)
              .toLocaleUpperCase("vi")}
          </Link>
          <button
            type="button"
            className="learning-player-menu"
            aria-controls="learning-curriculum"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <List size={18} aria-hidden="true" />
            Giáo trình
          </button>
        </header>
        <main
          id="learning-content"
          className="learning-player-main"
          tabIndex={-1}
        >
          {!data.selected ? (
            <section className="learning-player-empty">
              <LockKeyhole size={30} aria-hidden="true" />
              <h2>
                {data.blockedChapter
                  ? "Chương này chưa được mở"
                  : "Chưa có nội dung để học"}
              </h2>
              <p>
                {data.blockedChapter?.access?.reason
                  ? chapterLockMessages[data.blockedChapter.access.reason]
                  : "Chọn một bài có thể truy cập trong giáo trình hoặc quay lại sau."}
              </p>
              <button type="button" onClick={() => setMenu(true)}>
                Xem giáo trình
              </button>
            </section>
          ) : (
            item && (
              <>
                <header className="learning-player-item-heading">
                  <p>
                    {data.selected.chapterTitle}{" "}
                    <span aria-hidden="true">/</span>{" "}
                    {data.selected.lessonTitle}
                  </p>
                  <h2>{item.title}</h2>
                  <div>
                    <span>
                      {item.required ? "Nội dung bắt buộc" : "Nội dung bổ sung"}
                    </span>
                    {item.type === "VIDEO" && (
                      <span>{formatDuration(item.durationSeconds)}</span>
                    )}
                    {done && (
                      <span className="learning-player-completed">
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Đã hoàn thành
                      </span>
                    )}
                  </div>
                </header>
                {item.type === "VIDEO" && (
                  <LearningVideo
                    item={item}
                    resume={data.resume}
                    contentVersion={data.progress.contentVersion}
                    videoRef={actions.video}
                    onSave={actions.savePosition}
                  />
                )}
                {item.type === "QUIZ" && (
                  <section className="learning-player-quiz">
                    <ClipboardCheck size={32} aria-hidden="true" />
                    <h3>Bài kiểm tra</h3>
                    <p>
                      Tiến độ nội dung này được cập nhật từ kết quả chấm bài.
                      Không thể đánh dấu hoàn thành bằng tay.
                    </p>
                    <p>Giao diện làm bài kiểm tra chưa sẵn sàng.</p>
                    <button
                      type="button"
                      onClick={actions.refresh}
                      disabled={actions.busy}
                    >
                      Cập nhật kết quả
                    </button>
                  </section>
                )}
                {actions.itemProgress?.status === "OUTDATED" && (
                  <p className="learning-player-warning">
                    Nội dung này đã thay đổi và cần học lại.
                    {actions.itemProgress.invalidationReason &&
                      ` ${actions.itemProgress.invalidationReason}`}
                  </p>
                )}
                <section className="learning-player-detail">
                  <div
                    className="learning-player-tabs"
                    role="tablist"
                    aria-label="Thông tin bài học"
                    onKeyDown={(event) => {
                      if (
                        !["ArrowLeft", "ArrowRight", "Home", "End"].includes(
                          event.key,
                        )
                      )
                        return;
                      event.preventDefault();
                      const next =
                        event.key === "Home"
                          ? "overview"
                          : event.key === "End"
                            ? "resources"
                            : tab === "overview"
                              ? "resources"
                              : "overview";
                      setTab(next);
                      document
                        .getElementById(
                          next === "overview"
                            ? "learning-overview-tab"
                            : "learning-resources-tab",
                        )
                        ?.focus();
                    }}
                  >
                    <button
                      id="learning-overview-tab"
                      type="button"
                      role="tab"
                      aria-selected={tab === "overview"}
                      tabIndex={tab === "overview" ? 0 : -1}
                      aria-controls="learning-overview-panel"
                      onClick={() => setTab("overview")}
                    >
                      <BookOpen size={16} aria-hidden="true" />
                      Nội dung bài học
                    </button>
                    <button
                      id="learning-resources-tab"
                      type="button"
                      role="tab"
                      aria-selected={tab === "resources"}
                      tabIndex={tab === "resources" ? 0 : -1}
                      aria-controls="learning-resources-panel"
                      onClick={() => setTab("resources")}
                    >
                      <Download size={16} aria-hidden="true" />
                      Tài liệu tải về ({files})
                    </button>
                  </div>
                  <div
                    id="learning-overview-panel"
                    role="tabpanel"
                    aria-labelledby="learning-overview-tab"
                    hidden={tab !== "overview"}
                  >
                    {item.type === "READING" ? (
                      <CourseContent
                        body={item.body}
                        format={
                          item.bodyFormat === "HTML" ? "HTML" : "PLAIN_TEXT"
                        }
                      />
                    ) : (
                      <div className="learning-player-overview">
                        <h3>{data.selected.lessonTitle}</h3>
                        <p>
                          {item.type === "VIDEO"
                            ? "Xem video và xác nhận hoàn thành nội dung khi đã học xong."
                            : "Hoàn thành bài kiểm tra theo các điều kiện của khóa học."}
                        </p>
                      </div>
                    )}
                  </div>
                  <div
                    id="learning-resources-panel"
                    role="tabpanel"
                    aria-labelledby="learning-resources-tab"
                    hidden={tab !== "resources"}
                  >
                    <LearningResources item={item} />
                  </div>
                </section>
                <section
                  className="learning-player-actions"
                  aria-label="Lưu tiến độ bài học"
                >
                  <button
                    type="button"
                    onClick={() => void actions.savePosition()}
                    disabled={actions.busy || actions.resumeConflict}
                  >
                    <Save size={16} aria-hidden="true" />
                    {actions.operation === "resume"
                      ? "Đang lưu…"
                      : "Lưu vị trí học"}
                  </button>
                  {item.type !== "QUIZ" && (
                    <button
                      type="button"
                      className="learning-player-primary"
                      disabled={actions.busy || done}
                      onClick={() => void actions.complete("item")}
                    >
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {done
                        ? "Đã hoàn thành nội dung"
                        : actions.operation === "item"
                          ? "Đang lưu…"
                          : "Hoàn thành nội dung"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={actions.busy || lessonDone}
                    onClick={() => void actions.complete("lesson")}
                  >
                    {lessonDone
                      ? "Đã hoàn thành bài học"
                      : actions.operation === "lesson"
                        ? "Đang lưu…"
                        : "Hoàn thành bài học"}
                  </button>
                </section>
                {actions.message && (
                  <p role="status" className="learning-player-success">
                    {actions.message}
                  </p>
                )}
                {actions.error && (
                  <div role="alert" className="learning-player-error">
                    <p>{actions.error}</p>
                    <button
                      type="button"
                      disabled={actions.busy}
                      onClick={actions.refresh}
                    >
                      Tải lại dữ liệu
                    </button>
                  </div>
                )}
                <p className="learning-player-policy-note">
                  Hoàn thành bài học và đạt quiz bắt buộc là các điều kiện
                  riêng. Chương tiếp theo chỉ mở khi đủ điều kiện của khóa học.
                </p>
                <nav
                  className="learning-player-pagination"
                  aria-label="Chuyển nội dung"
                >
                  {index > 0 ? (
                    <Link
                      href={paths.learn(
                        data.courseId,
                        accessible[index - 1].id,
                      )}
                      onClick={navigate}
                      aria-disabled={actions.busy || undefined}
                      prefetch={false}
                    >
                      <ChevronLeft size={16} aria-hidden="true" />
                      Nội dung trước
                    </Link>
                  ) : (
                    <span />
                  )}
                  {index >= 0 && index < accessible.length - 1 ? (
                    <Link
                      href={paths.learn(
                        data.courseId,
                        accessible[index + 1].id,
                      )}
                      onClick={navigate}
                      aria-disabled={actions.busy || undefined}
                      prefetch={false}
                    >
                      Nội dung tiếp
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  ) : (
                    <span />
                  )}
                </nav>
              </>
            )
          )}
          <div className="learning-player-updates">
            <CoursePatchNotices key={data.courseId} courseId={data.courseId} />
          </div>
        </main>
      </div>
    </div>
  );
}
