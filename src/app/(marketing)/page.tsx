import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/app/BrandMark";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/app/routes";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { HeroPreview } from "./HeroPreview";
import { Screenshot } from "./Screenshot";
import { SCREENSHOTS } from "./screenshots";

export const metadata: Metadata = {
  title: { absolute: "Dossiq · CTD dossiers, structured from day one" },
  description:
    "Dossiq lays out your CTD dossier for your target regulatory authority, helps your team draft each section, and keeps every certificate and report in one place.",
};

export const dynamic = "force-dynamic";

const CONTACT_EMAIL = "hello@krylox.ai";
const SECTION = "mx-auto max-w-6xl px-6";
const EYEBROW = "text-sm font-semibold uppercase tracking-[0.12em] text-brand-text";

const NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#authorities", label: "Authorities" },
  { href: "#security", label: "Security" },
  { href: "#faq", label: "FAQ" },
] as const;

const PAINS = [
  {
    quote: "“Where do we even start this dossier?”",
    body: "Every submission starts from last year’s Word files and a checklist in someone’s head, rebuilt by hand for each authority, product and strength.",
  },
  {
    quote: "“Which sections are still missing?”",
    body: "Progress lives in a spreadsheet that is out of date the day it is shared, so gaps surface when the dossier is already late.",
  },
  {
    quote: "“The GMP certificate is in someone’s inbox.”",
    body: "Certificates, reports and batch records are scattered across email and shared drives, with no single place that holds the dossier.",
  },
] as const;

const STEPS = [
  {
    id: "setup",
    title: "Set up the dossier in minutes",
    body: "Choose the target authority and application type, then describe the product, its drug substances and sites. Dossiq lays out every Module 1–5 section, repeating 3.2.S per substance and 3.2.P per strength.",
    points: ["Authority-specific CTD templates", "Module 1 forms prefilled from your answers", "Change details later and see exactly what changes"],
    image: { ...SCREENSHOTS.wizard, alt: "New dossier setup asking which regulatory authority you are filing with" },
  },
  {
    id: "draft",
    title: "Write inside the structure",
    body: "Sections are folders and documents open in a focused editor, starting from boilerplate. Every gap is a highlighted placeholder until it is filled, and the Assistant drafts text you can insert where you need it.",
    points: ["Placeholders you can’t miss", "Autosave with clear status", "Assistant: insert at the cursor or replace"],
    image: { ...SCREENSHOTS.workspace, alt: "Drafting workspace with the CTD section tree, a cover letter and the Assistant" },
  },
  {
    id: "pdfs",
    title: "Bring the documents you already have",
    body: "Upload a PDF to any section, or import it from a link. Dossiq keeps its own copy, so the dossier doesn’t change if a website does, and opens it right in the workspace.",
    points: ["Upload, or import from a link", "Viewed inline and downloadable", "Switch back to a written draft any time"],
    image: { ...SCREENSHOTS["pdf-viewer"], alt: "A WHO model dossier PDF open in the workspace viewer" },
  },
  {
    id: "track",
    title: "Track every dossier to completion",
    body: "See progress for each dossier, documents waiting for review or changes, and your team’s latest work. Every item opens the exact document it refers to.",
    points: ["Progress across CTD Modules 1–5", "Prioritised “needs attention” list", "Team activity, linked to documents"],
    image: { ...SCREENSHOTS.dashboard, alt: "Dashboard with dossiers, items needing attention and recent activity" },
  },
] as const;

const AUTHORITIES = [
  { name: "India · CDSCO", detail: "Central Drugs Standard Control Organisation", status: "Available" },
  { name: "United States · FDA", detail: "Food and Drug Administration", status: "Coming next" },
  { name: "European Union · EMA", detail: "European Medicines Agency", status: "Coming next" },
  { name: "WHO Prequalification", detail: "WHO PQ medicines", status: "Coming next" },
] as const;

