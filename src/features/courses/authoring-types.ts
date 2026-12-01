import type { Course } from "@/lib/types";
import type { CourseOutline } from "./learning-types";

import type { CourseRevisionData as CourseRevision } from "@/lib/contracts/course";
export type { CourseRevisionData as CourseRevision } from "@/lib/contracts/course";

export interface AuthoringData {
  course: Course;
  outline: CourseOutline;
  revision: CourseRevision | null;
}
