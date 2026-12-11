import { env, integrationStatus } from "../config/env.js";
import type { AbuseType, SupportNeed } from "../db/types.js";

export interface AiCategorizationResult {
  configured: boolean;
  provider: string;
  mode: "ai_assisted" | "rule_based_fallback_unconfigured";
  suggested_abuse_types: AbuseType[];
  suggested_support_needs: SupportNeed[];
  resource_summary: string;
  disclaimer: string;
}

const GUARDRAIL_DISCLAIMER =
  "Assistant-only guidance: This helper only suggests support categories and general information. It does not diagnose abuse, judge credibility, contact authorities, or replace a trained human coordinator or professional. You can always connect directly with a human coordinator.";

function keywordSuggest(text: string): {
  abuse: AbuseType[];
  needs: SupportNeed[];
  summary: string;
} {
  const lower = text.toLowerCase();
  const abuse = new Set<AbuseType>();
  const needs = new Set<SupportNeed>();

  if (/(hit|beat|slap|injur|hurt|assault|weapon|strangl|force)/.test(lower)) {
    abuse.add("physical_violence");
    needs.add("emergency_assistance");
    needs.add("medical_assistance");
  }
  if (/(sexual|consent|coerce|molest)/.test(lower)) {
    abuse.add("sexual_abuse");
    needs.add("medical_assistance");
    needs.add("counselling");
    needs.add("legal_advice");
  }
  if (/(insult|humiliat|threat|isolat|control|scream|mock|fear)/.test(lower)) {
    abuse.add("emotional_abuse");
    needs.add("counselling");
  }
  if (/(money|salary|bank|debt|income|financ|job|account block|dowry)/.test(lower)) {
    abuse.add("financial_abuse");
    needs.add("legal_advice");
    needs.add("social_worker");
  }
  if (/(phone|password|otp|track|photo|message|whatsapp|cyber|hack|spy|social media)/.test(lower)) {
    abuse.add("technology_facilitated_abuse");
    needs.add("digital_safety");
    needs.add("legal_advice");
  }
  if (/(child|kid|son|daughter|minor|student|school)/.test(lower)) {
    abuse.add("child_abuse");
    needs.add("social_worker");
  }
  if (/(elder|parent|mother|father|senior|grandparent|pension|neglect)/.test(lower)) {
    abuse.add("elder_abuse_or_neglect");
    needs.add("social_worker");
    needs.add("medical_assistance");
  }
  if (/(shelter|leave home|nowhere to go|unsafe house|stay)/.test(lower)) {
    needs.add("shelter");
  }
  if (/(lawyer|court|divorce|protection order|legal|police)/.test(lower)) {
    needs.add("legal_advice");
  }
  if (needs.size === 0) needs.add("general_guidance");
  if (abuse.size === 0) abuse.add("other_concerns");

  const summary =
    "Based on the keywords entered, a human coordinator can help connect you with the suggested support categories and verified Indian helplines (112 Emergency, 181 Women's Helpline, 1098 Child Helpline, 1930 Cybercrime, 15100 Legal Aid).";

  return {
    abuse: Array.from(abuse),
    needs: Array.from(needs),
    summary,
  };
}

/**
 * Optional AI-assisted request categorization.
 * Strictly obeys Section 15 restrictions: never diagnoses, never judges truth,
 * never closes cases, never auto-contacts authorities, clearly flags unconfigured mode.
 */
export async function categorizeSupportText(
  description: string,
  language: "en" | "hi" = "en"
): Promise<AiCategorizationResult> {
  const baseline = keywordSuggest(description);

  if (!integrationStatus.aiConfigured) {
    return {
      configured: false,
      provider: "none",
      mode: "rule_based_fallback_unconfigured",
      suggested_abuse_types: baseline.abuse,
      suggested_support_needs: baseline.needs,
      resource_summary:
        "AI provider is not configured (set AI_PROVIDER and GEMINI_API_KEY or OPENAI_API_KEY in .env). Showing transparent keyword-based category suggestions only.",
      disclaimer: GUARDRAIL_DISCLAIMER,
    };
  }

  try {
    const systemPrompt = `You are a strictly bounded triage-category assistant for SAFENEST, a family violence assistance platform in India.
NEVER diagnose abuse, NEVER assess truthfulness, NEVER give definitive legal or medical advice, NEVER suggest contacting family/abusers.
Return ONLY valid JSON with keys:
- suggested_abuse_types: array from ["physical_violence","sexual_abuse","emotional_abuse","psychological_abuse","financial_abuse","technology_facilitated_abuse","child_abuse","elder_abuse_or_neglect","other_concerns"]
- suggested_support_needs: array from ["emergency_assistance","legal_advice","counselling","medical_assistance","shelter","social_worker","digital_safety","general_guidance"]
- resource_summary: calm 2-sentence educational resource summary in ${language === "hi" ? "Hindi" : "English"}.`;

    if (env.AI_PROVIDER === "gemini" && env.GEMINI_API_KEY) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${systemPrompt}\n\nUser input: ${description.slice(0, 1000)}` }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
          }),
        }
      );
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            configured: true,
            provider: "gemini",
            mode: "ai_assisted",
            suggested_abuse_types: Array.isArray(parsed.suggested_abuse_types)
              ? parsed.suggested_abuse_types
              : baseline.abuse,
            suggested_support_needs: Array.isArray(parsed.suggested_support_needs)
              ? parsed.suggested_support_needs
              : baseline.needs,
            resource_summary:
              typeof parsed.resource_summary === "string"
                ? parsed.resource_summary
                : baseline.summary,
            disclaimer: GUARDRAIL_DISCLAIMER,
          };
        }
      }
    }

    if (env.AI_PROVIDER === "openai" && env.OPENAI_API_KEY) {
      const resp = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: description.slice(0, 1000) },
          ],
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = data.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            configured: true,
            provider: "openai",
            mode: "ai_assisted",
            suggested_abuse_types: Array.isArray(parsed.suggested_abuse_types)
              ? parsed.suggested_abuse_types
              : baseline.abuse,
            suggested_support_needs: Array.isArray(parsed.suggested_support_needs)
              ? parsed.suggested_support_needs
              : baseline.needs,
            resource_summary:
              typeof parsed.resource_summary === "string"
                ? parsed.resource_summary
                : baseline.summary,
            disclaimer: GUARDRAIL_DISCLAIMER,
          };
        }
      }
    }
  } catch {
    // Fall back transparently without exposing errors or raw user text
  }

  return {
    configured: false,
    provider: env.AI_PROVIDER,
    mode: "rule_based_fallback_unconfigured",
    suggested_abuse_types: baseline.abuse,
    suggested_support_needs: baseline.needs,
    resource_summary: baseline.summary,
    disclaimer: GUARDRAIL_DISCLAIMER,
  };
}
