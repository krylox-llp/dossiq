import type { Metadata } from "next";
import Link from "next/link";
import { DASHBOARD_PATH } from "@/app/routes";
import { socialMetadata } from "@/app/socialMetadata";
import { currentUser } from "@/infrastructure/auth/serverAuth";
import { AssistantPreview } from "./AssistantPreview";
import { CompilePreview } from "./CompilePreview";
import { HeroPreview } from "./HeroPreview";
import { RequestAccessForm } from "./RequestAccessForm";
import { ReviewPreview } from "./ReviewPreview";
import { CONTACT_EMAIL, EYEBROW, MarketingFooter, MarketingHeader, SECTION } from "./MarketingChrome";
import { Screenshot } from "./Screenshot";
import { SCREENSHOTS } from "./screenshots";

const TITLE = "Dossiq · Draft, review and compile CTD dossiers with AI";
const DESCRIPTION =
  "Dossiq is an AI-native platform for CTD dossiers: AI drafts sections of every CTD module, reviews the dossier for gaps against ICH and country guidelines, and compiles it for export in the format each region expects. Invite-only.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  ...socialMetadata({ title: TITLE, description: DESCRIPTION, path: "/" }),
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

/** The three things Dossiq does, in the order a dossier goes through them. */
const PILLARS = [
  {
    id: "draft",
    step: "Draft",
    icon: "pen",
    title: "AI drafts sections of every CTD module",
    body: "From the Module 1 cover letter to 3.2.P stability summaries, the AI writes each section in the structure the authority expects, using your product’s details. Facts only your team knows stay highlighted.",
    status: "Available now",
  },
  {
    id: "review",
    step: "Review",
    icon: "check",
    title: "Find gaps against ICH and country guidelines",
    body: "Checks every section against ICH guidelines and the target authority’s own requirements, and lists each gap with the clause it comes from, before the regulator does.",
    status: "Early access",
  },
  {
    id: "compile",
    step: "Compile",
    icon: "package",
    title: "Compile and export for each region",
    body: "Assemble the finished dossier in the format your target region expects: eCTD for FDA and EMA, the CTD PDF set for CDSCO, and Word or PDF for any section.",
    status: "Early access",
  },
] as const;

const REVIEW_POINTS = [
  { title: "ICH guidelines", body: "M4 structure, Q1A(R2) stability, Q3 impurities, Q6A specifications and more, checked section by section." },
  { title: "Country guidelines", body: "What the target authority adds on top: CDSCO’s Zone IVb stability conditions, regional Module 1 forms and local requirements." },
  { title: "Gaps, not just blanks", body: "Flags content that is present but insufficient, such as stability data at the wrong conditions, not only empty sections." },
  { title: "Consistent across modules", body: "Catches a strength, site or specification in Module 3 that doesn’t match Module 1 or the Module 2 summaries." },
] as const;

const COMPILE_POINTS = [
  { title: "Region-specific packages", body: "Folder structure, file naming and Module 1 laid out for the authority you are filing with." },
  { title: "One dossier, many regions", body: "Compile the same Modules 2–5 for another authority, with that region’s Module 1, instead of rebuilding it." },
  { title: "Ready to read", body: "Bookmarked, hyperlinked and paginated PDFs, with a table of contents for every module." },
  { title: "Fits your publishing tools", body: "Export to Word or PDF any time, or hand the compiled package to your eCTD validation tool." },
] as const;

