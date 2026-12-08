import { notFound } from "next/navigation";
import { COMPANY_TYPE_LABELS } from "@/domain/access/access";
import { isCurrentUserAdmin } from "@/infrastructure/auth/membership";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { container } from "@/infrastructure/container";
import { timeAgo } from "../../_components/format";
import { RequestActions } from "./RequestActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Access requests" };

const STATUS = {
  pending: { label: "Pending", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Approved", className: "bg-brand-soft text-brand-text" },
  rejected: { label: "Rejected", className: "bg-slate-100 text-slate-700" },
} as const;

export default async function AccessRequestsPage() {
  if (!(await isCurrentUserAdmin())) notFound();
  const user = await currentUser();
  const requests = await container().access.requests(user!.email!);
  const now = new Date();
  const pending = requests.filter((request) => request.status === "pending").length;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="text-xl font-semibold text-ink">Access requests</h1>
      <p className="mt-0.5 text-sm text-muted">
        Dossiq is invite-only. Approving a request adds the person and emails them an invitation to sign in with Google.
      </p>

      {requests.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <h2 className="text-base font-semibold text-ink">No requests yet</h2>
          <p className="mt-1 text-sm text-muted">Requests from the landing page’s “Request access” form appear here.</p>
        </div>
      ) : (
        <section aria-labelledby="requests-title" className="mt-6 rounded-lg border border-hairline bg-white">
          <header className="flex h-12 items-center justify-between border-b border-hairline px-4">
            <h2 id="requests-title" className="text-sm font-semibold text-ink">
              Requests
            </h2>
            <span className="text-xs text-muted">{pending} pending</span>
          </header>
          <ul className="divide-y divide-hairline">
            {requests.map((request) => (
              <li key={request.id} className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] md:items-start">
                <div className="min-w-0">
                  <p className="font-medium text-ink">{request.name}</p>
                  <p className="truncate text-sm text-muted">{request.email}</p>
                  <p className="text-sm text-muted">
                    {request.company} · {COMPANY_TYPE_LABELS[request.companyType]}
                    {request.phone ? ` · ${request.phone}` : ""}
                  </p>
                </div>
                <div className="min-w-0 text-sm">
                  <p className="text-body">{request.message ?? <span className="text-muted">No message</span>}</p>
                  <p className="mt-1 text-xs text-muted">
                    <span className={`mr-2 rounded px-1.5 py-0.5 font-semibold ${STATUS[request.status].className}`}>{STATUS[request.status].label}</span>
                    Requested {timeAgo(request.createdAt, now)}
                    {request.decidedBy && ` · by ${request.decidedBy}`}
                  </p>
                </div>
                {request.status === "pending" ? <RequestActions requestId={request.id} name={request.name} /> : <span />}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
