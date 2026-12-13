import { z } from "zod";

export const sessionSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string().email(),
    role: z.enum(["STUDENT", "INSTRUCTOR", "ADMIN"]),
    status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
    avatarUrl: z.string().nullish(),
    displayName: z.string().optional(),
  }),
});
