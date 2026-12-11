import { Router } from "express";
import { z } from "zod";
import { store } from "../db/store.js";
import { type AuthedRequest, optionalAuth } from "../middleware/auth.js";
import { intakeLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import { classifyScenario, SCENARIO_PLAYBOOKS } from "../services/escalation.js";
import { sendExternalSms } from "../services/notifications.js";

const router = Router();

const abuseEnum = z.enum([
  "physical_violence",
  "sexual_abuse",
  "emotional_abuse",
  "psychological_abuse",
  "financial_abuse",
  "technology_facilitated_abuse",
  "child_abuse",
  "elder_abuse_or_neglect",
  "other_concerns",
]);

const supportEnum = z.enum([
  "emergency_assistance",
  "legal_advice",
  "counselling",
  "medical_assistance",
  "shelter",
  "social_worker",
  "digital_safety",
  "general_guidance",
]);

const supportRequestSchema = z.object({
  abuse_types: z.array(abuseEnum).min(1, "Select at least one type of concern"),
  support_needed: z.array(supportEnum).min(1, "Select at least one support option"),
  urgency: z.enum(["immediate_danger", "urgent", "non_emergency", "information_only"]),
  is_anonymous: z.boolean().default(false),
  is_third_party_report: z.boolean().default(false),
  third_party_relationship: z.string().max(80).optional(),
  information_basis: z.enum(["firsthand", "suspected"]).optional(),
  preferred_language: z.enum(["en", "hi"]).default("en"),
  district: z.string().min(2).max(100),
  safe_contact_method: z.enum(["in_app", "email", "phone", "sms", "none"]),
  safe_contact_value: z.string().max(120).optional(),
  safe_contact_time: z.string().max(120).optional(),
  safe_cover_phrase: z.string().max(120).optional(),
  description: z.string().max(3000).optional(),
  ai_suggested_categories: z.array(z.string()).optional(),
  consent: z.object({
    data_collection_accepted: z.literal(true, {
      errorMap: () => ({ message: "Informed consent is required to submit a support request." }),
    }),
    confidentiality_limits_acknowledged: z.literal(true, {
      errorMap: () => ({ message: "Please acknowledge confidentiality scope and limits." }),
    }),
    safe_contact_authorized: z.boolean().default(true),
  }),
});

const lookupSchema = z.object({
  reference_code: z.string().min(5).max(32),
  access_pin: z.string().min(4).max(12),
});

router.get("/scenarios", (_req, res) => {
  res.json({ scenarios: Object.values(SCENARIO_PLAYBOOKS) });
});

router.post("/", intakeLimiter, optionalAuth, validateBody(supportRequestSchema), async (req: AuthedRequest, res) => {
  const body = req.body as z.infer<typeof supportRequestSchema>;
  const requesterUserId = body.is_anonymous ? null : req.user?.id ?? null;

  const classification = classifyScenario({
    abuse_types: body.abuse_types,
    support_needed: body.support_needed,
    urgency: body.urgency,
    is_anonymous: body.is_anonymous,
    is_third_party_report: body.is_third_party_report,
  });

  const { supportCase, accessPin } = store.createSupportRequestAndCase({
    requester_user_id: requesterUserId,
    is_anonymous: body.is_anonymous,
    is_third_party_report: body.is_third_party_report,
    third_party_relationship: body.third_party_relationship,
    information_basis: body.information_basis,
    abuse_types: body.abuse_types,
    support_needed: body.support_needed,
    urgency: body.urgency,
    preferred_language: body.preferred_language,
    district: body.district,
    safe_contact_method: body.safe_contact_method,
    safe_contact_value: body.safe_contact_value,
    safe_contact_time: body.safe_contact_time,
    safe_cover_phrase: body.safe_cover_phrase,
    description: body.description,
    ai_suggested_categories: body.ai_suggested_categories,
    primary_category: classification.primaryCategory,
    scenario_code: classification.scenario,
    restricted_safeguarding: classification.restrictedSafeguarding,
    consent: body.consent,
  });

  // Notify coordinators discreetly (no sensitive description in notification)
  const coordinators = store.listCoordinators();
  for (const coord of coordinators) {
    store.createNotification({
      user_id: coord.id,
      case_id: supportCase.id,
      channel: "in_app",
      title:
        body.urgency === "immediate_danger" || body.urgency === "urgent"
          ? "Priority Case Queued"
          : "New Support Request Queued",
      discreet_message: `Case ${supportCase.case_reference} (${classification.primaryCategory}) awaits coordinator review.`,
    });
  }

  // Optional discreet SMS confirmation only if user chose SMS and Twilio is configured
  let smsStatus: string | undefined;
  if (body.safe_contact_method === "sms" && body.safe_contact_value) {
    smsStatus = await sendExternalSms(
      body.safe_contact_value,
      `SAFENEST reference ${supportCase.case_reference} has been logged. Sign in or check status privately when safe.`
    );
  }

  store.addAuditLog({
    actor_user_id: requesterUserId,
    actor_role: requesterUserId ? req.user?.roles.join(",") ?? "victim" : "anonymous",
    action: "support_request_submitted",
    resource_type: "case",
    resource_id: supportCase.id,
    metadata: {
      scenario_code: classification.scenario,
      urgency: body.urgency,
      restricted_safeguarding: classification.restrictedSafeguarding,
      is_anonymous: body.is_anonymous,
    },
  });

  const playbook = SCENARIO_PLAYBOOKS[classification.scenario];
  const helplines = store
    .listHelplines()
    .filter((h) => playbook.helplineNumbers.includes(h.number));

  res.status(201).json({
    case: supportCase,
    reference_code: supportCase.case_reference,
    access_pin: accessPin,
    scenario_playbook: playbook,
    recommended_helplines: helplines,
    sms_delivery_status: smsStatus,
    notice:
      "Save your reference code and access PIN safely only if doing so will not increase risk. A human coordinator will review your request.",
  });
});

router.post("/lookup", intakeLimiter, validateBody(lookupSchema), (req, res) => {
  const supportCase = store.lookupAnonymousCase(
    req.body.reference_code,
    req.body.access_pin
  );
  if (!supportCase) {
    res.status(404).json({ error: "No matching request found for that reference code and PIN." });
    return;
  }
  const history = store.getCaseHistory(supportCase.id);
  const referrals = store.listReferralsForCase(supportCase.id).map((r) => ({
    id: r.id,
    professional_category: r.professional_category,
    professional_name: r.status === "accepted" || r.status === "completed" ? r.professional_name : "Pending acceptance",
    status: r.status,
    updated_at: r.updated_at,
  }));
  res.json({
    case_reference: supportCase.case_reference,
    status: supportCase.status,
    urgency: supportCase.urgency,
    primary_category: supportCase.primary_category,
    scenario_playbook: SCENARIO_PLAYBOOKS[supportCase.scenario_code],
    assigned_coordinator: supportCase.assigned_coordinator_name ? "Assigned Human Coordinator" : "Awaiting assignment",
    referrals,
    history: history.map((h) => ({
      to_status: h.to_status,
      reason: h.reason,
      created_at: h.created_at,
    })),
  });
});

export default router;
