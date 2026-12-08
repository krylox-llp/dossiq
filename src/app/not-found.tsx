import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { BrandMark } from "@/app/BrandMark";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas p-6">
      <BrandMark />
      <div className="mt-8 w-full max-w-md rounded-lg border border-hairline bg-white p-8 text-center">
        <p className="text-sm font-semibold text-brand-text">404</p>
        <h1 className="mt-1 text-lg font-semibold text-ink">Page not found</h1>
        <p className="mt-1 text-sm text-muted">The page may have moved, or the link is wrong.</p>
        <Link href={DASHBOARD_PATH} className="mt-6 inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-medium text-white hover:bg-brand-hover">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
