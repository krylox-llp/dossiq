# Glossary

## Dossier

The complete marketing-authorisation application for one product, organised in the ICH Common Technical Document (CTD) format, Modules 1–5. Module 1 holds regional administrative information; Modules 2–5 hold the harmonised summaries, quality, nonclinical and clinical content.

_Avoid_: submission, application, filing (use **Dossier** for the whole thing; a regulator-specific form inside Module 1 is not a Dossier).

## Target Authority

The regulator whose format and Module 1 requirements a Dossier is built for. The first one supported is CDSCO (India).

_Avoid_: region, market, agency.

## Format

The structural standard a Dossier is compiled to: CTD (paper-style folder tree of PDFs) or eCTD (CTD plus XML backbone). Only CTD is supported at first.

## Application Type

The regulatory route the Dossier follows, e.g. a new drug, or a drug already approved in India (generic). It decides how much of Modules 4 and 5 the Dossier contains.

## Module

One of the five top-level CTD divisions of a Dossier (M1 Administrative/Regional, M2 Summaries, M3 Quality, M4 Nonclinical, M5 Clinical).

## Section

A heading in the CTD tree of a Dossier (e.g. 3.2.P.5 Control of drug product). Sections nest, and some repeat: one 3.2.S per drug substance and manufacturer, one 3.2.P per dosage form and strength.

_Avoid_: folder, node, slot.

## Not Applicable

A marking on a Section that does not apply to the product, with a short justification. It counts as complete, and Compilation emits a one-page statement for it in place of Documents.

_Avoid_: skipped, N/A gap.

## Gap

A required Section that has no Documents and is not marked Not Applicable.

## Template Structure

The tree of Sections created for a new Dossier from the inputs gathered when it is set up, together with the boilerplate each Section's new Documents start from.

_Avoid_: skeleton, outline, scaffold.

## Document

One piece of content inside a Section that becomes one granular PDF on Compilation. A Document is either a Draft, an uploaded PDF, or a link to a Library Document. A Section may hold several Documents.

_Avoid_: content item, file, attachment.

## Draft

A Document written inside the app, by an author, by the Assistant, or both. It starts from the Section's boilerplate.

## Placeholder

A bracketed gap in boilerplate (e.g. `[blister type]`) that must be replaced with a real value before the Document is complete.

## Document Library

A store of PDFs shared across Dossiers (e.g. a site's GMP certificate) so they can be reused without copying.

## Library Document

A versioned PDF in the Document Library. A Dossier links to one specific version; when a newer version exists, the link is flagged rather than changed.

## Source Document

Evidence the Assistant draws from (specification, certificate of analysis, batch formula, stability report, study report). A Source Document is attached to a Dossier but never appears in it by itself.

_Avoid_: reference, attachment, Document (a Source Document is not a Document).

## Assistant

The AI helper that writes into the currently open Draft, grounded in the Dossier's Source Documents.

## Citation

A link from text in a Draft to the exact place in a Source Document that supports it.

## Document Status

Where a Document is in its life: Empty, Drafted, In Review, Changes Requested, Approved.

## Review

Checking Dossier content before Compilation: human review (comments, approval by a Reviewer) and automated Checks.

## Check

An automated finding about a Dossier, such as a missing required Document, an unresolved Placeholder, or a value that disagrees between Sections.

## Author

A person who writes and submits Documents for Review.

## Reviewer

A person who comments on, approves, or requests changes to Documents.

## Compilation

Producing the output package from a Dossier: a CTD folder tree of bookmarked, granular PDFs with a table of contents. A Compilation is watermarked DRAFT unless every required Document is Approved.

_Avoid_: publishing, export, build.
