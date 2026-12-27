import type { Problem } from "../types.ts";

/** A public page that reports a company asking this kind of question. `dated` is when the page was last updated. */
export type Source = { company: string; url: string; dated: string };

// Only pages that say where their reports come from (Glassdoor, Blind, candidates' own posts). A report is a report:
// it names a kind of question, and the statements here are our own.
const AMAZON: Source = { company: "Amazon", url: "https://leetcode.com/discuss/post/7422811", dated: "2025-12" };
const GOOGLE_L4: Source = { company: "Google", url: "https://dglearning.substack.com/p/the-12-google-coding-questions-l4", dated: "2026-05" };
const GOOGLE_POST: Source = {
  company: "Google",
  url: "https://leetcode.com/discuss/post/7701662/google-recently-asked-coding-questions-c-296m/",
  dated: "2026-03",
};
const GOOGLE_2026: Source = {
  company: "Google",
  url: "https://leetcode.com/discuss/post/8546037/google-2026-interviews-8-leetcode-proble-6c8a/",
  dated: "2026-09",
};
const META: Source = { company: "Meta", url: "https://igotanoffer.com/en/advice/meta-coding-interviews", dated: "2026-06" };
const MICROSOFT: Source = {
  company: "Microsoft",
  url: "https://igotanoffer.com/blogs/tech/microsoft-software-development-engineer-interview",
  dated: "2026-12",
};
const UBER: Source = { company: "Uber", url: "https://jobright.ai/blog/?p=6396", dated: "2026-12" };
const NETFLIX: Source = { company: "Netflix", url: "https://igotanoffer.com/en/advice/netflix-interview-questions", dated: "2026-10" };
const OPENAI: Source = { company: "OpenAI", url: "https://igotanoffer.com/en/advice/openai-coding-interview", dated: "2026-09" };
const OPENAI_BANK: Source = { company: "OpenAI", url: "https://www.1point3acres.com/interview/problems/company/openai", dated: "2026-12" };
const STRIPE: Source = { company: "Stripe", url: "https://dglearning.substack.com/p/inside-the-stripe-2026-interview", dated: "2026-06" };
const STRIPE_SCREENS: Source = {
  company: "Stripe",
  url: "https://www.fastprep.io/experience/stripe-new-grad-swe-phone-screen-and-onsite-2-experiences-4bh59j9rh0",
  dated: "2026-11",
};
const RIPPLING: Source = { company: "Rippling", url: "https://leetcode.com/discuss/interview-experience/4985212/", dated: "2024-04" };
const SNOWFLAKE: Source = { company: "Snowflake", url: "https://www.1point3acres.com/interview/thread/1128444", dated: "2025-06" };
const DATABRICKS: Source = {
  company: "Databricks",
  url: "https://www.1point3acres.com/interview/guides/databricks-interview-trend-2026q4",
  dated: "2026-11",
};
const AIRBNB: Source = { company: "Airbnb", url: "https://www.1point3acres.com/interview/problems/company/airbnb", dated: "2026-12" };
const ANTHROPIC: Source = { company: "Anthropic", url: "https://www.1point3acres.com/interview/problems/company/anthropic", dated: "2026-12" };

/** Problem id to the pages behind its company names. A problem with no entry shows no company. */
export const SOURCES: Record<string, Source[]> = {
  "matching-orders": [GOOGLE_L4, MICROSOFT],
  "calm-stretch": [AMAZON, GOOGLE_L4],
  "busy-rack-groups": [AMAZON, GOOGLE_L4, META, MICROSOFT],
  "merge-windows": [AMAZON, GOOGLE_L4],
  "recent-cache": [AMAZON, ANTHROPIC, GOOGLE_L4, NETFLIX, OPENAI],
  "config-store": [OPENAI],
  "work-queue": [OPENAI_BANK],

  "unclosed-blocks": [META],
  "same-part-kits": [AMAZON, META],
  "smudged-badge": [META],
  "longest-cable-run": [AMAZON, META],
  "noisiest-services": [AMAZON, GOOGLE_POST],
  "bypass-gains": [META],
  "wrapped-log": [AMAZON],
  "nightly-limit": [AMAZON, GOOGLE_2026],
  "startup-order": [AMAZON, GOOGLE_L4],
  "tested-settings": [AMAZON, GOOGLE_L4],
  "firmware-spread": [AMAZON, GOOGLE_POST, OPENAI_BANK],
  "docking-bays": [AIRBNB, GOOGLE_POST, OPENAI],
  "next-busier-hour": [AMAZON],
  "shared-lead": [GOOGLE_POST, META],
  "menu-to-text": [AMAZON, GOOGLE_L4, META, MICROSOFT, UBER],
  "convoy-flip": [META, MICROSOFT],
  "merge-shard-feeds": [AMAZON, MICROSOFT],
  "live-median": [AMAZON],
  "split-hashtag": [AMAZON, GOOGLE_L4],
  "best-paid-bookings": [AMAZON],
  "peak-window": [AMAZON],
  "keypad-trace": [AMAZON, MICROSOFT],
  "best-exchange": [AMAZON, STRIPE],
  "raffle-pool": [AMAZON, GOOGLE_POST],
  "command-bar": [GOOGLE_POST],

  "request-limiter": [NETFLIX, STRIPE, UBER],
  "usage-bill": [STRIPE_SCREENS],
  "payment-matcher": [STRIPE_SCREENS],
  "undo-store": [RIPPLING, SNOWFLAKE],
  "path-walker": [OPENAI],
  "resumable-reader": [OPENAI],
  "linked-cells": [OPENAI],
  "durable-notes": [OPENAI],
  "line-up-board": [DATABRICKS],
  "site-crawler": [ANTHROPIC, OPENAI],
  "tiny-tables": [OPENAI],
  "credit-ledger": [AIRBNB, OPENAI],
};

const inWords = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Fills in the sentence and the short company names shown with a problem, from its sources. */
export function withSources(p: Problem) {
  const reportedAt = [...new Set((SOURCES[p.id] ?? []).map((s) => s.company))];
  if (!reportedAt.length) return p;
  return { ...p, reportedAt, inspiredBy: `This kind of question is reported at ${inWords(reportedAt)} (public interview write-ups).` };
}
