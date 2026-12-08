import type { Metadata } from "next";
import Link from "next/link";
import { DASHBOARD_PATH, LOGIN_PATH } from "@/app/routes";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { AssistantPreview } from "./AssistantPreview";
import { HeroPreview } from "./HeroPreview";
import { RequestAccessForm } from "./RequestAccessForm";
import { CONTACT_EMAIL, EYEBROW, MarketingFooter, MarketingHeader, SECTION } from "./MarketingChrome";
import { Screenshot } from "./Screenshot";
import { SCREENSHOTS } from "./screenshots";

export const metadata: Metadata = {
  title: { absolute: "Dossiq · The AI-native platform for CTD dossiers" },
  description:
    "Dossiq is an AI-native workspace for CTD dossiers: it lays out every section for your target authority, drafts with an AI Assistant, and keeps every certificate and report in one place. Invite-only.",
};

export const dynamic = "force-dynamic";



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

const ASSISTANT_POINTS = [
  { title: "Knows the section and the product", body: "Writes for the section you are in, using your dossier’s product, strengths, substances and companies." },
  { title: "Never invents your facts", body: "Batch numbers, conditions, limits and anything else only your team knows come back as highlighted placeholders." },
  { title: "Nothing goes in without you", body: "Review the draft, then insert it at the cursor or replace the document. Every word stays editable." },
  { title: "Right beside the editor", body: "Ask in plain language to draft, rewrite or expand, without leaving the document you are working on." },
] as const;

const AI_ROADMAP = [
  {
    icon: "book",
    title: "Guideline-grounded drafting",
    body: "Every CTD section links to its ICH and authority requirements, so drafts cite the exact guideline clause instead of generic boilerplate.",
  },
  {
    icon: "check",
    title: "Requirement check per section",
    body: "Flags content that is incomplete, not just placeholders left unfilled. For example, 3.2.P.8.3 stability data that doesn’t cover the Zone IVb conditions CDSCO expects.",
  },
  {
    icon: "extract",
    title: "Extraction from attached PDFs",
    body: "Reads the certificates and reports already in the dossier and pulls out batch numbers, specifications and site details to fill placeholders across modules.",
  },
  {
    icon: "link",
    title: "Cross-module consistency",
    body: "Catches a strength, site or specification in Module 3 that doesn’t match Module 1 or Module 2, before the authority does.",
  },
  {
    icon: "globe",
    title: "Regional delta",
    body: "Maps the differences between authorities, so an existing CDSCO dossier can be converted for US FDA, EU EMA or WHO Prequalification.",
  },
] as const;

/** How preparing a dossier compares: honest, about what each approach does today. */
const COMPARISON = [
  { label: "CTD structure for the authority", word: "Copied from the last dossier", chat: "None; you prompt section by section", dossiq: "Laid out for you, per substance and strength" },
  { label: "First drafts", word: "Written from scratch", chat: "Fast, but generic and unstructured", dossiq: "In the section, using the dossier’s details" },
  { label: "Facts it can’t know", word: "Gaps easy to miss", chat: "Often made up", dossiq: "Highlighted placeholders until your team fills them" },
  { label: "Certificates and reports", word: "Scattered across email and drives", chat: "Pasted into a chat", dossiq: "Attached to their sections and viewed inline" },
  { label: "What’s left to do", word: "A spreadsheet, out of date", chat: "Not tracked", dossiq: "Progress and needs-attention, per dossier" },
  { label: "Product changes mid-dossier", word: "Find and fix by hand", chat: "Start the conversation again", dossiq: "See exactly which sections change before saving" },
  { label: "Who can see it", word: "Whoever has the attachment", chat: "A consumer chat account", dossiq: "Invite-only workspace, private storage" },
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
  { name: "India · CDSCO", detail: "Central Drugs Standard Control Organisation", status: "In progress" },
  { name: "United States · FDA", detail: "Food and Drug Administration", status: "Coming next" },
  { name: "European Union · EMA", detail: "European Medicines Agency", status: "Coming next" },
  { name: "WHO Prequalification", detail: "WHO PQ medicines", status: "Coming next" },
] as const;

