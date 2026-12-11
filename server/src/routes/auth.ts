import { Router } from "express";
import { z } from "zod";
import { env, integrationStatus } from "../config/env.js";
import { store } from "../db/store.js";
import {
  type AuthedRequest,
  issueSessionToken,
  requireAuth,
  revokeSessionToken,
} from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { validateBody } from "../middleware/validate.js";
import { sendExternalEmail } from "../services/notifications.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must include an uppercase letter")
    .regex(/[0-9]/, "Password must include a number"),
  display_name: z.string().min(2).max(80),
  role: z.enum(["victim", "professional"]).default("victim"),
  preferred_language: z.enum(["en", "hi"]).default("en"),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotSchema = z.object({
  email: z.string().email(),
});

const resetSchema = z.object({
  email: z.string().email(),
  token: z.string().min(10),
  new_password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[0-9]/),
});

const prefsSchema = z.object({
  district: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  safe_contact_method: z.enum(["in_app", "email", "phone", "sms", "none"]).optional(),
  safe_contact_value: z.string().max(120).nullable().optional(),
  safe_contact_time: z.string().max(120).nullable().optional(),
  allow_email_notifications: z.boolean().optional(),
  allow_sms_notifications: z.boolean().optional(),
  discreet_notification_text: z.boolean().optional(),
  data_retention_days: z.number().int().min(30).max(1825).optional(),
});

router.post("/register", authLimiter, validateBody(registerSchema), (req, res) => {
  try {
    const user = store.createUser(req.body);
    const session = issueSessionToken(user);
    store.addAuditLog({
      actor_user_id: user.id,
      actor_role: user.roles.join(","),
      action: "user_registered",
      resource_type: "user",
      resource_id: user.id,
      metadata: { role: req.body.role },
    });
    res.status(201).json({ user, ...session });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    res.status(500).json({ error: "Unable to create account." });
  }
});

router.post("/login", authLimiter, validateBody(loginSchema), (req, res) => {
  const user = store.authenticateUser(req.body.email, req.body.password);
  if (!user) {
    store.addAuditLog({
      actor_user_id: null,
      actor_role: "anonymous",
      action: "login_failed",
      resource_type: "auth",
    });
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }
  const session = issueSessionToken(user);
  store.addAuditLog({
    actor_user_id: user.id,
    actor_role: user.roles.join(","),
    action: "login_succeeded",
    resource_type: "auth",
    resource_id: user.id,
  });
  res.json({ user, ...session });
});

router.post("/logout", requireAuth, (req: AuthedRequest, res) => {
  revokeSessionToken(req.tokenJti);
  store.addAuditLog({
    actor_user_id: req.user?.id ?? null,
    actor_role: req.user?.roles.join(",") ?? "unknown",
    action: "logout",
    resource_type: "auth",
  });
  res.json({ ok: true, message: "Signed out securely." });
});

router.post("/forgot-password", authLimiter, validateBody(forgotSchema), async (req, res) => {
  const issued = store.createPasswordResetToken(req.body.email);
  let emailStatus: string = "not_applicable";
  if (issued) {
    emailStatus = await sendExternalEmail(
      req.body.email,
      "SAFENEST Account Recovery",
      `Use this one-time recovery code within 30 minutes: ${issued.token}`
    );
    store.addAuditLog({
      actor_user_id: issued.userId,
      actor_role: "user",
      action: "password_reset_requested",
      resource_type: "auth",
      metadata: { delivery_status: emailStatus },
    });
  }
  res.json({
    ok: true,
    message:
      "If an account exists for that email, recovery instructions have been generated.",
    email_provider_configured: integrationStatus.emailConfigured,
    // Only return recovery token in local dev/test when no email provider is configured
    dev_recovery_token:
      !integrationStatus.emailConfigured && env.NODE_ENV !== "production" && issued
        ? issued.token
        : undefined,
  });
});

router.post("/reset-password", authLimiter, validateBody(resetSchema), (req, res) => {
  const ok = store.consumePasswordResetToken(
    req.body.email,
    req.body.token,
    req.body.new_password
  );
  if (!ok) {
    res.status(400).json({ error: "Invalid or expired recovery token." });
    return;
  }
  res.json({ ok: true, message: "Password updated successfully. You may now sign in." });
});

router.get("/me", requireAuth, (req: AuthedRequest, res) => {
  const user = req.user!;
  const victimProfile = store.getVictimProfile(user.id);
  const professionalProfile = store.getProfessionalByUserId(user.id);
  const notifications = store.listNotifications(user.id);
  res.json({
    user,
    victim_profile: victimProfile,
    professional_profile: professionalProfile,
    unread_notifications: notifications.filter((n) => !n.is_read).length,
  });
});

router.put("/preferences", requireAuth, validateBody(prefsSchema), (req: AuthedRequest, res) => {
  const profile = store.upsertVictimProfile(req.user!.id, req.body);
  store.addAuditLog({
    actor_user_id: req.user!.id,
    actor_role: req.user!.roles.join(","),
    action: "privacy_preferences_updated",
    resource_type: "victim_profile",
    resource_id: profile.id,
  });
  res.json({ victim_profile: profile });
});

export default router;
