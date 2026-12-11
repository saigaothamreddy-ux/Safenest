import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { store } from "../db/store.js";
import type { CaseStatus } from "../db/types.js";
import { type AuthedRequest, requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { SCENARIO_PLAYBOOKS } from "../services/escalation.js";
import { matchProfessionals } from "../services/matching.js";

const router = Router();

const ALLOWED_MIMES = new Set(["application/pdf", "image/jpeg", "image/png", "text/plain"]);
const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), "data/private-uploads");
fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRIVATE_UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, "");
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      cb(new Error("Unsupported file type. Allowed: PDF, JPEG, PNG, TXT."));
      return;
    }
    cb(null, true);
  },
});

const statusSchema = z.object({
  status: z.enum([
    "submitted",
    "awaiting_coordinator_review",
    "under_review",
    "professional_matching",
    "awaiting_professional_acceptance",
    "professional_assigned",
    "contact_requested",
    "support_in_progress",
    "referral_completed",
    "closed_by_user",
    "unable_to_connect",
    "escalated",
  ]),
  reason: z.string().max(500).optional(),
});

const assignCoordSchema = z.object({
  coordinator_id: z.string().min(1),
});

const noteSchema = z.object({
  note: z.string().min(2).max(2000),
  is_safeguarding_alert: z.boolean().default(false),
});

const handoffDossierSchema = z.object({
  summary: z.string().min(4).max(1500),
  key_safety_notes: z.string().max(600).optional(),
  share_description: z.boolean().default(true),
  share_safe_window: z.boolean().default(true),
  share_cover_phrase: z.boolean().default(true),
});

const referralSchema = z.object({
  professional_id: z.string().min(1),
  care_role: z.string().max(60).optional(),
  coordinator_brief: z.string().max(1500).optional(),
  handoff_dossier: handoffDossierSchema.optional(),
  due_hours: z.number().int().min(1).max(72).optional(),
});

const careTeamSchema = z.object({
  professional_ids: z.array(z.string().min(1)).min(1).max(5),
  coordinator_brief: z.string().max(1500).optional(),
  handoff_dossier: handoffDossierSchema.optional(),
  due_hours: z.number().int().min(1).max(72).optional(),
});

const revealIdentitySchema = z.object({
  reveal: z.boolean(),
});

const checkinSchema = z.object({
  outcome: z.enum(["connected", "waiting", "switch_requested"]),
  note: z.string().max(600).optional(),
});

const rerouteSchema = z.object({
  new_professional_id: z.string().min(1),
  reason: z.string().max(500).optional(),
  coordinator_brief: z.string().max(1500).optional(),
  handoff_dossier: handoffDossierSchema.optional(),
  due_hours: z.number().int().min(1).max(72).optional(),
});

const continuationSchema = z.object({
  continue_support: z.boolean(),
});

const emergencyPartnerSchema = z.object({
  partner_name: z.string().min(2).max(160),
  accepted: z.boolean(),
});

router.get("/", requireAuth, (req: AuthedRequest, res) => {
  const cases = store.listCasesForUser(req.user!);
  res.json({ cases });
});

