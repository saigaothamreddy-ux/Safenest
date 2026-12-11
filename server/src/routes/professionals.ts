import { Router } from "express";
import { z } from "zod";
import { store } from "../db/store.js";
import { type AuthedRequest, requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const registerProfSchema = z.object({
  full_name: z.string().min(2).max(100),
  category: z.enum([
    "lawyer",
    "counsellor",
    "doctor",
    "social_worker",
    "ngo_representative",
    "shelter_representative",
  ]),
  qualifications: z.string().min(3).max(300),
  licence_number: z.string().max(100).optional(),
  organization_name: z.string().max(160).optional(),
  experience_years: z.coerce.number().int().min(0).max(70),
  service_districts: z.array(z.string().min(2)).min(1),
  languages: z.array(z.string().min(2)).min(1),
  specializations: z.array(z.string()).default([]),
  availability_notes: z.string().max(240).optional(),
  contact_email: z.string().email(),
  contact_phone: z.string().max(30).optional(),
});

const availabilitySchema = z.object({
  availability_status: z.enum(["available", "limited", "unavailable"]),
  availability_notes: z.string().max(240).optional(),
});

const respondReferralSchema = z.object({
  decision: z.enum(["accepted", "declined", "completed"]),
  note: z.string().max(1000).optional(),
});

const progressSchema = z.object({
  progress_notes: z.string().min(2).max(1500),
});

// Public directory: ONLY verified professionals; never expose private phone/email directly if sensitive
router.get("/", (req, res) => {
  const list = store.listProfessionals({
    onlyVerified: true,
    category: typeof req.query.category === "string" ? req.query.category : undefined,
    district: typeof req.query.district === "string" ? req.query.district : undefined,
    language: typeof req.query.language === "string" ? req.query.language : undefined,
    availability: typeof req.query.availability === "string" ? req.query.availability : undefined,
  });
  res.json({ professionals: list });
});

router.post(
  "/register",
  requireAuth,
  requireRole("professional", "admin"),
  validateBody(registerProfSchema),
  (req: AuthedRequest, res) => {
    try {
      const profile = store.registerProfessional(req.user!.id, req.body);
      // Notify admins of new verification queue item
      const admins = store.listUsers().filter((u) => u.roles.includes("admin"));
      for (const a of admins) {
        store.createNotification({
          user_id: a.id,
          title: "Professional Verification Pending",
          discreet_message: `A new ${profile.category} registration awaits credential verification.`,
        });
      }
      store.addAuditLog({
        actor_user_id: req.user!.id,
        actor_role: "professional",
        action: "professional_onboarding_submitted",
        resource_type: "professional_profile",
        resource_id: profile.id,
      });
      res.status(201).json({
        professional: profile,
        message: "Registration submitted. An administrator must verify your credentials before you appear in the public directory.",
      });
    } catch (err) {
      if (err instanceof Error && err.message === "PROFESSIONAL_PROFILE_EXISTS") {
        res.status(409).json({ error: "Professional profile already exists for this account." });
        return;
      }
      res.status(500).json({ error: "Unable to register professional profile." });
    }
  }
);

router.patch(
  "/availability",
  requireAuth,
  requireRole("professional"),
  validateBody(availabilitySchema),
  (req: AuthedRequest, res) => {
    const updated = store.updateProfessionalAvailability(
      req.user!.id,
      req.body.availability_status,
      req.body.availability_notes
    );
    if (!updated) {
      res.status(404).json({ error: "Complete professional registration first." });
      return;
    }
    res.json({ professional: updated });
  }
);

router.get(
  "/me/referrals",
  requireAuth,
  requireRole("professional"),
  (req: AuthedRequest, res) => {
    const prof = store.getProfessionalByUserId(req.user!.id);
    if (!prof) {
      res.json({ professional: null, referrals: [] });
      return;
    }
    const referrals = store.listReferralsForProfessional(prof.id);
    res.json({ professional: prof, referrals });
  }
);

router.patch(
  "/referrals/:referralId",
  requireAuth,
  requireRole("professional"),
  validateBody(respondReferralSchema),
  (req: AuthedRequest, res) => {
    const prof = store.getProfessionalByUserId(req.user!.id);
    const referralId = String(req.params.referralId);
    const ref = store.getReferralById(referralId);
    if (!prof || !ref || ref.professional_id !== prof.id) {
      res.status(403).json({ error: "Forbidden: referral does not belong to your account." });
      return;
    }
    const updated = store.respondToReferral(
      referralId,
      req.user!.id,
      req.body.decision,
      req.body.note
    )!;

    // Notify coordinator & victim discreetly
    store.createNotification({
      user_id: ref.referred_by,
      case_id: ref.case_id,
      title: `Referral ${req.body.decision.toUpperCase()}`,
      discreet_message: `Case ${ref.case_reference}: professional ${req.body.decision} the referral.`,
    });
    const supportCase = store.getCaseById(ref.case_id);
    if (supportCase?.victim_user_id && req.body.decision === "accepted") {
      store.createNotification({
        user_id: supportCase.victim_user_id,
        case_id: ref.case_id,
        title: "Professional Match Ready",
        discreet_message: `A verified professional is ready to connect on reference ${supportCase.case_reference}. Sign in when safe to confirm.`,
      });
    }

    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "professional",
      action: `referral_${req.body.decision}`,
      resource_type: "referral",
      resource_id: referralId,
    });

    res.json({ referral: updated });
  }
);

router.patch(
  "/referrals/:referralId/progress",
  requireAuth,
  requireRole("professional"),
  validateBody(progressSchema),
  (req: AuthedRequest, res) => {
    const prof = store.getProfessionalByUserId(req.user!.id);
    const referralId = String(req.params.referralId);
    const ref = store.getReferralById(referralId);
    if (!prof || !ref || ref.professional_id !== prof.id) {
      res.status(403).json({ error: "Forbidden: referral does not belong to your account." });
      return;
    }
    const updated = store.updateReferralProgress(referralId, req.body.progress_notes);
    res.json({ referral: updated });
  }
);

export default router;
