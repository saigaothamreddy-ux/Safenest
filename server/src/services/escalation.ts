import type {
  AbuseType,
  ScenarioCode,
  SupportNeed,
  UrgencyLevel,
} from "../db/types.js";

export interface ScenarioPlaybook {
  code: ScenarioCode;
  title: string;
  restrictedSafeguarding: boolean;
  immediateActions: string[];
  recommendedServices: string[];
  helplineNumbers: string[];
  safeguardingNotice: string;
}

export const SCENARIO_PLAYBOOKS: Record<ScenarioCode, ScenarioPlaybook> = {
  A: {
    code: "A",
    title: "Physical or Sexual Violence",
    restrictedSafeguarding: false,
    immediateActions: [
      "If in immediate physical danger, call 112 (Emergency) or move to a safer place first.",
      "Prioritize urgent medical evaluation and documentation of injuries.",
      "Human coordinator notified for priority medical, legal, and shelter routing.",
    ],
    recommendedServices: ["Emergency Services (112)", "Medical Assistance", "Shelter / One Stop Centre", "Legal Aid"],
    helplineNumbers: ["112", "181"],
    safeguardingNotice:
      "SAFENEST does not dispatch police or ambulances. In immediate danger, call 112 directly.",
  },
  B: {
    code: "B",
    title: "Emotional & Psychological Abuse",
    restrictedSafeguarding: false,
    immediateActions: [
      "Private communication preferences honoured; discreet notification copy enabled.",
      "Matched with a verified licensed counsellor or trauma-informed social worker.",
      "Access educational guides on recognizing emotional manipulation and setting safe boundaries.",
    ],
    recommendedServices: ["Licensed Counselling", "Safety Planning", "Tele-MANAS (14416)"],
    helplineNumbers: ["181", "14416"],
    safeguardingNotice:
      "Harmful behaviour does not have to leave physical marks to deserve real professional care.",
  },
  C: {
    code: "C",
    title: "Financial Abuse & Economic Control",
    restrictedSafeguarding: false,
    immediateActions: [
      "Prioritize verified legal-aid lawyer referral (PWDVA & maintenance rights).",
      "Review safe record-keeping for bank accounts, Aadhaar/PAN, and income documents.",
      "Optional social worker referral for financial independence and shelter planning.",
    ],
    recommendedServices: ["Verified Legal-Aid Lawyer", "NALSA (15100)", "Social Worker"],
    helplineNumbers: ["15100", "181"],
    safeguardingNotice:
      "Gather financial copies only when doing so will not increase personal risk.",
  },
  D: {
    code: "D",
    title: "Technology-Facilitated Abuse",
    restrictedSafeguarding: false,
    immediateActions: [
      "Use a safer device if your current phone or account may be monitored.",
      "Review passwords, two-factor authentication (2FA), shared cloud logins, and location sharing.",
      "Report cyber harassment, impersonation, or financial scams via 1930 or cybercrime.gov.in.",
    ],
    recommendedServices: ["Digital Safety Checklist", "Cybercrime Helpline (1930)", "Legal Support"],
    helplineNumbers: ["1930", "181", "15100"],
    safeguardingNotice:
      "Never share OTPs or banking PINs. Preserve threatening messages safely before blocking if safe.",
  },
  E: {
    code: "E",
    title: "Child Experiencing Abuse (Restricted Safeguarding)",
    restrictedSafeguarding: true,
    immediateActions: [
      "Contact Child Helpline 1098 (24x7) or Emergency 112 immediately if a child is at immediate risk.",
      "Case flagged for statutory child-protection safeguarding review with restricted access.",
      "Coordinator will coordinate with verified child-protection specialists and statutory bodies.",
    ],
    recommendedServices: ["Child Helpline (1098)", "Statutory Child Protection / CWC", "Child Counsellor"],
    helplineNumbers: ["1098", "112"],
    safeguardingNotice:
      "Child safeguarding cases have restricted access and may involve statutory reporting duties under Indian law (POCSO / JJ Act).",
  },
  F: {
    code: "F",
    title: "Elder Abuse or Neglect",
    restrictedSafeguarding: false,
    immediateActions: [
      "Connect with Elder Line 14567 for immediate senior-citizen guidance and rescue info.",
      "Assign social worker and medical assessment referral.",
      "Provide legal support regarding senior-citizen maintenance and property protection.",
    ],
    recommendedServices: ["Elder Line (14567)", "Social Worker", "Medical Assessment", "Legal Aid"],
    helplineNumbers: ["14567", "112", "15100"],
    safeguardingNotice:
      "Senior citizens are protected under the Maintenance and Welfare of Parents and Senior Citizens Act.",
  },
  G: {
    code: "G",
    title: "Anonymous Enquiry / Hesitation to Approach Authorities",
    restrictedSafeguarding: false,
    immediateActions: [
      "Anonymous enquiry accepted with private case reference and access PIN.",
      "Human coordinator explains legal, medical, and counselling options without pressure.",
      "SAFENEST never automatically contacts police, family members, or alleged abusers.",
    ],
    recommendedServices: ["Human Support Coordinator", "Confidential Options Guidance", "Safety Planning"],
    helplineNumbers: ["181", "15100"],
    safeguardingNotice:
      "You stay in control of every next step; no referral proceeds without your consent (subject to statutory child/imminent-harm limits).",
  },
  H: {
    code: "H",
    title: "Unsafe Living Environment & Shelter Need",
    restrictedSafeguarding: false,
    immediateActions: [
      "Explore verified Sakhi One Stop Centres and transit shelters in your district.",
      "Coordinator verifies bed availability and safe intake before sharing confidential shelter addresses.",
      "Coordinate social worker, medical, and legal-aid referrals together.",
    ],
    recommendedServices: ["Verified Shelter / One Stop Centre", "Social Worker", "Legal & Medical Aid"],
    helplineNumbers: ["181", "112"],
    safeguardingNotice:
      "Exact residential shelter addresses are shared privately only after safe coordinator screening.",
  },
  I: {
    code: "I",
    title: "Third-Party Concern (Friend, Relative, or Neighbour)",
    restrictedSafeguarding: false,
    immediateActions: [
      "Recorded whether concern is firsthand observation or suspected.",
      "Do not confront the alleged abuser if doing so could increase danger to the person affected.",
      "Coordinator conducts safe third-party safeguarding review and shares safe support guidance.",
    ],
    recommendedServices: ["Coordinator Safeguarding Review", "Safe Bystander Guidance", "112 / 181 / 1098"],
    helplineNumbers: ["112", "181", "1098"],
    safeguardingNotice:
      "Listen without judgment and avoid pressuring the person to disclose more than they feel safe sharing.",
  },
  J: {
    code: "J",
    title: "Unresponsive Referral Escalation",
    restrictedSafeguarding: false,
    immediateActions: [
      "Coordinator alerted immediately to overdue or declined professional referral.",
      "System recommends next eligible verified professional in the matching queue.",
      "Supervisor notified and verified 24x7 alternative helplines displayed to user.",
    ],
    recommendedServices: ["Supervisor Review", "Alternative Verified Professional", "24x7 National Helplines"],
    helplineNumbers: ["112", "181", "1098", "15100"],
    safeguardingNotice:
      "A referral is never marked confirmed until the receiving professional or partner has explicitly accepted it.",
  },
};

