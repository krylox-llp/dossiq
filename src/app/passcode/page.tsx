import { BrandMark } from "@/app/BrandMark";
import { safeRedirectPath } from "@/infrastructure/session/safeRedirectPath";
import { PasscodeForm } from "./PasscodeForm";

export default async function PasscodePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <BrandMark className="mb-6" />
        <p className="mb-6 text-sm text-neutral-600">This demo is private. Enter the passcode you were given.</p>
        <PasscodeForm next={safeRedirectPath(next)} />
      </div>
    </main>
  );
}