const SECURITY = [
  { icon: "key", title: "Invite-only, Google sign-in", body: "Only people we invite can sign in, with their Google account. Dossiq never sees or stores passwords." },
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
    a: "Dossiq is built around authority-specific CTD templates: each authority brings its own Module 1 and section boilerplate on the shared Modules 2–5 structure. The CDSCO template is in progress; US FDA, EU EMA and WHO Prequalification follow.",
  },
  {
    q: "Can we use documents we have already written?",
    a: "Yes. Any section can hold a PDF instead of a written draft: upload it, or import it from a link. You can switch between the PDF and a written draft at any time.",
  },
  {
    q: "How does the AI Assistant work?",
    a: "Ask it to draft, rewrite or expand the section you are in. It writes for that section using your dossier’s details and marks anything only your team knows as a highlighted placeholder. Nothing enters the document until you insert it. Today it drafts from Dossiq’s regulatory templates; guideline-grounded drafting, requirement checks, extraction from attached PDFs, cross-module consistency and regional conversion are coming soon.",
  },
  {
    q: "Will regulators accept AI-drafted content?",
    a: "Regulators assess what a dossier says, and the applicant stays responsible for it, whoever typed the first draft. In Dossiq the AI only proposes text: facts it can’t know are left as placeholders, nothing enters a document until someone inserts it, and your experts review, complete and approve every section.",
  },
  {
    q: "Is Dossiq built for small regulatory teams?",
    a: "Yes. There is nothing to install or configure: sign in with Google, answer the setup questions and the CTD structure is ready in minutes. A team of two can run a dossier end to end.",
  },
  {
    q: "Do we have to replace our document management or eCTD publishing tools?",
    a: "No. Dossiq is where the dossier’s content is laid out, drafted and collected. Keep your DMS and eCTD publishing and validation tools; eCTD compilation and export from Dossiq are on our roadmap.",
  },
  {
    q: "What happens if our product changes mid-dossier?",
    a: "Edit the dossier’s details, such as strengths, substances or application type, and Dossiq shows exactly which sections will be added or removed before you save. Sections holding work are only removed after you confirm.",
  },
  {
    q: "How do we get access?",
    a: "Dossiq is invite-only. Request access with the form below; we review requests within one working day and email an invitation to the address you give.",
  },
  {
    q: "Do I need a Google account?",
    a: "Yes. Sign-in is with your company’s Google Workspace account (a Gmail address also works), and only invited accounts can sign in. Dossiq never handles passwords.",
  },
  {
    q: "Who can see our dossiers?",
    a: "Only invited members of your Dossiq workspace. Per-organisation separation and reviewer roles are on our roadmap.",
  },
] as const;

