import { BrandMark } from "@/app/BrandMark";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { signOut } from "./login/actions";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await currentUser();

  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-8">
      <header className="mb-8 flex items-center justify-between">
        <BrandMark />
        <form action={signOut} className="flex items-center gap-4">
          {user?.email && <span className="text-sm text-neutral-600">{user.email}</span>}
          <button type="submit" className="text-sm text-neutral-600 hover:text-neutral-900">
            Sign out
          </button>
        </form>
      </header>
      <p className="text-neutral-700">You’re signed in.</p>
    </main>
  );
}