export function classifyScenario(input: {
  abuse_types: AbuseType[];
  support_needed: SupportNeed[];
  urgency: UrgencyLevel;
  is_anonymous: boolean;
  is_third_party_report: boolean;
}): { scenario: ScenarioCode; primaryCategory: string; restrictedSafeguarding: boolean } {
  if (input.abuse_types.includes("child_abuse")) {
    return { scenario: "E", primaryCategory: "child_protection", restrictedSafeguarding: true };
  }
  if (input.is_third_party_report) {
    return { scenario: "I", primaryCategory: "third_party_safeguarding", restrictedSafeguarding: false };
  }
  if (
    input.abuse_types.includes("physical_violence") ||
    input.abuse_types.includes("sexual_abuse") ||
    input.urgency === "immediate_danger"
  ) {
    return { scenario: "A", primaryCategory: "physical_or_sexual_violence", restrictedSafeguarding: false };
  }
  if (input.support_needed.includes("shelter")) {
    return { scenario: "H", primaryCategory: "shelter_and_safe_housing", restrictedSafeguarding: false };
  }
  if (input.abuse_types.includes("elder_abuse_or_neglect")) {
    return { scenario: "F", primaryCategory: "elder_care_and_protection", restrictedSafeguarding: false };
  }
  if (
    input.abuse_types.includes("technology_facilitated_abuse") ||
    input.support_needed.includes("digital_safety")
  ) {
    return { scenario: "D", primaryCategory: "digital_safety_and_cyber", restrictedSafeguarding: false };
  }
  if (input.abuse_types.includes("financial_abuse")) {
    return { scenario: "C", primaryCategory: "financial_and_legal_aid", restrictedSafeguarding: false };
  }
  if (
    input.abuse_types.includes("emotional_abuse") ||
    input.abuse_types.includes("psychological_abuse")
  ) {
    return { scenario: "B", primaryCategory: "counselling_and_emotional_support", restrictedSafeguarding: false };
  }
  if (input.is_anonymous) {
    return { scenario: "G", primaryCategory: "confidential_guidance", restrictedSafeguarding: false };
  }
  return { scenario: "G", primaryCategory: "general_support", restrictedSafeguarding: false };
}