router.get("/:id", requireAuth, (req: AuthedRequest, res) => {
  const caseId = String(req.params.id);
  const user = req.user!;
  if (!store.canUserAccessCase(user, caseId)) {
    store.addAuditLog({
      actor_user_id: user.id,
      actor_role: user.roles.join(","),
      action: "case_access_denied",
      resource_type: "case",
      resource_id: caseId,
    });
    res.status(403).json({ error: "Forbidden: you are not authorized to view this case." });
    return;
  }

  const supportCase = store.getCaseById(caseId)!;
  const isStaff = user.roles.some((r) =>
    ["coordinator", "admin", "emergency_admin"].includes(r)
  );
  const isProfessionalOnly = user.roles.includes("professional") && !isStaff;
  const referrals = store.listReferralsForCase(caseId);
  const history = store.getCaseHistory(caseId);
  const messages = store.listMessages(caseId);
  const attachments = store.listAttachments(caseId);
  const coordinatorNotes = isStaff ? store.listCoordinatorNotes(caseId) : [];

  // Middleman Privacy Enforcement: redact survivor direct contact & restricted fields for professionals
  // until the survivor explicitly approves Staged Identity Reveal on their referral.
  let casePayload = supportCase;
  if (isProfessionalOnly && supportCase.request) {
    const prof = store.getProfessionalByUserId(user.id);
    const myRef = prof
      ? referrals.find((r) => r.professional_id === prof.id && r.status !== "cancelled" && r.status !== "declined")
      : undefined;
    const revealed = Boolean(myRef?.identity_revealed);
    const dossier = myRef?.handoff_dossier;
    casePayload = {
      ...supportCase,
      request: {
        ...supportCase.request,
        safe_contact_value: revealed ? supportCase.request.safe_contact_value : null,
        contact_redacted: !revealed,
        safe_contact_time:
          dossier && !dossier.share_safe_window ? null : supportCase.request.safe_contact_time,
        safe_cover_phrase:
          dossier && !dossier.share_cover_phrase ? null : supportCase.request.safe_cover_phrase,
        description:
          dossier && !dossier.share_description ? null : supportCase.request.description,
      },
    };
  }

  res.json({
    case: casePayload,
    scenario_playbook: SCENARIO_PLAYBOOKS[supportCase.scenario_code],
    referrals,
    history,
    messages,
    attachments,
    coordinator_notes: coordinatorNotes,
  });
});

router.post(
  "/:id/assign-coordinator",
  requireAuth,
  requireRole("coordinator", "admin", "emergency_admin"),
  validateBody(assignCoordSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const updated = store.assignCoordinator(caseId, req.body.coordinator_id, req.user!.id);
    if (!updated) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    store.createNotification({
      user_id: req.body.coordinator_id,
      case_id: caseId,
      title: "Case Assigned",
      discreet_message: `You have been assigned to coordinate case ${updated.case_reference}.`,
    });
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "coordinator_assigned",
      resource_type: "case",
      resource_id: caseId,
    });
    res.json({ case: updated });
  }
);

router.patch("/:id/status", requireAuth, validateBody(statusSchema), (req: AuthedRequest, res) => {
  const caseId = String(req.params.id);
  const user = req.user!;
  const existing = store.getCaseById(caseId);
  if (!existing) {
    res.status(404).json({ error: "Case not found." });
    return;
  }

  const nextStatus = req.body.status as CaseStatus;
  const isStaff = user.roles.some((r) =>
    ["coordinator", "admin", "emergency_admin"].includes(r)
  );
  const isOwnerClosing =
    existing.victim_user_id === user.id && nextStatus === "closed_by_user";

  if (!isStaff && !isOwnerClosing) {
    res.status(403).json({ error: "Forbidden: only coordinators, admins, or the help seeker (to close) can update case status." });
    return;
  }

  const updated = store.updateCaseStatus(caseId, nextStatus, user.id, req.body.reason)!;
  if (updated.victim_user_id && updated.victim_user_id !== user.id) {
    store.createNotification({
      user_id: updated.victim_user_id,
      case_id: caseId,
      title: "Support Update Available",
      discreet_message: `Your SAFENEST reference ${updated.case_reference} has an update. Sign in when safe to view.`,
    });
  }
  store.addAuditLog({
    actor_user_id: user.id,
    actor_role: user.roles.join(","),
    action: "case_status_updated",
    resource_type: "case",
    resource_id: caseId,
    metadata: { to_status: nextStatus },
  });
  res.json({ case: updated });
});

router.post(
  "/:id/continuation",
  requireAuth,
  validateBody(continuationSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const existing = store.getCaseById(caseId);
    if (!existing || existing.victim_user_id !== req.user!.id) {
      res.status(403).json({ error: "Only the help seeker can confirm continuation for their case." });
      return;
    }
    const updated = store.recordVictimContinuation(caseId, req.body.continue_support, req.user!.id)!;
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "victim",
      action: req.body.continue_support ? "victim_confirmed_continue" : "victim_closed_case",
      resource_type: "case",
      resource_id: caseId,
    });
    res.json({ case: updated });
  }
);

