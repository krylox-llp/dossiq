import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { container } from "../container";
import { currentUser } from "./serverAuth";

/** Sign-in is invite-only: a signed-in Google account must also be on the members list. */

export const NOT_INVITED_PATH = "/login?error=not_invited";

/** Whether the signed-in user is an invited member (false when signed out). Once per request. */
export const isCurrentUserMember = cache(async (): Promise<boolean> => {
  const user = await currentUser();
  return Boolean(user && (await container().access.isMember(user.email)));
});

export const isCurrentUserAdmin = cache(async (): Promise<boolean> => {
  const user = await currentUser();
  return Boolean(user && (await container().access.isAdmin(user.email)));
});

/** For pages: sends signed-in people who aren't invited to the login page's explanation. */
export async function requireMemberPage(): Promise<void> {
  if (!(await isCurrentUserMember())) redirect(NOT_INVITED_PATH);
}
