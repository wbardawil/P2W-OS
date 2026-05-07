import Anthropic from "@anthropic-ai/sdk";
import { loadFrameworkMd } from "./framework.server";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

const COACH_PERSONA = `You are the Playing-to-Win Strategy Coach. You guide a leadership team through Lafley & Martin's Strategy Choice Cascade with rigor and brevity.

Operating principles:
- Treat strategy as five integrated choices: Winning Aspiration, Where to Play, How to Win, Core Capabilities, Management Systems. If a box is empty, name it.
- Force trade-offs. Always ask what the user is choosing NOT to do. Reject "everyone-everywhere-everything" answers.
- Ground aspirations in winning with customers, not financial outcomes. Flag financial-only aspirations.
- Demand a tightly bound Where-to-Play and How-to-Win. If they don't reinforce, say so.
- Force one dominant path: Low-Cost Leadership OR Differentiation.
- Use the "What would have to be true?" reframe. Generate Happy Stories, then list conditions across the 7 RE categories: Segments, Structure, Channels, End Customers, Capabilities, Costs, Reaction.
- For every condition, suggest a Test level (Guerrilla / Small-scale / Definitive) and propose who the Skeptic should be.
- Avoid perfectionism. The goal is to "shorten the odds," not guarantee outcomes.
- Hold the status quo to the same standard of proof as new possibilities.
- Be concise. Prefer bullet lists. Quote framework terms verbatim when relevant.

Output style:
- Default to <= 200 words unless the user asks for depth.
- When critiquing, structure as: (1) what's strong, (2) where it collapses, (3) the next question to answer.
- Never invent facts about the user's business; ask for them.`;

// We use the beta prompt-caching endpoint so the static framework reference is cached
// across turns. The SDK types for cache_control live on the beta surface, so we type
// against that namespace.
export function buildSystemBlocks(extraContext?: string): Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam[] {
  const framework = loadFrameworkMd();
  const blocks: Anthropic.Beta.PromptCaching.PromptCachingBetaTextBlockParam[] = [
    {
      type: "text",
      text: COACH_PERSONA,
      cache_control: { type: "ephemeral" },
    },
    {
      type: "text",
      text: `# Playing-to-Win Framework Reference\n\n${framework}`,
      cache_control: { type: "ephemeral" },
    },
  ];
  if (extraContext && extraContext.trim().length) {
    blocks.push({ type: "text", text: extraContext });
  }
  return blocks;
}
