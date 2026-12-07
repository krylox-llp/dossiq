"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ACCESS_COOKIE,
  SESSION_COOKIE_OPTIONS,
  isCorrectPasscode,
  issueAccessToken,
} from "@/infrastructure/session/demoSession";
import { safeRedirectPath } from "@/infrastructure/session/safeRedirectPath";

export interface PasscodeFormState {
  readonly error: string | null;
}

export async function submitPasscode(_previous: PasscodeFormState, form: FormData): Promise<PasscodeFormState> {
  const attempt = String(form.get("passcode") ?? "");
  if (!(await isCorrectPasscode(attempt))) return { error: "That passcode is not right." };

  (await cookies()).set(ACCESS_COOKIE, await issueAccessToken(), SESSION_COOKIE_OPTIONS);
  redirect(safeRedirectPath(String(form.get("next") ?? "/")));
}
