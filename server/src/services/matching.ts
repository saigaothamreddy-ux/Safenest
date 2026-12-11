import type {
  AbuseType,
  ProfessionalCategory,
  ProfessionalProfile,
  SupportNeed,
  SupportRequest,
} from "../db/types.js";

export interface MatchRecommendation {
  professional: ProfessionalProfile;
  score: number;
  reasons: string[];
  recommended_role_priority: "primary" | "secondary";
}

const SUPPORT_TO_CATEGORY: Record<SupportNeed, ProfessionalCategory[]> = {
  emergency_assistance: ["social_worker", "ngo_representative", "doctor"],
  legal_advice: ["lawyer"],
  counselling: ["counsellor", "social_worker"],
  medical_assistance: ["doctor"],
  shelter: ["shelter_representative", "ngo_representative", "social_worker"],
  social_worker: ["social_worker", "ngo_representative"],
  digital_safety: ["lawyer", "social_worker", "counsellor"],
  general_guidance: ["social_worker", "ngo_representative", "counsellor"],
};

const ABUSE_TO_CATEGORIES: Record<AbuseType, ProfessionalCategory[]> = {
  physical_violence: ["doctor", "shelter_representative", "lawyer", "social_worker"],
  sexual_abuse: ["doctor", "counsellor", "lawyer"],
  emotional_abuse: ["counsellor", "social_worker"],
  psychological_abuse: ["counsellor", "social_worker"],
  financial_abuse: ["lawyer", "social_worker", "ngo_representative"],
  technology_facilitated_abuse: ["lawyer", "social_worker", "counsellor"],
  child_abuse: ["social_worker", "counsellor", "lawyer", "doctor"],
  elder_abuse_or_neglect: ["social_worker", "doctor", "lawyer"],
  other_concerns: ["social_worker", "counsellor", "ngo_representative"],
};

export function deriveSuggestedCategories(
  abuseTypes: AbuseType[],
  supportNeeds: SupportNeed[]
): { primary: ProfessionalCategory[]; secondary: ProfessionalCategory[] } {
  const primarySet = new Set<ProfessionalCategory>();
  const secondarySet = new Set<ProfessionalCategory>();

  for (const need of supportNeeds) {
    const cats = SUPPORT_TO_CATEGORY[need] || [];
    cats.forEach((c, i) => (i === 0 ? primarySet.add(c) : secondarySet.add(c)));
  }
  for (const abuse of abuseTypes) {
    const cats = ABUSE_TO_CATEGORIES[abuse] || [];
    cats.forEach((c, i) => (i === 0 ? primarySet.add(c) : secondarySet.add(c)));
  }

  for (const c of primarySet) secondarySet.delete(c);
  return {
    primary: Array.from(primarySet),
    secondary: Array.from(secondarySet),
  };
}

/**
 * Deterministic, explainable professional matching engine.
 * Strictly requires verification_status === 'verified'.
 * Never uses AI to make safeguarding or truth determinations.
 */
export function matchProfessionals(
  request: SupportRequest,
  candidates: ProfessionalProfile[],
  excludeProfessionalIds: Set<string> = new Set()
): MatchRecommendation[] {
  const { primary, secondary } = deriveSuggestedCategories(
    request.abuse_types,
    request.support_needed
  );
  const reqDistrict = request.district.trim().toLowerCase();
  const reqLang = request.preferred_language.toLowerCase();

  const results: MatchRecommendation[] = [];

  for (const prof of candidates) {
    if (prof.verification_status !== "verified") continue;
    if (excludeProfessionalIds.has(prof.id)) continue;

    let score = 0;
    const reasons: string[] = [];

    const isPrimary = primary.includes(prof.category);
    const isSecondary = secondary.includes(prof.category);
    if (isPrimary) {
      score += 40;
      reasons.push(`Primary category match (${prof.category.replace("_", " ")})`);
    } else if (isSecondary) {
      score += 24;
      reasons.push(`Supporting category match (${prof.category.replace("_", " ")})`);
    } else {
      continue;
    }

    // Specialization overlap with abuse types
    const specOverlap = request.abuse_types.filter((a) =>
      prof.specializations.includes(a)
    );
    if (specOverlap.length > 0) {
      score += Math.min(20, specOverlap.length * 10);
      reasons.push(
        `Specialized in ${specOverlap.map((s) => s.replace(/_/g, " ")).join(", ")}`
      );
    }

    // Geographic district match
    const distMatch = prof.service_districts.some(
      (d) =>
        d.toLowerCase() === reqDistrict ||
        d.toLowerCase() === "all india" ||
        d.toLowerCase().includes(reqDistrict) ||
        reqDistrict.includes(d.toLowerCase())
    );
    if (distMatch) {
      score += 20;
      reasons.push(`Serves ${request.district}`);
    }

    // Language match
    if (prof.languages.map((l) => l.toLowerCase()).includes(reqLang)) {
      score += 12;
      reasons.push(`Speaks ${reqLang === "hi" ? "Hindi" : "English"}`);
    }

    // Availability
    if (prof.availability_status === "available") {
      score += 10;
      reasons.push("Currently available");
    } else if (prof.availability_status === "limited") {
      score += 4;
      reasons.push("Limited availability");
    } else {
      score -= 25;
      reasons.push("Currently marked unavailable");
    }

    // Experience bonus
    if (prof.experience_years >= 5) {
      score += 5;
      reasons.push(`${prof.experience_years} yrs verified experience`);
    }

    if (score > 0) {
      results.push({
        professional: prof,
        score: Math.min(100, score),
        reasons,
        recommended_role_priority: isPrimary ? "primary" : "secondary",
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}
