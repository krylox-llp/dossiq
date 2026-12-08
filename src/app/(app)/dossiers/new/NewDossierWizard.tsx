"use client";

import { DASHBOARD_PATH } from "@/app/routes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import type { EditImpact } from "@/application/dossierAdmin";
import { APPLICATION_TYPE_LABELS, type ApplicationType, type NewDossierInputs } from "@/domain/dossier";
import type { RepeatKeys } from "@/domain/templateStructure/generateTemplateStructure";
import { templateFor } from "@/domain/templates";
import { generateTemplateStructure } from "@/domain/templateStructure/generateTemplateStructure";
import { classifyPlan } from "@/domain/workspace/workspace";
import { previewDossierEdit, saveDossierEdit } from "../actions";
import { createDossier } from "./actions";
import { newDossierSchema, type NewDossierAnswers } from "./schema";

const STEPS = ["Regulator", "Application", "Product", "Drug substances", "Applicant & site", "Review"] as const;

const DOSAGE_FORMS = ["Tablet", "Film-coated tablet", "Capsule", "Oral solution", "Injection"] as const;

const AUTHORITIES = [
  { id: "CDSCO", title: "India · CDSCO", detail: "Central Drugs Standard Control Organisation", available: true },
  { id: "FDA", title: "United States · FDA", detail: "Coming soon", available: false },
  { id: "EMA", title: "European Union · EMA", detail: "Coming soon", available: false },
  { id: "WHO", title: "WHO Prequalification", detail: "Coming soon", available: false },
] as const;

const APPLICATION_DETAILS: Record<ApplicationType, string> = {
  approved_drug: "A generic or new strength of a drug already approved in India. Bioequivalence data in Module 5.",
  new_drug: "A drug not previously approved in India. Requires full nonclinical and clinical modules.",
};

interface Draft {
  targetAuthority: "CDSCO" | null;
  applicationType: ApplicationType | null;
  productName: string;
  dosageForm: string;
  otherDosageForm: string;
  strengths: string[];
  /** Stable key per strength (null for one added in this session). */
  strengthKeys: (string | null)[];
  strengthInput: string;
  substances: { name: string; manufacturer: string; key: string | null }[];
  applicantName: string;
  applicantAddress: string;
  siteSameAsApplicant: boolean;
  siteName: string;
  siteAddress: string;
}

const INITIAL: Draft = {
  targetAuthority: null,
  applicationType: null,
  productName: "",
  dosageForm: "",
  otherDosageForm: "",
  strengths: [],
  strengthKeys: [],
  strengthInput: "",
  substances: [{ name: "", manufacturer: "", key: null }],
  applicantName: "",
  applicantAddress: "",
  siteSameAsApplicant: false,
  siteName: "",
  siteAddress: "",
};

/** The form state for editing an existing Dossier. */
function draftFrom(inputs: NewDossierInputs, keys: RepeatKeys): Draft {
  const knownForm = (DOSAGE_FORMS as readonly string[]).includes(inputs.product.dosageForm);
  const sameSite = inputs.manufacturingSite.name === inputs.applicant.name && inputs.manufacturingSite.address === inputs.applicant.address;
  return {
    targetAuthority: inputs.targetAuthority,
    applicationType: inputs.applicationType,
    productName: inputs.product.name,
    dosageForm: knownForm ? inputs.product.dosageForm : "Other",
    otherDosageForm: knownForm ? "" : inputs.product.dosageForm,
    strengths: [...inputs.product.strengths],
    strengthKeys: [...keys.strengths],
    strengthInput: "",
    substances: inputs.drugSubstances.map((substance, index) => ({ ...substance, key: keys.drugSubstances[index] ?? null })),
    applicantName: inputs.applicant.name,
    applicantAddress: inputs.applicant.address,
    siteSameAsApplicant: sameSite,
    siteName: sameSite ? "" : inputs.manufacturingSite.name,
    siteAddress: sameSite ? "" : inputs.manufacturingSite.address,
  };
}

