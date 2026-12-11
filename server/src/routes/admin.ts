import { Router } from "express";
import { z } from "zod";
import { integrationStatus } from "../config/env.js";
import { store } from "../db/store.js";
import { type AuthedRequest, optionalAuth, requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const verifySchema = z.object({
  status: z.enum(["pending", "under_review", "verified", "rejected", "suspended"]),
  review_notes: z.string().min(3).max(1000),
});

const complaintSchema = z.object({
  case_reference: z.string().max(40).optional(),
  complaint_type: z.enum([
    "feedback",
    "service_delay",
    "professional_conduct",
    "privacy_concern",
    "technical_issue",
  ]),
  subject: z.string().min(3).max(140),
  details: z.string().min(10).max(2500),
});

const resolveComplaintSchema = z.object({
  status: z.enum(["open", "in_review", "resolved", "closed"]),
  admin_resolution: z.string().min(3).max(1500),
});

// Public / authenticated feedback & complaint submission
router.post("/complaints", optionalAuth, validateBody(complaintSchema), (req: AuthedRequest, res) => {
  const item = store.createComplaint({
    submitted_by: req.user?.id ?? null,
    ...req.body,
  });
  store.addAuditLog({
    actor_user_id: req.user?.id ?? null,
    actor_role: req.user ? req.user.roles.join(",") : "anonymous",
    action: "complaint_or_feedback_submitted",
    resource_type: "complaint",
    resource_id: item.id,
  });
  res.status(201).json({ complaint: item });
});

// Notifications for authenticated user
router.get("/notifications", requireAuth, (req: AuthedRequest, res) => {
  res.json({ notifications: store.listNotifications(req.user!.id) });
});

router.patch("/notifications/:id/read", requireAuth, (req: AuthedRequest, res) => {
  store.markNotificationRead(String(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// Admin & Emergency Admin endpoints
router.get(
  "/admin/stats",
  requireAuth,
  requireRole("admin", "emergency_admin", "coordinator"),
  (_req, res) => {
    res.json({
      stats: store.getAdminAggregateStats(),
      integrations: integrationStatus,
    });
  }
);

router.get(
  "/admin/verifications",
  requireAuth,
  requireRole("admin"),
  (_req, res) => {
    const professionals = store.listProfessionals({ onlyVerified: false });
    res.json({ professionals });
  }
);

router.patch(
  "/admin/verifications/:professionalId",
  requireAuth,
  requireRole("admin"),
  validateBody(verifySchema),
  (req: AuthedRequest, res) => {
    const profId = String(req.params.professionalId);
    const updated = store.verifyProfessional(
      profId,
      req.user!.id,
      req.body.status,
      req.body.review_notes
    );
    if (!updated) {
      res.status(404).json({ error: "Professional not found." });
      return;
    }
    store.createNotification({
      user_id: updated.user_id,
      title: "Verification Status Updated",
      discreet_message: `Your SAFENEST professional verification status is now: ${updated.verification_status}.`,
    });
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "admin",
      action: "professional_verification_updated",
      resource_type: "professional_profile",
      resource_id: profId,
      metadata: { new_status: updated.verification_status },
    });
    res.json({ professional: updated });
  }
);

router.get("/admin/users", requireAuth, requireRole("admin"), (_req, res) => {
  res.json({ users: store.listUsers() });
});

router.get(
  "/admin/coordinators",
  requireAuth,
  requireRole("admin", "coordinator", "emergency_admin"),
  (_req, res) => {
    res.json({ coordinators: store.listCoordinators() });
  }
);

router.get(
  "/admin/overdue-referrals",
  requireAuth,
  requireRole("coordinator", "admin", "emergency_admin"),
  (_req, res) => {
    res.json({ overdue_referrals: store.findOverdueReferrals() });
  }
);

router.get(
  "/admin/audit-logs",
  requireAuth,
  requireRole("admin", "emergency_admin"),
  (_req, res) => {
    res.json({ audit_logs: store.listAuditLogs(150) });
  }
);

router.get("/admin/complaints", requireAuth, requireRole("admin"), (_req, res) => {
  res.json({ complaints: store.listComplaints() });
});

router.patch(
  "/admin/complaints/:id",
  requireAuth,
  requireRole("admin"),
  validateBody(resolveComplaintSchema),
  (req: AuthedRequest, res) => {
    const updated = store.resolveComplaint(
      String(req.params.id),
      req.body.status,
      req.body.admin_resolution,
      req.user!.id
    );
    if (!updated) {
      res.status(404).json({ error: "Complaint not found." });
      return;
    }
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "admin",
      action: "complaint_updated",
      resource_type: "complaint",
      resource_id: updated.id,
      metadata: { status: updated.status },
    });
    res.json({ complaint: updated });
  }
);

export default router;