const SECURITY = [
  { icon: "key", title: "Google sign-in", body: "Your team signs in with its Google Workspace account. Dossiq never sees or stores passwords." },
  { icon: "db", title: "Database locked down", body: "Row-level security blocks direct database access; only Dossiq’s server reads it, scoped to your organisation." },
  { icon: "lock", title: "Private storage, short-lived links", body: "PDFs sit in private storage and are served through links that expire after an hour." },
  { icon: "shield", title: "Safe link imports", body: "Importing a PDF from a link refuses internal network addresses, caps size and checks the file really is a PDF." },
  { icon: "doc", title: "Confirmation before loss", body: "Changing a dossier’s details lists any sections that would lose work and requires explicit confirmation." },
  { icon: "trash", title: "Trash before deletion", body: "Deleted dossiers go to a Trash first. Permanent deletion needs the product name typed to confirm." },
] as const;

const YOUR_DATA = [
  { title: "Encrypted", body: "In transit over HTTPS/TLS, and at rest by the managed database and storage." },
  { title: "Managed infrastructure", body: "Database and file storage on Supabase (AWS); application on Vercel." },
  { title: "Your documents stay yours", body: "Download any document at any time. We never sell or mine your content." },
  { title: "Activity recorded", body: "Uploads, imports and drafting milestones appear in your team’s activity feed." },
] as const;

const FAQ = [
  {
    q: "Who is Dossiq for?",
    a: "Regulatory affairs teams at pharmaceutical manufacturers, and the consultants who prepare CTD dossiers for them.",
  },
  {
    q: "Which regulatory authorities does Dossiq support?",
    a: "Dossiq is built around authority-specific CTD templates: each authority brings its own Module 1 and section boilerplate on the shared Modules 2–5 structure. CDSCO is available today; US FDA, EU EMA and WHO Prequalification are coming next.",
  },
  {
    q: "Can we use documents we have already written?",
    a: "Yes. Any section can hold a PDF instead of a written draft: upload it, or import it from a link. You can switch between the PDF and a written draft at any time.",
  },
  {
    q: "What does the Assistant do today?",
    a: "It suggests section text with placeholders for the details only you know, which you can insert at the cursor or use to replace the document. Today its suggestions come from Dossiq’s templates; model-based drafting is planned.",
  },
  {
    q: "What happens if our product changes mid-dossier?",
    a: "Edit the dossier’s details, such as strengths, substances or application type, and Dossiq shows exactly which sections will be added or removed before you save. Sections holding work are only removed after you confirm.",
  },
  {
    q: "Do I need a Google account?",
    a: "Yes. Sign-in is with your company’s Google Workspace account (a Gmail address also works). Dossiq never handles passwords.",
  },
  {
    q: "Who can see our dossiers?",
    a: "Everyone signed in to your Dossiq workspace. Per-organisation access, invitations and reviewer roles are on our roadmap.",
  },
] as const;