function toAnswers(draft: Draft): NewDossierAnswers {
  const dosageForm = draft.dosageForm === "Other" ? draft.otherDosageForm : draft.dosageForm;
  return {
    product: { name: draft.productName.trim(), dosageForm: dosageForm.trim(), strengths: draft.strengths },
    drugSubstances: draft.substances.map((s) => ({ name: s.name.trim(), manufacturer: s.manufacturer.trim() })),
    applicant: { name: draft.applicantName.trim(), address: draft.applicantAddress.trim() },
    manufacturingSite: draft.siteSameAsApplicant
      ? { name: draft.applicantName.trim(), address: draft.applicantAddress.trim() }
      : { name: draft.siteName.trim(), address: draft.siteAddress.trim() },
    targetAuthority: draft.targetAuthority ?? ("" as "CDSCO"),
    applicationType: draft.applicationType ?? ("" as ApplicationType),
    format: "CTD",
  };
}

/** Problems that stop the user leaving a step. */
function stepErrors(step: number, draft: Draft): string[] {
  const answers = toAnswers(draft);
  switch (step) {
    case 0:
      return draft.targetAuthority ? [] : ["Choose a regulator"];
    case 1:
      return draft.applicationType ? [] : ["Choose an application type"];
    case 2:
      return issues(newDossierSchema.shape.product, answers.product);
    case 3:
      return issues(newDossierSchema.shape.drugSubstances, answers.drugSubstances);
    case 4:
      return [
        ...issues(newDossierSchema.shape.applicant, answers.applicant),
        ...issues(newDossierSchema.shape.manufacturingSite, answers.manufacturingSite),
      ];
    default:
      return issues(newDossierSchema, answers);
  }
}

function issues(schema: { safeParse(value: unknown): { success: boolean; error?: { issues: { message: string }[] } } }, value: unknown) {
  const result = schema.safeParse(value);
  return result.success ? [] : [...new Set(result.error?.issues.map((issue) => issue.message))];
}

type WizardProps =
  | { readonly mode?: "create" }
  | { readonly mode: "edit"; readonly dossierId: string; readonly initial: { inputs: NewDossierInputs; repeatKeys: RepeatKeys } };

