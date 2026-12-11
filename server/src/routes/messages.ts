import { Router } from "express";
import { z } from "zod";
import { store } from "../db/store.js";
import { type AuthedRequest, requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const msgSchema = z.object({
  body: z.string().min(1, "Message cannot be empty").max(2500),
});

function canMessageInCase(req: AuthedRequest, caseId: string): boolean {
  const user = req.user!;
  if (!store.canUserAccessCase(user, caseId)) return false;
  // Professionals can only message after accepting a referral
  if (
    user.roles.includes("professional") &&
    !user.roles.some((r) => ["coordinator", "admin", "emergency_admin"].includes(r))
  ) {
    const prof = store.getProfessionalByUserId(user.id);
    if (!prof) return false;
    const refs = store.listReferralsForCase(caseId);
    return refs.some(
      (r) =>
        r.professional_id === prof.id &&
        (r.status === "accepted" || r.status === "completed")
    );
  }
  return true;
}

router.get("/:caseId", requireAuth, (req: AuthedRequest, res) => {
  const caseId = String(req.params.caseId);
  if (!canMessageInCase(req, caseId)) {
    res.status(403).json({
      error: "Forbidden: messaging is restricted to authorized case participants (accepted professionals, coordinator, and help seeker).",
    });
    return;
  }
  res.json({ messages: store.listMessages(caseId) });
});

router.post("/:caseId", requireAuth, validateBody(msgSchema), (req: AuthedRequest, res) => {
  const caseId = String(req.params.caseId);
  if (!canMessageInCase(req, caseId)) {
    res.status(403).json({
      error: "Forbidden: you cannot send messages in this case.",
    });
    return;
  }
  const user = req.user!;
  const msg = store.addMessage(caseId, user.id, user.roles[0] || "user", req.body.body);
  const supportCase = store.getCaseById(caseId);

  // Send discreet notification to other participants (NEVER include message body!)
  if (supportCase?.victim_user_id && supportCase.victim_user_id !== user.id) {
    store.createNotification({
      user_id: supportCase.victim_user_id,
      case_id: caseId,
      title: "New Message in SAFENEST",
      discreet_message: `You have a new secure message on reference ${supportCase.case_reference}. Sign in when safe.`,
    });
  }
  if (supportCase?.assigned_coordinator_id && supportCase.assigned_coordinator_id !== user.id) {
    store.createNotification({
      user_id: supportCase.assigned_coordinator_id,
      case_id: caseId,
      title: "New Case Message",
      discreet_message: `New message received on case ${supportCase.case_reference}.`,
    });
  }

  store.addAuditLog({
    actor_user_id: user.id,
    actor_role: user.roles.join(","),
    action: "case_message_sent",
    resource_type: "case",
    resource_id: caseId,
  });

  res.status(201).json({ message: msg });
});

export default router;