export default async function LandingPage() {
  const user = await currentUser();
  const cta = user ? { href: DASHBOARD_PATH, label: "Open dashboard" } : { href: LOGIN_PATH, label: "Get started" };

  return (
    <div className="bg-white text-body">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-hairline bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
        <div className={`${SECTION} flex h-16 items-center gap-10`}>
          <Link href="/" aria-label="Dossiq home" className="rounded-sm">
            <BrandMark />
          </Link>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex gap-7 text-[0.9375rem] text-muted">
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
          <div className={`${SECTION} grid grid-cols-1 items-center gap-16 pt-16 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-24`}>
            <div className="min-w-0">
              <p className={EYEBROW}>CTD dossier preparation</p>
              <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-[3.4rem]">
                Build regulatory dossiers in the structure the authority expects.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                One place for your CTD Modules 1–5: lay out every section for your target authority, draft each document, attach the
                certificates and reports you already have, and see exactly what is left.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={cta.href} className="inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover">
                  {cta.label}
                </Link>
                <a href="#how-it-works" className="inline-flex h-12 items-center rounded-md bg-slate-100 px-6 font-semibold text-brand-text hover:bg-slate-200">
                  See how it works
                </a>
              </div>
              <ul className="mt-8 grid max-w-lg gap-x-6 gap-y-2.5 text-[0.9375rem] text-muted sm:grid-cols-2">
                {["Authority-specific CTD templates", "Written drafts and PDFs together", "Placeholders until every gap is filled", "Google sign-in, private storage"].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <CheckIcon />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 lg:pl-6">
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* Pain points */}
        <section aria-labelledby="pains-title" className="border-t border-hairline bg-canvas py-24">
          <div className={SECTION}>
            <h2 id="pains-title" className="text-center text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Sound familiar?
            </h2>
            <ul className="mt-14 grid gap-6 md:grid-cols-3">
              {PAINS.map((pain) => (
                <li key={pain.quote} className="rounded-xl border border-hairline bg-white p-7">
                  <h3 className="text-lg font-semibold text-ink">{pain.quote}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">{pain.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-16 py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW}>How it works</p>
              <h2 id="how-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                From empty folder to complete dossier
              </h2>
            </div>
            <ol className="mt-20 space-y-28">
              {STEPS.map((step, index) => (
                <li key={step.id} className="grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                  <div className={index % 2 === 1 ? "lg:order-2" : ""}>
                    <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-base font-bold text-white">
                      {index + 1}
                    </span>
                    <h3 className="mt-6 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                      <span className="sr-only">Step {index + 1}: </span>
                      {step.title}
                    </h3>
                    <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">{step.body}</p>
                    <ul className="mt-6 space-y-2.5">
                      {step.points.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 text-[0.9375rem] text-body">
                          <CheckIcon className="mt-1" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={index % 2 === 1 ? "lg:order-1" : ""}>
                    <Screenshot {...step.image} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Authorities */}
        <section id="authorities" aria-labelledby="authorities-title" className="scroll-mt-16 border-t border-hairline bg-canvas py-24">
          <div className={`${SECTION} grid items-center gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
            <div>
              <p className={EYEBROW}>Multi-authority</p>
              <h2 id="authorities-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                One platform, a template for each authority
              </h2>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                Each regulatory authority brings its own Module 1 and section boilerplate on the shared CTD Modules 2–5. Choose the
                authority when you set up a dossier and Dossiq lays out the structure it expects.
              </p>
              <ul className="mt-6 space-y-2.5">
                {["Regional Module 1 forms per authority", "Shared Modules 2–5 structure", "Repeats per drug substance and strength"].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[0.9375rem] text-body">
                    <CheckIcon className="mt-1" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2">
              {AUTHORITIES.map((authority) => (
                <li key={authority.name} className="rounded-xl border border-hairline bg-white p-6">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                      authority.status === "Available" ? "bg-brand-soft text-brand-text" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {authority.status}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-ink">{authority.name}</h3>
                  <p className="mt-1 text-[0.9375rem] text-muted">{authority.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Security */}
        <section id="security" aria-labelledby="security-title" className="scroll-mt-16 bg-[#0f1b2d] py-24 text-slate-300">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-sky-300">Security</p>
              <h2 id="security-title" className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for confidential submissions
              </h2>
              <p className="mt-4 text-lg text-slate-300">Dossier content is commercially sensitive. These are the safeguards in Dossiq today.</p>
            </div>
            <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {SECURITY.map((item) => (
                <li key={item.title} className="rounded-xl border border-white/10 bg-white/[0.04] p-6">
                  <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-400/15 text-sky-300">
                    <SecurityIcon name={item.icon} />
                  </span>
                  <h3 className="mt-5 font-semibold text-white">{item.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-slate-300">{item.body}</p>
                </li>
              ))}
            </ul>
            <div className="mt-10 rounded-xl border border-white/10 bg-white/[0.04] p-8">
              <h3 className="font-semibold text-white">Your data</h3>
              <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {YOUR_DATA.map((item) => (
                  <li key={item.title}>
                    <p className="font-semibold text-white">{item.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-300">{item.body}</p>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-10 text-center text-sm text-slate-400">
              Roles and review workflow, a tamper-evident audit trail and electronic signatures aligned with 21 CFR Part 11 and EU
              Annex 11 are on our roadmap.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 bg-canvas py-24">
          <div className="mx-auto max-w-3xl px-6">
            <h2 id="faq-title" className="text-center text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Questions
            </h2>
            <div className="mt-12 space-y-3">
              {FAQ.map((item) => (
                <details key={item.q} className="group rounded-lg border border-hairline bg-white px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm text-[1.0625rem] font-medium text-ink">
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

        {/* Get started */}
        <section aria-labelledby="start-title" className="py-24">
          <div className={`${SECTION} grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center`}>
            <div>
              <p className={EYEBROW}>Get started</p>
              <h2 id="start-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Start your next dossier in Dossiq
              </h2>
              <p className="mt-4 text-lg text-muted">Sign in with your company’s Google account and have your first dossier laid out in minutes.</p>
              <ol className="mt-8 space-y-5">
                {[
                  { title: "Sign in with Google", body: "Use your Google Workspace account; no passwords to manage." },
                  { title: "Set up a dossier", body: "Answer the setup questions and get the full CTD structure." },
                  { title: "Draft and attach", body: "Write sections and attach the PDFs you already have." },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-4">
                    <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand-text">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-ink">{step.title}</p>
                      <p className="text-[0.9375rem] text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-hairline bg-white p-8 shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.25)]">
              <h3 className="text-xl font-semibold text-ink">Ready when you are</h3>
              <p className="mt-2 text-[0.9375rem] text-muted">Open Dossiq with your Google account, or talk to us first about your submissions.</p>
              <Link href={cta.href} className="mt-6 flex h-12 items-center justify-center rounded-md bg-brand font-semibold text-white transition-colors hover:bg-brand-hover">
                {user ? "Open dashboard" : "Sign in with Google"}
              </Link>
              <a href={`mailto:${CONTACT_EMAIL}?subject=Dossiq`} className="mt-3 flex h-12 items-center justify-center rounded-md bg-slate-100 font-semibold text-brand-text hover:bg-slate-200">
                Talk to us
              </a>
              <p className="mt-4 text-center text-sm text-muted">
                Or write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-text hover:underline">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-canvas">
        <div className={`${SECTION} grid gap-10 py-14 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]`}>
          <div>
            <BrandMark />
            <p className="mt-4 max-w-xs text-[0.9375rem] leading-relaxed text-muted">CTD dossier preparation for pharmaceutical manufacturers and regulatory teams.</p>
            <address className="mt-6 text-sm not-italic leading-relaxed text-muted">
              <span className="font-semibold text-ink">Krylox LLP</span>
              <br />
              No. 104, Developed Plots, Origin Building
              <br />
              2nd Floor, North Wing, Industrial Estate
              <br />
              Perungudi, Chennai, Tamil Nadu 600096, India
              <br />
              <a href={`mailto:${CONTACT_EMAIL}`} className="mt-2 inline-block font-medium text-brand-text hover:underline">
                {CONTACT_EMAIL}
              </a>
            </address>
          </div>
          <nav aria-labelledby="footer-product">
            <h2 id="footer-product" className="text-sm font-semibold text-ink">
              Product
            </h2>
            <ul className="mt-4 space-y-3 text-[0.9375rem] text-muted">
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="hover:text-ink">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-start">
            <h2 id="footer-start" className="text-sm font-semibold text-ink">
              Get started
            </h2>
            <ul className="mt-4 space-y-3 text-[0.9375rem] text-muted">
              <li>
                <Link href={LOGIN_PATH} className="hover:text-ink">
                  Sign in
                </Link>
              </li>
              <li>
                <a href={`mailto:${CONTACT_EMAIL}?subject=Dossiq`} className="hover:text-ink">
                  Talk to us
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <div className="border-t border-hairline">
          <p className={`${SECTION} py-6 text-sm text-muted`}>© {new Date().getFullYear()} Krylox LLP. Dossiq is a product of Krylox LLP. All rights reserved.</p>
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

function SecurityIcon({ name }: { name: (typeof SECURITY)[number]["icon"] }) {
  const paths: Record<typeof name, React.ReactNode> = {
    key: <path d="M15 7a4 4 0 1 1-3.9 4.9L3 20v-3h3v-3h3l2.1-2.1A4 4 0 0 1 15 7Z" />,
    db: (
      <>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    doc: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5M9 13h6M9 17h4" />
      </>
    ),
    trash: <path d="M3 6h18M8 6V4h8v2M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14" />,
  };
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
