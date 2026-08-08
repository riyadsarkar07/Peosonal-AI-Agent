import { z } from "zod";

export const chatModeSchema = z.enum([
  "chat",
  "recovery_guide",
  "appeal",
  "additional_info",
  "email_reply",
  "customer_message",
  "follow_up",
]);

export const languageSchema = z.enum(["en", "bn"]);

export const messageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string(),
});

export const attachmentSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  type: z.string(),
  size: z.number().max(20 * 1024 * 1024),
  url: z.string().url().optional(),
  extractedText: z.string().optional(),
  extractedData: z.record(z.string(), z.unknown()).optional(),
});

export const chatRequestSchema = z.object({
  chatId: z.string().uuid().nullable().optional(),
  messages: z.array(messageSchema).min(1).max(100),
  attachments: z.array(attachmentSchema).max(10).optional(),
  language: languageSchema.optional(),
  stream: z.boolean().optional(),
});

export const uploadSchema = z.object({
  chatId: z.string().uuid().nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = loginSchema
  .extend({
    fullName: z.string().min(1, "Full name is required").max(120),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  preferredLanguage: languageSchema.optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
