import type { Assistant, AssistantRequest } from "@/application/ports";

/**
 * Canned, template-based replies so the Assistant flow works without an AI
 * provider. Replace with a Claude-backed Assistant behind the same port.
 */

interface Recipe {
  readonly matches: RegExp;
  readonly reply: (request: AssistantRequest) => string;
}

const RECIPES: readonly Recipe[] = [
  {
    matches: /packag|blister|carton|container/i,
    reply: ({ productName }) =>
      `${productName} are packed in [blister type] blisters of [n] tablets in a printed carton with a patient information leaflet. Container closure details are given in 3.2.P.7.`,
  },
  {
    matches: /stabil|shelf/i,
    reply: ({ productName }) =>
      `Stability studies on [n] batches of ${productName} were conducted under long-term ([25 °C / 60% RH]) and accelerated ([40 °C / 75% RH]) conditions in accordance with ICH Q1A(R2). Based on the data, a shelf life of [n] months is proposed when stored [storage condition].`,
  },
  {
    matches: /specif|test|assay|dissol/i,
    reply: ({ productName }) =>
      `The release and shelf-life specification for ${productName} includes description, identification ([method]), assay ([limits]), dissolution ([Q value] in [time]), related substances ([limits]) and uniformity of dosage units, tested according to [pharmacopoeia].`,
  },
  {
    matches: /summar|shorten|concise/i,
    reply: ({ sectionCode, sectionTitle }) =>
      `In summary, section ${sectionCode} (${sectionTitle}) demonstrates that [key conclusion], supported by [evidence reference].`,
  },
];

function fallback({ productName, sectionCode, sectionTitle }: AssistantRequest): string {
  return `This section (${sectionCode} ${sectionTitle}) describes [subject] for ${productName}. [Supporting detail, with reference to the relevant study or batch record.]`;
}

export class StubAssistant implements Assistant {
  async reply(request: AssistantRequest): Promise<string> {
    const recipe = RECIPES.find((candidate) => candidate.matches.test(request.prompt));
    return (recipe?.reply ?? fallback)(request);
  }
}
