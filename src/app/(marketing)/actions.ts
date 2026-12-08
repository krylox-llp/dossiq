"use server";

import { z } from "zod";
import { COMPANY_TYPES } from "@/domain/access/access";
import { container } from "@/infrastructure/container";

const requestSchema = z.object({
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.string().trim().email("Enter a valid work email").max(200),
  company: z.string().trim().min(1, "Enter your company").max(200),
  phone: z.string().trim().max(40).optional(),
  companyType: z.enum(COMPANY_TYPES, { errorMap: () => ({ message: "Choose what your company is" }) }),
  message: z.string().trim().max(2000).optional(),
  /** Honeypot: hidden from people, filled in by bots. */
  website: z.string().max(0).optional(),
});

export type RequestAccessState =
  | { readonly status: "idle" }
  | { readonly status: "sent"; readonly alreadyMember: boolean }
  | { readonly status: "error"; readonly errors: Readonly<Record<string, string>>; readonly message?: string };

export async function requestAccess(_previous: RequestAccessState, form: FormData): Promise<RequestAccessState> {
  const raw = Object.fromEntries([...form.entries()].map(([key, value]) => [key, typeof value === "string" ? value : ""]));
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) {
    // A filled honeypot looks like success to the bot, and nothing is stored or sent.
    if (parsed.error.issues.some((issue) => issue.path[0] === "website")) return { status: "sent", alreadyMember: false };
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", errors };
  }
  const { name, email, company, companyType, phone, message } = parsed.data;
  try {
    const outcome = await container().access.requestAccess({ name, email, company, companyType, phone: phone || null, message: message || null });
    return { status: "sent", alreadyMember: outcome === "already-member" };
  } catch (error) {
    console.error("requestAccess failed", error);
    return { status: "error", errors: {}, message: "Your request couldn’t be sent. Please try again, or write to hello@krylox.ai." };
  }
}
