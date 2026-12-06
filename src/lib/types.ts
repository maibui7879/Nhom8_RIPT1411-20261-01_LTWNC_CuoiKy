export type UserRole = "STUDENT" | "INSTRUCTOR" | "ADMIN";

export interface ApiResponse<T> {
  data: T;
  meta: {
    requestId: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  displayName?: string;
  role: UserRole;
  status?: "ACTIVE" | "INACTIVE";
  avatarUrl?: string | null;
}

export interface PageData<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}

export type ApiError = {
  error?: {
    code?: string;
    message?: string | string[];
    details?: unknown;
  };
  meta?: {
    requestId?: string;
  };
  requestId?: string;
  timestamp?: string;
};

export type {
  CourseLevel,
  CourseModerationStatus,
  CourseData as Course,
  CourseQuery,
  CreateCourseRequest as CreateCourseInput,
} from "./contracts/course";

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  refreshExpiresAt: string;
  user: AuthUser;
}

/** Browser state contains identity only. Tokens stay in HttpOnly cookies. */
export interface ClientSession {
  user: AuthUser;
}

export interface PageQuery {
  page?: number;
  limit?: number;
}

export interface AuthenticatedRequest {
  accessToken: string;
}