/** How preparing a dossier compares: honest, about what each approach does today. */
const COMPARISON = [
  { label: "CTD structure for the authority", word: "Copied from the last dossier", chat: "None; you prompt section by section", dossiq: "Laid out for you, per substance and strength" },
  { label: "First drafts", word: "Written from scratch", chat: "Fast, but generic and unstructured", dossiq: "In the section, using the dossier’s details" },
  { label: "Facts it can’t know", word: "Gaps easy to miss", chat: "Often made up", dossiq: "Highlighted placeholders until your team fills them" },
  { label: "Checking against guidelines", word: "Manual review against each guideline", chat: "Only what you paste in", dossiq: "Gap review against ICH and the target authority" },
  { label: "Submission format", word: "Assembled by hand, per region", chat: "None", dossiq: "Compiled and exported in the region’s format" },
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
    a: "Ask it to draft, rewrite or expand the section you are in. It writes for that section using your dossier’s details and marks anything only your team knows as a highlighted placeholder. Nothing enters the document until you insert it. It drafts from Dossiq’s regulatory templates, and the gap review then checks the result against ICH and the target authority’s guidelines.",
  },
  {
    q: "Which guidelines does the gap review check against?",
    a: "The ICH guidelines that shape a CTD dossier, such as M4 for structure, Q1A(R2) for stability, the Q3 impurity guidelines and Q6A for specifications, plus the target authority’s own requirements, starting with CDSCO. Each finding names the guideline and clause, and links to the section it applies to. The gap review is in early access.",
  },
  {
    q: "Which export formats are supported?",
    a: "Each region gets the format its authority expects: the CTD PDF set for CDSCO, and eCTD with the regional Module 1 for US FDA and EU EMA. Any section can also be exported to Word or PDF. Compile and export is in early access; tell us your target region when you request access.",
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
    a: "No. Dossiq is where the dossier’s content is drafted, reviewed and compiled. Keep your DMS and eCTD validation tools: export the compiled package, or any section in Word or PDF, and carry on with the tools you already use.",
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
                Draft, review and compile CTD dossiers with AI.
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
                AI drafts the sections of every CTD module, reviews the dossier for gaps against ICH and country guidelines, and compiles
                it in the format your target region expects. Your experts review and approve instead of starting from blank pages.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={user ? DASHBOARD_PATH : "#request-access"} className="inline-flex h-12 items-center rounded-md bg-brand px-6 font-semibold text-white transition-colors hover:bg-brand-hover">
                  {user ? "Open dashboard" : "Request access"}
                </a>
                <a href="#pillars" className="inline-flex h-12 items-center rounded-md bg-slate-100 px-6 font-semibold text-brand-text hover:bg-slate-200">
                  See how it works
                </a>
              </div>
              <ol className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
                {PILLARS.map((pillar, index) => (
                  <li key={pillar.id}>
                    <a href={`#${pillar.id}`} className="flex items-center gap-2.5 rounded-lg border border-hairline bg-white px-3 py-2.5 text-[0.9375rem] font-semibold text-ink hover:border-brand/40">
                      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand-text">
                        {index + 1}
                      </span>
                      {pillar.step}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
            <div className="min-w-0 lg:pl-6">
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* Draft, review, compile */}
        <section id="pillars" aria-labelledby="pillars-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW}>What Dossiq does</p>
              <h2 id="pillars-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                From first draft to submission-ready
              </h2>
              <p className="mt-4 text-lg text-muted">Three steps, one platform, every CTD module.</p>
            </div>
            <ol className="relative mt-14 grid gap-6 md:grid-cols-3">
              {PILLARS.map((pillar, index) => (
                <li key={pillar.id} className="flex flex-col rounded-xl border border-hairline bg-white p-7 shadow-[0_12px_32px_-20px_hsla(214,60%,25%,0.35)]">
                  <div className="flex items-center justify-between">
                    <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand text-white">
                      <PillarIcon name={pillar.icon} />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        pillar.status === "Available now" ? "bg-brand-soft text-brand-text" : "border border-hairline text-muted"
                      }`}
                    >
                      {pillar.status}
                    </span>
                  </div>
                  <p className="mt-6 text-sm font-semibold uppercase tracking-[0.12em] text-brand-text">
                    {index + 1} · {pillar.step}
                  </p>
                  <h3 className="mt-2 text-xl font-bold tracking-tight text-ink">{pillar.title}</h3>
                  <p className="mt-3 flex-1 text-[0.9375rem] leading-relaxed text-muted">{pillar.body}</p>
                  <a href={`#${pillar.id}`} className="mt-6 text-[0.9375rem] font-semibold text-brand-text hover:underline">
                    Learn more <span aria-hidden="true">→</span>
                    <span className="sr-only"> about {pillar.step.toLowerCase()}</span>
                  </a>
                </li>
              ))}
            </ol>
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
        <section id="draft" aria-labelledby="assistant-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={`${SECTION} grid items-center gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
            <div className="min-w-0">
              <PillarHeading step="1 · Draft" status="Available now" id="assistant-title">
                AI drafts sections of every CTD module
              </PillarHeading>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                The Assistant sits in every section of Modules 1–5. Ask it to draft, rewrite or expand, and it writes in the structure the
                authority expects and marks every fact it can’t know, so your team reviews and completes rather than starting from a blank
                page.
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
            </div>
            <div className="min-w-0 lg:pl-6">
              <AssistantPreview />
            </div>
          </div>
        </section>

        {/* Review */}
        <section id="review" aria-labelledby="review-title" className="scroll-mt-16 border-t border-hairline bg-canvas py-24">
          <div className={`${SECTION} grid items-center gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
            <div className="min-w-0 lg:order-2">
              <PillarHeading step="2 · Review" status="Early access" id="review-title">
                Find the gaps before the regulator does
              </PillarHeading>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                Run a gap review on a section, a module or the whole dossier. Dossiq checks the content against ICH guidelines and the
                target authority’s own requirements, and lists every gap with the guideline clause behind it and a link to the section to fix.
              </p>
              <PointList points={REVIEW_POINTS} />
            </div>
            <div className="min-w-0 lg:order-1 lg:pr-6">
              <ReviewPreview />
            </div>
          </div>
        </section>

        {/* Compile */}
        <section id="compile" aria-labelledby="compile-title" className="scroll-mt-16 border-t border-hairline py-24">
          <div className={`${SECTION} grid items-center gap-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
            <div className="min-w-0">
              <PillarHeading step="3 · Compile" status="Early access" id="compile-title">
                Compile and export in each region’s format
              </PillarHeading>
              <p className="mt-4 text-[1.0625rem] leading-relaxed text-muted">
                When the dossier is ready, choose the target region and Dossiq assembles it the way that authority expects: the CTD PDF set
                for CDSCO, eCTD with the regional Module 1 for US FDA and EU EMA, and Word or PDF for any section along the way.
              </p>
              <PointList points={COMPILE_POINTS} />
            </div>
            <div className="min-w-0 lg:pl-6">
              <CompilePreview />
            </div>
          </div>
        </section>

        {/* Comparison */}
        <section aria-labelledby="compare-title" className="border-t border-hairline py-24">
          <div className={SECTION}>
            <div className="mx-auto max-w-2xl text-center">
              <p className={EYEBROW}>Why Dossiq</p>
              <h2 id="compare-title" className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                One platform from draft to export
              </h2>
              <p className="mt-4 text-lg text-muted">Word files have structure but no help. Generic AI chat helps but knows nothing of the guidelines or the submission format. Dossiq does all three steps.</p>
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
                Questions? Write to{" "}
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

function SparkleIcon() {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25">
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />
    </svg>
  );
}

function PillarHeading({ step, status, id, children }: { step: string; status: string; id: string; children: React.ReactNode }) {
  return (
    <>
      <p className="flex flex-wrap items-center gap-3">
        <span className={EYEBROW}>{step}</span>
        <span className="rounded-full border border-hairline bg-white px-2.5 py-0.5 text-xs font-semibold text-muted">{status}</span>
      </p>
      <h2 id={id} className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        {children}
      </h2>
    </>
  );
}

function PointList({ points }: { points: readonly { title: string; body: string }[] }) {
  return (
    <ul className="mt-8 grid gap-6 sm:grid-cols-2">
      {points.map((point) => (
        <li key={point.title}>
          <p className="flex items-center gap-2 font-semibold text-ink">
            <CheckIcon />
            {point.title}
          </p>
          <p className="mt-1.5 pl-6 text-[0.9375rem] leading-relaxed text-muted">{point.body}</p>
        </li>
      ))}
    </ul>
  );
}

function PillarIcon({ name }: { name: (typeof PILLARS)[number]["icon"] }) {
  const paths: Record<typeof name, React.ReactNode> = {
    pen: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    ),
    check: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m21 21-4.3-4.3M8 11l2 2 4-4" />
      </>
    ),
    package: (
      <>
        <path d="M21 8 12 3 3 8v8l9 5 9-5Z" />
        <path d="m3 8 9 5 9-5M12 13v8" />
      </>
    ),
  };
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  );
}
