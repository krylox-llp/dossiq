import { redirect } from "next/navigation";
import { BrandMark } from "@/app/BrandMark";
import { safeRedirectPath } from "@/infrastructure/auth/safeRedirectPath";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { GoogleSignInButton } from "./GoogleSignInButton";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const destination = safeRedirectPath(next);
  if (await currentUser()) redirect(destination);

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <BrandMark className="mb-6" />
        <h1 className="mb-1 text-lg font-semibold">Sign in</h1>
        <p className="mb-6 text-sm text-neutral-600">Use your Google account to continue.</p>
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            Google sign-in didn’t complete. Please try again.
          </p>
        )}
        <GoogleSignInButton next={destination} />
      </div>
    </main>
  );
}