router.post(
  "/:id/notes",
  requireAuth,
  requireRole("coordinator", "admin", "emergency_admin"),
  validateBody(noteSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    if (!store.getCaseById(caseId)) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    const note = store.addCoordinatorNote(
      caseId,
      req.user!.id,
      req.body.note,
      req.body.is_safeguarding_alert
    );
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "coordinator_note_added",
      resource_type: "case",
      resource_id: caseId,
      metadata: { is_safeguarding_alert: req.body.is_safeguarding_alert },
    });
    res.status(201).json({ note });
  }
);

router.get(
  "/:id/matches",
  requireAuth,
  requireRole("coordinator", "admin", "emergency_admin"),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || !supportCase.request) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    const existingRefs = store.listReferralsForCase(caseId);
    const declinedOrPending = new Set(
      existingRefs
        .filter((r) => ["pending", "declined", "expired"].includes(r.status))
        .map((r) => r.professional_id)
    );
    const verifiedProfs = store.listProfessionals({ onlyVerified: true });
    const matches = matchProfessionals(supportCase.request, verifiedProfs, declinedOrPending);
    res.json({
      case_id: caseId,
      matches,
      human_review_required: true,
    });
  }
);

router.post(
  "/:id/referrals",
  requireAuth,
  requireRole("coordinator", "admin"),
  validateBody(referralSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || !supportCase.request) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    const prof = store.getProfessionalById(req.body.professional_id);
    if (!prof || prof.verification_status !== "verified") {
      res.status(400).json({ error: "Only verified professionals can receive referrals." });
      return;
    }
    const matches = matchProfessionals(supportCase.request, [prof]);
    const match = matches[0];
    const referral = store.createReferral({
      case_id: caseId,
      professional_id: prof.id,
      referred_by: req.user!.id,
      match_score: match?.score ?? 50,
      match_reasons: match?.reasons ?? ["Coordinator manual verified assignment"],
      care_role: req.body.care_role ?? prof.category,
      coordinator_brief: req.body.coordinator_brief,
      handoff_dossier: req.body.handoff_dossier ?? null,
      due_hours: req.body.due_hours,
    });

    store.createNotification({
      user_id: prof.user_id,
      case_id: caseId,
      title: "New Referral Invitation",
      discreet_message: `A new referral (${supportCase.case_reference}) awaits your acceptance in SAFENEST.`,
    });

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "referral_created",
      resource_type: "referral",
      resource_id: referral.id,
      metadata: { case_id: caseId, professional_category: prof.category, has_dossier: Boolean(req.body.handoff_dossier) },
    });

    res.status(201).json({ referral });
  }
);

// Parallel Multi-Professional Care Team Assembly
router.post(
  "/:id/care-team",
  requireAuth,
  requireRole("coordinator", "admin"),
  validateBody(careTeamSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || !supportCase.request) {
      res.status(404).json({ error: "Case not found." });
      return;
    }

    const existingActive = new Set(
      store
        .listReferralsForCase(caseId)
        .filter((r) => ["pending", "accepted"].includes(r.status))
        .map((r) => r.professional_id)
    );

    const created = [];
    for (const profId of req.body.professional_ids as string[]) {
      if (existingActive.has(profId)) continue;
      const prof = store.getProfessionalById(profId);
      if (!prof || prof.verification_status !== "verified") continue;
      const match = matchProfessionals(supportCase.request, [prof])[0];
      const referral = store.createReferral({
        case_id: caseId,
        professional_id: prof.id,
        referred_by: req.user!.id,
        match_score: match?.score ?? 50,
        match_reasons: match?.reasons ?? ["Coordinator Care Team assignment"],
        care_role: prof.category,
        coordinator_brief: req.body.coordinator_brief,
        handoff_dossier: req.body.handoff_dossier ?? null,
        due_hours: req.body.due_hours,
      });
      created.push(referral);
      store.createNotification({
        user_id: prof.user_id,
        case_id: caseId,
        title: "Care Team Referral Invitation",
        discreet_message: `You have been invited to join the Care Team for ${supportCase.case_reference}.`,
      });
    }

    if (created.length === 0) {
      res.status(400).json({ error: "No new verified professionals were eligible for Care Team referral." });
      return;
    }

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "care_team_referrals_sent",
      resource_type: "case",
      resource_id: caseId,
      metadata: { count: created.length, roles: created.map((r) => r.professional_category) },
    });

    res.status(201).json({ referrals: created });
  }
);

