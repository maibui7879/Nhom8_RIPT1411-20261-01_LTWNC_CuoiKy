import type {
  LearningItemData as LearningItem,
  SectionEndQuizRef,
} from "@/lib/contracts/course";
import type {
  LearningResumeData as LearningResume,
  LessonProgressData as LessonProgress,
} from "@/lib/contracts/learning";

export type {
  LearningItemData as LearningItem,
  ChapterOutline,
  LessonOutline,
  SectionEndQuizRef,
  CourseOutlineData as CourseOutline,
} from "@/lib/contracts/course";
export type {
  LearningStatus,
  ChapterAccessReason,
  ChapterAccessStatus,
  CourseProgressData as CourseProgress,
  CourseChapterAccessData as ChapterAccess,
  ItemProgressData as ItemProgress,
  LessonProgressData as LessonProgress,
  LearningResumeData as LearningResume,
  CompleteItemRequest,
  CompleteLessonRequest,
  SaveResumeRequest,
} from "@/lib/contracts/learning";

interface ChapterTree {
  id: string;
  title: string;
  locked: boolean;
  completed: boolean;
  endSectionQuiz?: SectionEndQuizRef | null;
  lessons: {
    id: string;
    title: string;
    items: {
      id: string;
      title: string;
      type: LearningItem["type"];
      required: boolean;
    }[];
  }[];
}
export interface CoursePlayerData {
  title: string;
  chapters: ChapterTree[];
  selected: {
    item: LearningItem;
    lessonTitle: string;
    chapterTitle: string;
  } | null;
  lessonProgress: LessonProgress | null;
  resume: LearningResume | null;
  locked: boolean;
}