export function NewDossierWizard(props: WizardProps = {}) {
  const editing = props.mode === "edit" ? props : null;
  const router = useRouter();
  const [step, setStep] = useState(editing ? 2 : 0);
  const [draft, setDraft] = useState<Draft>(() => (editing ? draftFrom(editing.initial.inputs, editing.initial.repeatKeys) : INITIAL));
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const [confirmLoss, setConfirmLoss] = useState(false);
  const update = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const goTo = (target: number) => {
    if (target > step) {
      const problems = stepErrors(step, draft);
      if (problems.length > 0) return setErrors(problems);
    }
    setErrors([]);
    setStep(target);
  };

  const submit = () => {
    const problems = stepErrors(STEPS.length - 1, draft);
    if (problems.length > 0) return setErrors(problems);
    startTransition(async () => {
      if (editing) {
        const result = await saveDossierEdit(editing.dossierId, editPayload(draft), confirmLoss);
        if (!result.ok) return setErrors([result.error]);
        router.push(`/dossiers/${editing.dossierId}`);
        router.refresh();
        return;
      }
      const result = await createDossier(toAnswers(draft));
      if (result?.errors.length) setErrors([...result.errors]);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Steps">
        <ol className="flex gap-2 overflow-x-auto text-sm lg:flex-col lg:gap-0.5">
          {STEPS.map((label, index) => {
            const state = index < step ? "done" : index === step ? "current" : "todo";
            return (
              <li key={label} className="shrink-0">
                <button
                  type="button"
                  onClick={() => index < step && goTo(index)}
                  disabled={index > step}
                  aria-current={state === "current" ? "step" : undefined}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-muted enabled:hover:bg-slate-50 aria-[current=step]:bg-brand-soft aria-[current=step]:font-medium aria-[current=step]:text-brand-text disabled:cursor-default"
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold ${
                      state === "todo" ? "border border-slate-300 text-muted" : "bg-brand text-white"
                    }`}
                  >
                    {state === "done" ? "✓" : index + 1}
                  </span>
                  {label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="rounded-lg border border-hairline bg-white">
        <div className="min-h-[22rem] p-6 sm:p-8">
          {step === 0 && (
            <Question
              title="Which regulator are you filing with?"
              hint={editing ? "The regulator can’t be changed after a dossier is created." : "The regulator decides Module 1 and the section template."}
            >
              <div className="grid gap-3 sm:grid-cols-2">
                {AUTHORITIES.map((authority) => (
                  <ChoiceCard
                    key={authority.id}
                    name="authority"
                    checked={draft.targetAuthority === authority.id}
                    disabled={!authority.available || (editing !== null && draft.targetAuthority !== authority.id)}
                    onChange={() => authority.id === "CDSCO" && update({ targetAuthority: "CDSCO" })}
                    title={authority.title}
                    detail={authority.detail}
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 1 && (
            <Question title="What kind of application is this?" hint="Format: ICH CTD, Modules 1–5.">
              <div className="grid gap-3">
                {(Object.keys(APPLICATION_TYPE_LABELS) as ApplicationType[]).map((type) => (
                  <ChoiceCard
                    key={type}
                    name="applicationType"
                    checked={draft.applicationType === type}
                    onChange={() => update({ applicationType: type })}
                    title={APPLICATION_TYPE_LABELS[type]}
                    detail={APPLICATION_DETAILS[type]}
                  />
                ))}
              </div>
            </Question>
          )}

          {step === 2 && (
            <Question title="Tell us about the product">
              <div className="space-y-6">
                <Field label="Product name" htmlFor="productName" hint="As it will appear on the label, e.g. Paracetamol 500 mg Tablets">
                  <input id="productName" className={INPUT} value={draft.productName} onChange={(e) => update({ productName: e.target.value })} />
                </Field>
                <fieldset>
                  <legend className="text-sm font-medium text-ink">Dosage form</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[...DOSAGE_FORMS, "Other"].map((form) => (
                      <label
                        key={form}
                        className="cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-sm text-body has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
                      >
                        <input type="radio" name="dosageForm" className="sr-only" checked={draft.dosageForm === form} onChange={() => update({ dosageForm: form })} />
                        {form}
                      </label>
                    ))}
                  </div>
                  {draft.dosageForm === "Other" && (
                    <input
                      aria-label="Other dosage form"
                      placeholder="e.g. Dispersible tablet"
                      className={`${INPUT} mt-3`}
                      value={draft.otherDosageForm}
                      onChange={(e) => update({ otherDosageForm: e.target.value })}
                    />
                  )}
                </fieldset>
                <StrengthsField draft={draft} update={update} />
              </div>
            </Question>
          )}

          {step === 3 && (
            <Question title="Which drug substances does it contain?" hint="Module 3.2.S is repeated for each substance and manufacturer.">
              <div className="space-y-3">
                {draft.substances.map((substance, index) => (
                  <div key={index} className="grid gap-3 rounded-md border border-hairline p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <Field label="Drug substance" htmlFor={`substance-${index}`}>
                      <input
                        id={`substance-${index}`}
                        className={INPUT}
                        value={substance.name}
                        onChange={(e) => update({ substances: replaceAt(draft.substances, index, { ...substance, name: e.target.value }) })}
                      />
                    </Field>
                    <Field label="API manufacturer" htmlFor={`manufacturer-${index}`}>
                      <input
                        id={`manufacturer-${index}`}
                        className={INPUT}
                        value={substance.manufacturer}
                        onChange={(e) => update({ substances: replaceAt(draft.substances, index, { ...substance, manufacturer: e.target.value }) })}
                      />
                    </Field>
                    {draft.substances.length > 1 && (
                      <button
                        type="button"
                        onClick={() => update({ substances: draft.substances.filter((_, i) => i !== index) })}
                        className="h-10 rounded-md px-3 text-sm text-muted hover:bg-slate-50 hover:text-ink"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))}
                {draft.substances.length < 5 && (
                  <button
                    type="button"
                    onClick={() => update({ substances: [...draft.substances, { name: "", manufacturer: "", key: null }] })}
                    className="text-sm font-medium text-brand-text hover:underline"
                  >
                    + Add another substance
                  </button>
                )}
              </div>
            </Question>
          )}

          {step === 4 && (
            <Question title="Who is applying, and where is it made?">
              <div className="grid gap-8 md:grid-cols-2">
                <fieldset className="space-y-4">
                  <legend className="text-sm font-semibold text-ink">Applicant</legend>
                  <Field label="Company name" htmlFor="applicantName">
                    <input id="applicantName" className={INPUT} value={draft.applicantName} onChange={(e) => update({ applicantName: e.target.value })} />
                  </Field>
                  <Field label="Address" htmlFor="applicantAddress">
                    <textarea id="applicantAddress" rows={3} className={INPUT} value={draft.applicantAddress} onChange={(e) => update({ applicantAddress: e.target.value })} />
                  </Field>
                </fieldset>
                <fieldset className="space-y-4">
                  <legend className="text-sm font-semibold text-ink">Manufacturing site</legend>
                  <label className="flex items-center gap-2 text-sm text-body">
                    <input
                      type="checkbox"
                      checked={draft.siteSameAsApplicant}
                      onChange={(e) => update({ siteSameAsApplicant: e.target.checked })}
                      className="h-4 w-4 accent-brand"
                    />
                    Same as applicant
                  </label>
                  {!draft.siteSameAsApplicant && (
                    <>
                      <Field label="Site name" htmlFor="siteName">
                        <input id="siteName" className={INPUT} value={draft.siteName} onChange={(e) => update({ siteName: e.target.value })} />
                      </Field>
                      <Field label="Address" htmlFor="siteAddress">
                        <textarea id="siteAddress" rows={3} className={INPUT} value={draft.siteAddress} onChange={(e) => update({ siteAddress: e.target.value })} />
                      </Field>
                    </>
                  )}
                </fieldset>
              </div>
            </Question>
          )}

          {step === 5 &&
            (editing ? (
              <EditReview draft={draft} dossierId={editing.dossierId} onEdit={goTo} confirmLoss={confirmLoss} onConfirmLoss={setConfirmLoss} />
            ) : (
              <Review draft={draft} onEdit={goTo} />
            ))}

          {errors.length > 0 && (
            <div role="alert" className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
              <ul className="list-inside list-disc space-y-0.5">
                {errors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline px-6 py-4 sm:px-8">
          {step === 0 || (editing && step === 2) ? (
            <Link
              href={editing ? `/dossiers/${editing.dossierId}` : DASHBOARD_PATH}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink"
            >
              Cancel
            </Link>
          ) : (
            <button type="button" onClick={() => goTo(step - 1)} className="rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-slate-50 hover:text-ink">
              Back
            </button>
          )}
          {step < STEPS.length - 1 ? (
            <button type="button" onClick={() => goTo(step + 1)} className={PRIMARY}>
              Continue
            </button>
          ) : (
            <button type="button" onClick={submit} disabled={pending} aria-busy={pending} className={PRIMARY}>
              {pending ? (editing ? "Saving…" : "Creating…") : editing ? "Save changes" : "Create dossier"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const INPUT =
  "block w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-ink placeholder:text-slate-500 focus-visible:border-brand";
const PRIMARY =
  "h-9 rounded-md bg-brand px-4 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-70";

function replaceAt<T>(items: readonly T[], index: number, value: T): T[] {
  return items.map((item, i) => (i === index ? value : item));
}

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-6">{children}</div>
    </div>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function ChoiceCard({
  name,
  checked,
  disabled = false,
  onChange,
  title,
  detail,
}: {
  name: string;
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  title: string;
  detail: string;
}) {
  return (
    <label
      className={`flex gap-3 rounded-lg border p-4 ${
        disabled
          ? "cursor-not-allowed border-hairline bg-slate-50 text-muted"
          : "cursor-pointer border-slate-300 hover:border-slate-400 has-checked:border-brand has-checked:bg-brand-soft/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
      }`}
    >
      <input type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange} className="mt-0.5 h-4 w-4 accent-brand" />
      <span>
        <span className={`block text-sm font-medium ${disabled ? "text-muted" : "text-ink"}`}>{title}</span>
        <span className="mt-0.5 block text-sm text-muted">{detail}</span>
      </span>
    </label>
  );
}

function StrengthsField({ draft, update }: { draft: Draft; update: (patch: Partial<Draft>) => void }) {
  const add = () => {
    const value = draft.strengthInput.trim();
    if (!value || draft.strengths.includes(value)) return update({ strengthInput: "" });
    update({ strengths: [...draft.strengths, value], strengthKeys: [...draft.strengthKeys, null], strengthInput: "" });
  };
  return (
    <Field label="Strengths" htmlFor="strength" hint="Module 3.2.P is repeated for each strength. Press Enter to add.">
      <div className="flex gap-2">
        <input
          id="strength"
          placeholder="e.g. 500 mg"
          className={INPUT}
          value={draft.strengthInput}
          onChange={(e) => update({ strengthInput: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" onClick={add} className="shrink-0 rounded-md border border-slate-300 px-3 text-sm font-medium text-body hover:bg-slate-50">
          Add
        </button>
      </div>
      {draft.strengths.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {draft.strengths.map((strength) => (
            <li key={strength} className="flex items-center gap-1 rounded-md bg-brand-soft py-1 pr-1 pl-2.5 text-sm text-brand-text">
              {strength}
              <button
                type="button"
                aria-label={`Remove ${strength}`}
                onClick={() => {
                  const index = draft.strengths.indexOf(strength);
                  update({
                    strengths: draft.strengths.filter((_, i) => i !== index),
                    strengthKeys: draft.strengthKeys.filter((_, i) => i !== index),
                  });
                }}
                className="rounded px-1 hover:bg-white/60"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </Field>
  );
}

function Review({ draft, onEdit }: { draft: Draft; onEdit: (step: number) => void }) {
  const answers = toAnswers(draft);
  const preview = useMemo(() => {
    try {
      const classified = classifyPlan(generateTemplateStructure(templateFor(answers.targetAuthority), answers));
      return {
        folders: classified.filter((c) => c.kind === "group").length,
        drafts: classified.filter((c) => c.kind === "draft").length,
        pdfs: classified.filter((c) => c.kind === "pdf").length,
      };
    } catch {
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(answers)]);

  const rows: [string, string, number][] = [
    ["Regulator", "India · CDSCO", 0],
    ["Application", answers.applicationType ? APPLICATION_TYPE_LABELS[answers.applicationType] : "—", 1],
    ["Product", `${answers.product.name} · ${answers.product.dosageForm} · ${answers.product.strengths.join(", ")}`, 2],
    ["Drug substances", answers.drugSubstances.map((s) => `${s.name} (${s.manufacturer})`).join("; "), 3],
    ["Applicant", answers.applicant.name, 4],
    ["Manufacturing site", answers.manufacturingSite.name, 4],
  ];

  return (
    <Question title="Review and create">
      <dl className="divide-y divide-hairline rounded-md border border-hairline">
        {rows.map(([label, value, target]) => (
          <div key={label} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-3">
            <dt className="w-40 shrink-0 text-sm text-muted">{label}</dt>
            <dd className="min-w-0 flex-1 text-sm text-ink">{value}</dd>
            <dd>
              <button type="button" onClick={() => onEdit(target)} className="text-sm font-medium text-brand-text hover:underline">
                Edit<span className="sr-only"> {label}</span>
              </button>
            </dd>
          </div>
        ))}
      </dl>
      {preview && (
        <p className="mt-4 rounded-md bg-brand-soft px-4 py-3 text-sm text-brand-text">
          Dossiq will lay out the CTD structure with {preview.folders} folders, {preview.drafts} documents to draft and{" "}
          {preview.pdfs} PDF sections.
        </p>
      )}
    </Question>
  );
}

function editPayload(draft: Draft) {
  return {
    ...toAnswers(draft),
    drugSubstanceKeys: draft.substances.map((substance) => substance.key),
    strengthKeys: draft.strengthKeys,
  };
}

function EditReview({
  draft,
  dossierId,
  onEdit,
  confirmLoss,
  onConfirmLoss,
}: {
  draft: Draft;
  dossierId: string;
  onEdit: (step: number) => void;
  confirmLoss: boolean;
  onConfirmLoss: (value: boolean) => void;
}) {
  const [impact, setImpact] = useState<EditImpact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const payload = JSON.stringify(editPayload(draft));

  useEffect(() => {
    let cancelled = false;
    previewDossierEdit(dossierId, JSON.parse(payload)).then((result) => {
      if (cancelled) return;
      if (result.ok) setImpact(result.impact);
      else setError(result.error);
    });
    return () => {
      cancelled = true;
    };
  }, [dossierId, payload]);

  const answers = toAnswers(draft);
  const withWork = impact?.removed.filter((section) => section.hasContent) ?? [];
  const rows: [string, string, number][] = [
    ["Application", answers.applicationType ? APPLICATION_TYPE_LABELS[answers.applicationType] : "—", 1],
    ["Product", `${answers.product.name} · ${answers.product.dosageForm} · ${answers.product.strengths.join(", ")}`, 2],
    ["Drug substances", answers.drugSubstances.map((s) => `${s.name} (${s.manufacturer})`).join("; "), 3],
    ["Applicant", answers.applicant.name, 4],
    ["Manufacturing site", answers.manufacturingSite.name, 4],
  ];

  return (
    <Question title="Review your changes">
      <dl className="divide-y divide-hairline rounded-md border border-hairline">
        {rows.map(([label, value, target]) => (
          <div key={label} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-4 py-3">
            <dt className="w-40 shrink-0 text-sm text-muted">{label}</dt>
            <dd className="min-w-0 flex-1 text-sm text-ink">{value}</dd>
            <dd>
              <button type="button" onClick={() => onEdit(target)} className="text-sm font-medium text-brand-text hover:underline">
                Edit<span className="sr-only"> {label}</span>
              </button>
            </dd>
          </div>
        ))}
      </dl>

      <div aria-live="polite" className="mt-4">
        {error && <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        {!impact && !error && <p className="text-sm text-muted">Checking what changes…</p>}
        {impact && (
          <div className="space-y-3">
            <p className="rounded-md bg-brand-soft px-4 py-3 text-sm text-brand-text">
              {impact.added === 0 && impact.removed.length === 0
                ? "The CTD structure stays the same; section titles update to the new details."
                : `${impact.added} sections will be added and ${impact.removed.length} removed.`}
              {impact.refreshed > 0 && ` ${impact.refreshed} documents nobody has edited yet will be updated with the new details.`}
            </p>
            {withWork.length > 0 && (
              <div className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
                <p className="font-semibold">These sections contain work and will be deleted:</p>
                <ul className="mt-2 list-inside list-disc space-y-0.5">
                  {withWork.map((section) => (
                    <li key={section.sectionId}>
                      {section.code} {section.title}
                    </li>
                  ))}
                </ul>
                <label className="mt-3 flex items-start gap-2">
                  <input type="checkbox" checked={confirmLoss} onChange={(e) => onConfirmLoss(e.target.checked)} className="mt-0.5 h-4 w-4 accent-red-700" />
                  I understand these sections and their documents will be permanently deleted.
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </Question>
  );
}
