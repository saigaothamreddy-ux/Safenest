import { Router } from "express";
import { z } from "zod";
import { env, integrationStatus } from "../config/env.js";
import { store } from "../db/store.js";
import { getSupabaseAnonClient } from "../db/supabaseClient.js";
import { type AuthedRequest, requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";

const router = Router();

const helplineSchema = z.object({
  name: z.string().min(3).max(160),
  number: z.string().min(2).max(40),
  category: z.enum(["emergency", "women", "child", "cybercrime", "legal_aid", "elder", "mental_health"]),
  service_description: z.string().min(5).max(500),
  operating_hours: z.string().min(2).max(120),
  applicable_location: z.string().min(2).max(160),
  official_website: z.string().url().nullable().optional(),
  official_source: z.string().min(3).max(200),
  last_verified_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  is_active: z.boolean().default(true),
});

const orgSchema = z.object({
  name: z.string().min(2).max(160),
  org_type: z.enum(["ngo", "shelter", "legal_aid", "hospital", "counselling_center", "child_protection", "elder_care"]),
  registration_number: z.string().max(100).optional(),
  district: z.string().min(2).max(100),
  state: z.string().min(2).max(100).default("Karnataka"),
  address: z.string().max(300).optional(),
  contact_phone: z.string().max(40).optional(),
  contact_email: z.string().email().optional(),
  website: z.string().url().optional(),
  services: z.array(z.string()).default([]),
  languages: z.array(z.string()).default(["en", "hi"]),
  is_verified: z.boolean().default(true),
});

router.get("/status", (_req, res) => {
  res.json({ integrations: integrationStatus });
});

router.get("/helplines", async (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category : undefined;
  if (env.DATA_PROVIDER === "supabase" && integrationStatus.supabaseConfigured && env.NODE_ENV !== "test") {
    try {
      let q = getSupabaseAnonClient().from("helplines").select("*").eq("is_active", true).order("category").order("name");
      if (category) q = q.eq("category", category);
      const { data, error } = await q;
      if (!error && data) {
        res.json({ helplines: data, source: "supabase" });
        return;
      }
    } catch {
      // Fallback transparently to local store if offline
    }
  }
  let list = store.listHelplines(false);
  if (category) {
    list = list.filter((h) => h.category === category);
  }
  res.json({ helplines: list, source: "local" });
});

router.post(
  "/helplines",
  requireAuth,
  requireRole("admin", "emergency_admin"),
  validateBody(helplineSchema),
  (req: AuthedRequest, res) => {
    const helpline = store.upsertHelpline(
      null,
      { ...req.body, official_website: req.body.official_website ?? null },
      req.user!.id
    );
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "helpline_created",
      resource_type: "helpline",
      resource_id: helpline.id,
    });
    res.status(201).json({ helpline });
  }
);

router.put(
  "/helplines/:id",
  requireAuth,
  requireRole("admin", "emergency_admin"),
  validateBody(helplineSchema),
  (req: AuthedRequest, res) => {
    const helpline = store.upsertHelpline(
      String(req.params.id),
      { ...req.body, official_website: req.body.official_website ?? null },
      req.user!.id
    );
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: req.user!.roles.join(","),
      action: "helpline_updated",
      resource_type: "helpline",
      resource_id: helpline.id,
    });
    res.json({ helpline });
  }
);

router.get("/locations", async (req, res) => {
  const district = typeof req.query.district === "string" ? req.query.district : undefined;
  const locationType = typeof req.query.location_type === "string" ? req.query.location_type : undefined;
  if (env.DATA_PROVIDER === "supabase" && integrationStatus.supabaseConfigured && env.NODE_ENV !== "test") {
    try {
      let q = getSupabaseAnonClient().from("support_locations").select("*").eq("is_verified", true).order("name");
      if (district) q = q.ilike("district", `%${district}%`);
      if (locationType) q = q.eq("location_type", locationType);
      const { data, error } = await q;
      if (!error && data) {
        res.json({ locations: data, source: "supabase" });
        return;
      }
    } catch {
      // Fallback transparently to local store if offline
    }
  }
  const locations = store.listSupportLocations({
    district,
    location_type: locationType,
  });
  res.json({ locations, source: "local" });
});

router.get("/organizations", async (req, res) => {
  const orgType = typeof req.query.org_type === "string" ? req.query.org_type : undefined;
  const district = typeof req.query.district === "string" ? req.query.district : undefined;
  if (env.DATA_PROVIDER === "supabase" && integrationStatus.supabaseConfigured && env.NODE_ENV !== "test") {
    try {
      let q = getSupabaseAnonClient().from("organizations").select("*").eq("is_verified", true).order("name");
      if (orgType) q = q.eq("org_type", orgType);
      if (district) q = q.ilike("district", `%${district}%`);
      const { data, error } = await q;
      if (!error && data) {
        res.json({ organizations: data, source: "supabase" });
        return;
      }
    } catch {
      // Fallback transparently to local store if offline
    }
  }
  let orgs = store.listOrganizations(false);
  if (orgType) orgs = orgs.filter((o) => o.org_type === orgType);
  if (district) orgs = orgs.filter((o) => o.district.toLowerCase().includes(district.toLowerCase()));
  res.json({ organizations: orgs, source: "local" });
});

router.post(
  "/organizations",
  requireAuth,
  requireRole("admin"),
  validateBody(orgSchema),
  (req: AuthedRequest, res) => {
    const org = store.createOrganization(req.body);
    store.addAuditLog({
      actor_user_id: req.user!.id,
      actor_role: "admin",
      action: "organization_created",
      resource_type: "organization",
      resource_id: org.id,
    });
    res.status(201).json({ organization: org });
  }
);

export default router;
