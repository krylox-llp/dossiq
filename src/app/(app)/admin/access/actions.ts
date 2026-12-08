"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { NotAnAdminError } from "@/application/access";
import { NotFoundError } from "@/application/dossiers";
import { LOGIN_PATH } from "@/app/routes";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { container } from "@/infrastructure/container";

export type AdminResult = { readonly ok: true } | { readonly ok: false; readonly error: string };

async function adminEmail(): Promise<string> {
  const user = await currentUser();
  if (!user?.email) throw new NotAnAdminError();
  return user.email;
}

function failure(error: unknown, fallback: string): AdminResult {
  if (error instanceof NotAnAdminError) return { ok: false, error: "Only admins can review access requests." };
  if (error instanceof NotFoundError) return { ok: false, error: "That request no longer exists." };
  console.error(fallback, error);
  return { ok: false, error: fallback };
}

export async function approveAccessRequest(requestId: string): Promise<AdminResult> {
  try {
    const origin = (await headers()).get("origin") ?? "";
    const loginUrl = new URL(LOGIN_PATH, origin || "http://localhost:3000").toString();
    await container().access.approve(await adminEmail(), String(requestId), loginUrl);
    revalidatePath("/admin/access");
    return { ok: true };
  } catch (error) {
    return failure(error, "The request couldn’t be approved. Please try again.");
  }
}

export async function rejectAccessRequest(requestId: string): Promise<AdminResult> {
  try {
    await container().access.reject(await adminEmail(), String(requestId));
    revalidatePath("/admin/access");
    return { ok: true };
  } catch (error) {
    return failure(error, "The request couldn’t be rejected. Please try again.");
  }
}