// Staged Identity Reveal (Survivor Consent Gate)
router.post(
  "/:id/referrals/:referralId/reveal-identity",
  requireAuth,
  validateBody(revealIdentitySchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const referralId = String(req.params.referralId);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || supportCase.victim_user_id !== req.user!.id) {
      res.status(403).json({ error: "Only the help seeker can approve or revoke contact reveal." });
      return;
    }
    const ref = store.getReferralById(referralId);
    if (!ref || ref.case_id !== caseId) {
      res.status(404).json({ error: "Referral not found for this case." });
      return;
    }
    const updated = store.setReferralIdentityReveal(referralId, req.body.reveal)!;
    const prof = store.getProfessionalById(ref.professional_id);
    if (prof) {
      store.createNotification({
        user_id: prof.user_id,
        case_id: caseId,
        title: req.body.reveal ? "Safe Contact Details Unlocked" : "Contact Access Returned to In-App",
        discreet_message: req.body.reveal
          ? `Case ${supportCase.case_reference}: help seeker approved safe contact reveal. Follow safe-window rules.`
          : `Case ${supportCase.case_reference}: help seeker switched back to in-app relay messaging.`,
      });
    }
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "victim",
      action: req.body.reveal ? "identity_reveal_approved" : "identity_reveal_revoked",
      resource_type: "referral",
      resource_id: referralId,
      metadata: { case_id: caseId },
    });
    res.json({ referral: updated });
  }
);

// 48-Hour Post-Referral Survivor Check-In
router.post(
  "/:id/referrals/:referralId/checkin",
  requireAuth,
  validateBody(checkinSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const referralId = String(req.params.referralId);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || supportCase.victim_user_id !== req.user!.id) {
      res.status(403).json({ error: "Only the help seeker can submit a connection check-in." });
      return;
    }
    const ref = store.getReferralById(referralId);
    if (!ref || ref.case_id !== caseId) {
      res.status(404).json({ error: "Referral not found for this case." });
      return;
    }
    const updated = store.recordReferralCheckin(
      referralId,
      req.body.outcome,
      req.user!.id,
      req.body.note
    )!;

    // Alert assigned coordinator (or all coordinators if unassigned) when survivor is waiting or wants a switch
    if (req.body.outcome !== "connected") {
      const recipients = supportCase.assigned_coordinator_id
        ? [supportCase.assigned_coordinator_id]
        : store.listCoordinators().map((c) => c.id);
      for (const uid of recipients) {
        store.createNotification({
          user_id: uid,
          case_id: caseId,
          title:
            req.body.outcome === "switch_requested"
              ? "Survivor Requested Different Professional"
              : "Survivor Still Waiting for Contact",
          discreet_message: `Case ${supportCase.case_reference}: 48h check-in reported "${req.body.outcome.replace(/_/g, " ")}". Review & re-route if needed.`,
        });
      }
    }

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "victim",
      action: "referral_checkin_recorded",
      resource_type: "referral",
      resource_id: referralId,
      metadata: { case_id: caseId, outcome: req.body.outcome },
    });
    res.json({ referral: updated, case: store.getCaseById(caseId) });
  }
);

// Coordinator SLA Re-Route to Alternative Match
router.post(
  "/:id/referrals/:referralId/reroute",
  requireAuth,
  requireRole("coordinator", "admin"),
  validateBody(rerouteSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const referralId = String(req.params.referralId);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || !supportCase.request) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    const oldRef = store.getReferralById(referralId);
    if (!oldRef || oldRef.case_id !== caseId) {
      res.status(404).json({ error: "Referral not found for this case." });
      return;
    }
    const newProf = store.getProfessionalById(req.body.new_professional_id);
    if (!newProf || newProf.verification_status !== "verified") {
      res.status(400).json({ error: "Replacement professional must be verified." });
      return;
    }
    const match = matchProfessionals(supportCase.request, [newProf])[0];
    const result = store.rerouteReferral({
      old_referral_id: referralId,
      new_professional_id: newProf.id,
      referred_by: req.user!.id,
      match_score: match?.score ?? 50,
      match_reasons: match?.reasons ?? ["Coordinator SLA re-route assignment"],
      reason: req.body.reason,
      coordinator_brief: req.body.coordinator_brief,
      handoff_dossier: req.body.handoff_dossier,
      due_hours: req.body.due_hours,
    })!;

    store.createNotification({
      user_id: newProf.user_id,
      case_id: caseId,
      title: "Priority Re-Routed Referral",
      discreet_message: `Case ${supportCase.case_reference} has been re-routed to you with a Warm Handoff Dossier.`,
    });

    if (supportCase.victim_user_id) {
      store.createNotification({
        user_id: supportCase.victim_user_id,
        case_id: caseId,
        title: "Coordinator Updated Your Match",
        discreet_message: `Your coordinator matched case ${supportCase.case_reference} with another verified specialist so you are not kept waiting.`,
      });
    }

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "referral_rerouted",
      resource_type: "referral",
      resource_id: result.replacement.id,
      metadata: { case_id: caseId, replaced_referral_id: referralId },
    });

    res.status(201).json(result);
  }
);

