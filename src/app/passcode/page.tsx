import { safeRedirectPath } from "@/infrastructure/session/demoSession";
import { PasscodeForm } from "./PasscodeForm";

export default async function PasscodePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 font-bold text-white">D</span>
          <h1 className="text-xl font-semibold">Drafty</h1>
        </div>
        <p className="mb-6 text-sm text-neutral-600">This demo is private. Enter the passcode you were given.</p>
        <PasscodeForm next={safeRedirectPath(next)} />
      </div>
    </main>
  );
}
