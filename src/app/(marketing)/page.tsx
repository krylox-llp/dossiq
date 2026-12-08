import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/app/BrandMark";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/app/routes";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { Screenshot } from "./Screenshot";
import { SCREENSHOTS } from "./screenshots";

export const metadata: Metadata = {
  title: { absolute: "Dossiq · CTD dossiers, structured from day one" },
  description:
    "Dossiq lays out your CTD dossier for your target authority section by section, helps your team draft each document, and keeps every certificate and report in one place.",
};

export const dynamic = "force-dynamic";

const NAV = [
  { href: "#product", label: "Product" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
] as const;

const FEATURES = [
  {
    id: "dashboard",
    eyebrow: "Portfolio overview",
    title: "Every dossier, and what needs attention, at a glance",
    body: "Track approval progress per dossier, see documents waiting for review or changes, and follow your team’s latest work. Every item opens the exact document it refers to.",
    points: ["Progress across CTD Modules 1–5", "Prioritised “needs attention” list", "Team activity, linked to documents"],
    image: { ...SCREENSHOTS["dashboard"], alt: "Dossiq dashboard showing dossiers, progress, items needing attention and recent activity" },
  },
  {
    id: "wizard",
    eyebrow: "Guided setup",
    title: "Answer a few questions. Get the full CTD structure.",
    body: "Choose the target authority and application type, describe the product, its drug substances and sites. Dossiq generates every Module 1–5 section, repeating 3.2.S per substance and 3.2.P per strength.",
    points: ["Authority-specific templates with boilerplate", "Module 1 forms prefilled from your answers", "Edit details later; see exactly what changes"],
    image: { ...SCREENSHOTS["wizard"], alt: "New dossier wizard asking for product details" },
  },
  {
    id: "workspace",
    eyebrow: "Drafting workspace",
    title: "Write inside the structure, with an Assistant beside you",
    body: "Sections are folders, documents open in a focused editor, and every gap is a highlighted placeholder until it is filled. Ask the Assistant to draft or expand a section and insert its text where you need it.",
    points: ["Placeholders you can’t miss", "Autosave with clear status", "Assistant: insert at cursor or replace"],
    image: { ...SCREENSHOTS["workspace"], alt: "Editor workspace with the CTD section tree, a document and the Assistant" },
  },
  {
    id: "pdfs",
    eyebrow: "Existing documents",
    title: "Bring the certificates and reports you already have",
    body: "Upload a PDF to any section, or import it from a link. Dossiq keeps its own copy, so the dossier doesn’t change if a website does. Documents open right in the workspace.",
    points: ["Upload or import from a link", "Viewed inline, downloadable", "Switch back to a written draft any time"],
    image: { ...SCREENSHOTS["pdf-viewer"], alt: "A PDF section open in the workspace viewer" },
  },
] as const;

const STEPS = [
  { title: "Set up the dossier", body: "Answer the setup questions. Dossiq lays out every section for your regulator, product, substances and strengths." },
  { title: "Draft and collect", body: "Write documents with placeholders and the Assistant, and attach the PDFs you already have." },
  { title: "Track to completion", body: "Follow progress per module and work through what needs attention until every section is done." },
] as const;

const SECURITY = [
  { title: "Single sign-on with Google", body: "Users sign in with their organisation’s Google account. Dossiq never sees or stores passwords." },
  { title: "Encrypted in transit", body: "All traffic between your browser, Dossiq and its database and file storage uses HTTPS." },
  { title: "Private document storage", body: "Uploaded PDFs live in private storage and are served through links that expire after an hour." },
  { title: "Database access locked down", body: "Row-level security blocks direct access to the database; only Dossiq’s server reads it, scoped to your organisation." },
  { title: "Safe link imports", body: "Importing a PDF from a link refuses internal network addresses and checks the file really is a PDF." },
  { title: "Nothing silently lost", body: "Edits that would remove sections holding work require explicit confirmation; deleted dossiers go to a Trash first." },
] as const;

const FAQ = [
  {
    q: "Which regulatory authorities does Dossiq support?",
    a: "Dossiq is built around authority-specific CTD templates: each authority brings its own Module 1 and section boilerplate on a shared Modules 2–5 structure. India’s CDSCO template is available today; US FDA, EU EMA and WHO Prequalification templates are coming next.",
  },
  {
    q: "Can I use documents we have already written?",
    a: "Yes. Any section can hold a PDF instead of a written draft: upload it, or import it from a link. You can switch between the PDF and a written draft at any time.",
  },
  {
    q: "What does the Assistant do today?",
    a: "The Assistant suggests section text with placeholders for the details only you know, which you can insert at the cursor or use to replace the document. Today its suggestions come from Dossiq’s templates; model-based drafting is planned.",
  },
  {
    q: "What happens if we change a product’s strengths or substances later?",
    a: "Edit the dossier’s details and Dossiq shows exactly which sections will be added or removed before you save. Sections holding work are only removed after you confirm.",
  },
  {
    q: "Who can see our dossiers?",
    a: "Everyone signed in to your Dossiq workspace. Per-organisation access, invitations and reviewer roles are on the roadmap.",
  },
] as const;

const SECTION = "mx-auto max-w-6xl px-6";

export default async function LandingPage() {
  const user = await currentUser();
  const cta = user ? { href: DASHBOARD_PATH, label: "Open dashboard" } : { href: LOGIN_PATH, label: "Get started" };

  return (
    <div className="bg-white text-body">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-hairline bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
        <div className={`${SECTION} flex h-16 items-center gap-8`}>
          <Link href="/" aria-label="Dossiq home" className="rounded-sm">
            <BrandMark />
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-6 text-[0.9375rem] text-muted">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="rounded-sm hover:text-ink">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            {!user && (
              <Link href={LOGIN_PATH} className="rounded-md px-2 py-2 text-[0.9375rem] font-medium text-brand-text hover:underline">
                Sign in
              </Link>
            )}
            <Link href={cta.href} className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-brand-hover">
              {cta.label}
            </Link>
          </div>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="overflow-hidden bg-gradient-to-b from-canvas to-white">
          <div className={`${SECTION} pt-16 pb-12 text-center sm:pt-24`}>
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">Regulatory dossier platform</p>
            <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight text-ink sm:text-6xl">
              CTD dossiers, structured from day one.
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted">
              Dossiq lays out your dossier for your target authority section by section, helps your team draft each document,
              and keeps every certificate and report in one place.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={cta.href} className="inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover">
                {cta.label}
              </Link>
              <a href="#product" className="inline-flex h-12 items-center rounded-md bg-slate-100 px-6 font-semibold text-brand-text hover:bg-slate-200">
                See the product
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
              {["CTD Modules 1–5", "Multi-authority templates", "Written drafts and PDFs", "Google sign-in"].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckIcon />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className={`${SECTION} pb-20`}>
            <Screenshot {...SCREENSHOTS.workspace} alt="The Dossiq editor workspace" priority />
          </div>
        </section>

        {/* Features */}
        <section id="product" aria-labelledby="product-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">Product</p>
              <h2 id="product-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                One place for the whole dossier
              </h2>
              <p className="mt-4 text-lg text-muted">From setup to the last certificate, your team works in the CTD structure the authority expects.</p>
            </div>

            <div className="mt-20 space-y-28">
              {FEATURES.map((feature, index) => (
                <article key={feature.id} aria-labelledby={`${feature.id}-title`} className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                    <p className="text-sm font-semibold text-brand-text">{feature.eyebrow}</p>
                    <h3 id={`${feature.id}-title`} className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                      {feature.title}
                    </h3>
                    <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">{feature.body}</p>
                    <ul className="mt-6 space-y-2.5">
                      {feature.points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-[0.9375rem] text-body">
                          <CheckIcon className="mt-1" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                    <Screenshot {...feature.image} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-16 border-t border-hairline bg-canvas py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">How it works</p>
              <h2 id="how-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                From empty folder to complete dossier
              </h2>
            </div>
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li key={step.title} className="rounded-xl border border-hairline bg-white p-7">
                  <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-text">
                    {index + 1}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold text-ink">{step.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Security */}
        <section id="security" aria-labelledby="security-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={SECTION}>
            <div className="grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">Security</p>
                <h2 id="security-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                  Built for confidential submissions
                </h2>
                <p className="mt-4 text-lg text-muted">Dossier content is commercially sensitive. These are the safeguards in Dossiq today.</p>
              </div>
              <ul className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                {SECURITY.map((item) => (
                  <li key={item.title} className="flex gap-4">
                    <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <ShieldIcon />
                    </span>
                    <div>
                      <h3 className="font-semibold text-ink">{item.title}</h3>
                      <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 border-t border-hairline bg-canvas py-24">
          <div className="mx-auto max-w-3xl px-6">
            <h2 id="faq-title" className="text-center text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Frequently asked questions
            </h2>
            <div className="mt-12 divide-y divide-hairline rounded-xl border border-hairline bg-white">
              {FAQ.map((item) => (
                <details key={item.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm font-semibold text-ink">
                    {item.q}
                    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-muted transition-transform group-open:rotate-45 motion-reduce:transition-none">
                      <path d="M12 5v14M5 12h14" />
                    </svg>
                  </summary>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-hairline py-24">
          <div className={`${SECTION} text-center`}>
            <h2 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Start your next dossier in Dossiq</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted">Sign in with your organisation’s Google account and set up your first dossier in minutes.</p>
            <Link href={cta.href} className="mt-8 inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover">
              {cta.label}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className={`${SECTION} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-muted`}>
          <BrandMark />
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-6">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="hover:text-ink">
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <Link href={LOGIN_PATH} className="hover:text-ink">
                  Sign in
                </Link>
              </li>
            </ul>
          </nav>
          <p>© {new Date().getFullYear()} Dossiq</p>
        </div>
      </footer>
    </div>
  );
}

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`shrink-0 text-brand ${className}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