router.post(
  "/:id/escalate",
  requireAuth,
  requireRole("coordinator", "admin", "emergency_admin"),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const supportCase = store.getCaseById(caseId);
    if (!supportCase || !supportCase.request) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    const reason =
      typeof req.body?.reason === "string" && req.body.reason.trim()
        ? req.body.reason.trim()
        : "Escalated to supervisor for urgent/unresponsive referral review (Scenario J)";

    const updated = store.updateCaseStatus(caseId, "escalated", req.user!.id, reason)!;

    // Notify admins & emergency admins
    const admins = store
      .listUsers()
      .filter((u) => u.roles.includes("admin") || u.roles.includes("emergency_admin"));
    for (const a of admins) {
      store.createNotification({
        user_id: a.id,
        case_id: caseId,
        title: "Case Escalation Alert",
        discreet_message: `Case ${updated.case_reference} has been escalated and requires supervisor review.`,
      });
    }

    const existingRefs = store.listReferralsForCase(caseId);
    const excluded = new Set(existingRefs.map((r) => r.professional_id));
    const alternativeMatches = matchProfessionals(
      supportCase.request,
      store.listProfessionals({ onlyVerified: true }),
      excluded
    );

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "case_escalated",
      resource_type: "case",
      resource_id: caseId,
    });

    res.json({
      case: updated,
      scenario_j_playbook: SCENARIO_PLAYBOOKS.J,
      alternative_professionals: alternativeMatches,
      alternative_helplines: store.listHelplines(),
    });
  }
);

router.post(
  "/:id/emergency-partner",
  requireAuth,
  requireRole("emergency_admin", "admin"),
  validateBody(emergencyPartnerSchema),
  (req: AuthedRequest, res) => {
    const caseId = String(req.params.id);
    const updated = store.recordExternalEmergencyPartner(
      caseId,
      req.body.partner_name,
      req.body.accepted,
      req.user!.id
    );
    if (!updated) {
      res.status(404).json({ error: "Case not found." });
      return;
    }
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "external_emergency_partner_recorded",
      resource_type: "case",
      resource_id: caseId,
      metadata: { partner_accepted: req.body.accepted },
    });
    res.json({
      case: updated,
      notice:
        "External partner acceptance is recorded manually by an authorized administrator. SAFENEST does not dispatch emergency services automatically.",
    });
  }
);

router.post("/:id/attachments", requireAuth, upload.single("file"), (req: AuthedRequest, res) => {
  const caseId = String(req.params.id);
  if (!store.canUserAccessCase(req.user!, caseId)) {
    if (req.file) fs.unlinkSync(req.file.path);
    res.status(403).json({ error: "Forbidden: cannot attach files to this case." });
    return;
  }
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded." });
    return;
  }
  const att = store.addAttachment({
    case_id: caseId,
    uploaded_by: req.user!.id,
    storage_path: `${caseId}/${req.file.filename}`,
    file_name: req.file.originalname,
    mime_type: req.file.mimetype,
    file_size_bytes: req.file.size,
  });
  store.addAuditLog({
    actor_user_id: req.user!.id,
    actor_role: req.user!.roles.join(","),
    action: "case_attachment_uploaded",
    resource_type: "case_attachment",
    resource_id: att.id,
  });
  res.status(201).json({ attachment: att });
});

export default router;