export default async function LandingPage() {
  const user = await currentUser();

  return (
    <div className="bg-white text-body">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>

      <MarketingHeader signedIn={user !== null} />

      <main id="main">
        {/* Hero */}
        <section className="overflow-hidden bg-gradient-to-b from-canvas to-white">
          <div className={`${SECTION} grid grid-cols-1 items-center gap-16 pt-16 pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:pt-24`}>
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-sm font-semibold text-brand-text">
                <SparkleIcon />
                AI-native dossier platform
              </p>
              <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-[3.4rem]">
                The AI-native way to build regulatory dossiers.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                Dossiq is built around AI from the first section: it lays out your CTD Modules 1–5 for the target authority, drafts each
                document with you, and keeps every certificate and report in one place, so your experts review and approve instead of
                starting from blank pages.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={user ? DASHBOARD_PATH : "#request-access"} className="inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover">
                  {user ? "Open dashboard" : "Request access"}
                </a>
                <a href="#assistant" className="inline-flex h-12 items-center rounded-md bg-slate-100 px-6 font-semibold text-brand-text hover:bg-slate-200">
                  See the AI Assistant
                </a>
              </div>
              <ul className="mt-8 grid max-w-lg gap-x-6 gap-y-2.5 text-[0.9375rem] text-muted sm:grid-cols-2">
                {["AI drafting in every section", "Authority-specific CTD templates", "Written drafts and PDFs together", "Invite-only, Google sign-in"].map((item) => (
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

        {/* AI Assistant */}
        <section id="assistant" aria-labelledby="assistant-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={`${SECTION} grid items-center gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
            <div className="min-w-0">
              <p className={EYEBROW}>AI-native by design</p>
              <h2 id="assistant-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                AI drafts. Your experts decide.
              </h2>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                AI isn’t bolted on: the Assistant sits in every section of every dossier. Ask it to draft, rewrite or expand, and it writes in
                the structure the authority expects and marks every fact it can’t know, so your team reviews and completes rather than
                starting from a blank page.
              </p>
              <ul className="mt-8 grid gap-6 sm:grid-cols-2">
                {ASSISTANT_POINTS.map((point) => (
                  <li key={point.title}>
                    <p className="flex items-center gap-2 font-semibold text-ink">
                      <CheckIcon />
                      {point.title}
                    </p>
                    <p className="mt-1.5 pl-6 text-[0.9375rem] leading-relaxed text-muted">{point.body}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-sm text-muted">
                Guideline-grounded drafting, requirement checks and extraction from your PDFs are{" "}
                <a href="#ai-roadmap" className="font-medium text-brand-text hover:underline">
                  coming soon
                </a>
                .
              </p>
            </div>
            <div className="min-w-0 lg:pl-6">
              <AssistantPreview />
            </div>
          </div>
        </section>

        {/* AI roadmap */}
        <section id="ai-roadmap" aria-labelledby="roadmap-title" className="scroll-mt-16 border-t border-hairline bg-canvas py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW}>Coming soon</p>
              <h2 id="roadmap-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Where Dossiq’s AI goes next
              </h2>
              <p className="mt-4 text-lg text-muted">
                Because every dossier is structured section by section, the AI can reason across the whole submission, not just the
                page you are on.
              </p>
            </div>
            <ul className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6">
              {AI_ROADMAP.map((item, index) => (
                <li key={item.title} className={`rounded-xl border border-hairline bg-white p-6 lg:col-span-2 ${index === 3 ? "lg:col-start-2" : ""}`}>
                  <div className="flex items-center justify-between">
                    <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <RoadmapIcon name={item.icon} />
                    </span>
                    <span className="rounded-full border border-hairline px-2 py-0.5 text-xs font-semibold text-muted">Coming soon</span>
                  </div>
                  <h3 className="mt-5 font-semibold text-ink">{item.title}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Comparison */}
        <section aria-labelledby="compare-title" className="border-t border-hairline py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW}>Why Dossiq</p>
              <h2 id="compare-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Structure and AI, together
              </h2>
              <p className="mt-4 text-lg text-muted">Word files have structure but no help. Generic AI chat helps but has no structure. Dossiq has both.</p>
            </div>
            <div className="mt-12 overflow-x-auto rounded-xl border border-hairline bg-white">
              <table className="w-full min-w-[46rem] text-left text-[0.9375rem]">
                <caption className="sr-only">Dossiq compared with Word and email, and with generic AI chat</caption>
                <thead>
                  <tr className="border-b border-hairline">
                    <th scope="col" className="w-[22%] px-5 py-4 text-sm font-semibold text-muted">
                      <span className="sr-only">Capability</span>
                    </th>
                    <th scope="col" className="px-5 py-4 text-sm font-semibold text-ink">Word and email</th>
                    <th scope="col" className="px-5 py-4 text-sm font-semibold text-ink">Generic AI chat</th>
                    <th scope="col" className="bg-brand-soft/60 px-5 py-4 text-sm font-semibold text-brand-text">Dossiq</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {COMPARISON.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="px-5 py-4 font-semibold text-ink">
                        {row.label}
                      </th>
                      <td className="px-5 py-4 text-muted">{row.word}</td>
                      <td className="px-5 py-4 text-muted">{row.chat}</td>
                      <td className="bg-brand-soft/40 px-5 py-4 font-medium text-ink">
                        <span className="flex items-start gap-2">
                          <CheckIcon className="mt-1" />
                          {row.dossiq}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                      authority.status === "In progress" ? "bg-brand-soft text-brand-text" : "bg-slate-100 text-slate-700"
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
            <p className="mt-10 text-center">
              <Link href="/security" className="font-semibold text-sky-300 hover:underline">
                Read the security overview →
              </Link>
            </p>
            <p className="mt-4 text-center text-sm text-slate-400">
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

        {/* Request access */}
        <section id="request-access" aria-labelledby="request-title" className="scroll-mt-16 py-24">
          <div className={`${SECTION} grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
            <div>
              <p className={EYEBROW}>Get started</p>
              <h2 id="request-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Request access
              </h2>
              <p className="mt-4 text-lg text-muted">Dossiq is invite-only. Tell us about your company and we’ll set up your workspace.</p>
              <ol className="mt-8 space-y-5">
                {[
                  { title: "We review your request", body: "Usually within one working day." },
                  { title: "You get an invitation", body: "An email to your Google account, with a link to sign in." },
                  { title: "Set up your first dossier", body: "Lay out the CTD structure and start drafting with the AI Assistant the same day." },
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
              <p className="mt-8 text-[0.9375rem] text-muted">
                Already invited?{" "}
                <Link href={LOGIN_PATH} className="font-medium text-brand-text hover:underline">
                  Sign in
                </Link>
                . Questions? Write to{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand-text hover:underline">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
            <div className="relative min-w-0">
              {user ? (
                <div className="rounded-xl border border-hairline bg-white p-8 text-center">
                  <h3 className="text-lg font-semibold text-ink">You’re signed in</h3>
                  <Link href={DASHBOARD_PATH} className="mt-4 inline-flex h-11 items-center rounded-md bg-brand px-5 font-semibold text-white hover:bg-brand-hover">
                    Open dashboard
                  </Link>
                </div>
              ) : (
                <RequestAccessForm />
              )}
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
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

function SparkleIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
    </svg>
  );
}

function RoadmapIcon({ name }: { name: (typeof AI_ROADMAP)[number]["icon"] }) {
  const paths: Record<typeof name, React.ReactNode> = {
    book: <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14ZM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />,
    check: (
      <>
        <path d="M9 11l3 3 8-8" />
        <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
      </>
    ),
    extract: (
      <>
        <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
        <path d="M14 3v5h5M9 13h6M9 17h3" />
      </>
    ),
    link: (
      <>
        <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
        <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
      </>
    ),
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
      </>
    ),
  };
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
