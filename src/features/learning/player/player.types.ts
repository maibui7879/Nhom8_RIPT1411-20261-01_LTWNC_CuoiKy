import type { AuthUser } from "@/lib/types";
import type { LearningItemData } from "@/lib/contracts/course";
import type {
  ChapterAccessData,
  CourseProgressData,
  LearningResumeData,
  LessonProgressData,
} from "@/lib/contracts/learning";

export interface CurriculumChapter {
  id: string;
  title: string;
  access: ChapterAccessData | null;
  lessons: {
    id: string;
    title: string;
    items: Pick<LearningItemData, "id" | "title" | "type" | "required">[];
  }[];
}

export interface SelectedLearningItem {
  item: LearningItemData;
  chapterId: string;
  chapterTitle: string;
  lessonTitle: string;
}

export interface LearningPlayerData {
  courseId: string;
  title: string;
  user: Pick<AuthUser, "displayName" | "email">;
  progress: CourseProgressData;
  chapters: CurriculumChapter[];
  selected: SelectedLearningItem | null;
  lessonProgress: LessonProgressData | null;
  resume: LearningResumeData | null;
  blockedChapter: CurriculumChapter | null;
  versionMismatch: boolean;
}
