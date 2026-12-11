import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../app.js";

const app = createApp();

async function loginAs(email: string, password = "SafeNest@123") {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  expect(res.body.token).toBeTruthy();
  return res.body as { token: string; user: { id: string; roles: string[] } };
}

describe("SAFENEST Full-Stack API & Security Suite", () => {
  it("exposes verified Indian emergency helplines with official metadata", async () => {
    const res = await request(app).get("/api/directory/helplines");
    expect(res.status).toBe(200);
    const numbers = res.body.helplines.map((h: { number: string }) => h.number);
    expect(numbers).toEqual(expect.arrayContaining(["112", "181", "1098", "1930", "15100"]));
    for (const h of res.body.helplines) {
      expect(h.official_source).toBeTruthy();
      expect(h.last_verified_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("supports login, session logout revocation, and password recovery", async () => {
    const { token } = await loginAs("victim@demo.safenest.local");
    const me = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.roles).toContain("victim");

    const logout = await request(app).post("/api/auth/logout").set("Authorization", `Bearer ${token}`);
    expect(logout.status).toBe(200);

    const afterLogout = await request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);

    const forgot = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "victim2@demo.safenest.local" });
    expect(forgot.status).toBe(200);
    expect(forgot.body.dev_recovery_token).toBeTruthy();

    const reset = await request(app).post("/api/auth/reset-password").send({
      email: "victim2@demo.safenest.local",
      token: forgot.body.dev_recovery_token,
      new_password: "SafeNest@New1",
    });
    expect(reset.status).toBe(200);

    // Restore original password for subsequent tests
    const forgot2 = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "victim2@demo.safenest.local" });
    await request(app).post("/api/auth/reset-password").send({
      email: "victim2@demo.safenest.local",
      token: forgot2.body.dev_recovery_token,
      new_password: "SafeNest@123",
    });
  });

  it("rejects support request without informed consent", async () => {
    const res = await request(app).post("/api/requests").send({
      abuse_types: ["emotional_abuse"],
      support_needed: ["counselling"],
      urgency: "non_emergency",
      is_anonymous: true,
      district: "Bengaluru Urban",
      safe_contact_method: "in_app",
      consent: {
        data_collection_accepted: false,
        confidentiality_limits_acknowledged: true,
        safe_contact_authorized: true,
      },
    });
    expect(res.status).toBe(400);
  });

  it("allows anonymous enquiry without account and protects lookup with PIN", async () => {
    const create = await request(app).post("/api/requests").send({
      abuse_types: ["child_abuse"],
      support_needed: ["social_worker"],
      urgency: "urgent",
      is_anonymous: true,
      preferred_language: "hi",
      district: "Bengaluru Urban",
      safe_contact_method: "in_app",
      description: "Synthetic test: child safeguarding enquiry",
      consent: {
        data_collection_accepted: true,
        confidentiality_limits_acknowledged: true,
        safe_contact_authorized: true,
      },
    });
    expect(create.status).toBe(201);
    expect(create.body.case.scenario_code).toBe("E");
    expect(create.body.case.restricted_safeguarding).toBe(true);
    expect(create.body.recommended_helplines.some((h: { number: string }) => h.number === "1098")).toBe(true);

    const badLookup = await request(app).post("/api/requests/lookup").send({
      reference_code: create.body.reference_code,
      access_pin: "000000",
    });
    expect(badLookup.status).toBe(404);

    const goodLookup = await request(app).post("/api/requests/lookup").send({
      reference_code: create.body.reference_code,
      access_pin: create.body.access_pin,
    });
    expect(goodLookup.status).toBe(200);
    expect(goodLookup.body.case_reference).toBe(create.body.reference_code);
  });

  it("runs complete human coordination, matching, referral acceptance, messaging & isolation", async () => {
    const victim1 = await loginAs("victim@demo.safenest.local");
    const victim2 = await loginAs("victim2@demo.safenest.local");
    const coord = await loginAs("coordinator@demo.safenest.local");
    const lawyer = await loginAs("lawyer@demo.safenest.local");
    const doctor = await loginAs("doctor@demo.safenest.local");

    // 1. Victim 1 submits financial abuse request
    const reqRes = await request(app)
      .post("/api/requests")
      .set("Authorization", `Bearer ${victim1.token}`)
      .send({
        abuse_types: ["financial_abuse"],
        support_needed: ["legal_advice", "social_worker"],
        urgency: "urgent",
        is_anonymous: false,
        preferred_language: "en",
        district: "Bengaluru Urban",
        safe_contact_method: "in_app",
        safe_contact_time: "2 PM – 4 PM",
        description: "Synthetic financial abuse case needing legal aid.",
        consent: {
          data_collection_accepted: true,
          confidentiality_limits_acknowledged: true,
          safe_contact_authorized: true,
        },
      });
    expect(reqRes.status).toBe(201);
    const caseId = reqRes.body.case.id as string;
    expect(reqRes.body.case.scenario_code).toBe("C");

    // 2. Data isolation: Victim 2 & unassigned Doctor MUST be denied
    const v2Denied = await request(app)
      .get(`/api/cases/${caseId}`)
      .set("Authorization", `Bearer ${victim2.token}`);
    expect(v2Denied.status).toBe(403);

    const docDenied = await request(app)
      .get(`/api/cases/${caseId}`)
      .set("Authorization", `Bearer ${doctor.token}`);
    expect(docDenied.status).toBe(403);

    // 3. Coordinator assigns self & runs matching engine
    const assign = await request(app)
      .post(`/api/cases/${caseId}/assign-coordinator`)
      .set("Authorization", `Bearer ${coord.token}`)
      .send({ coordinator_id: coord.user.id });
    expect(assign.status).toBe(200);
    expect(assign.body.case.status).toBe("under_review");

    const matches = await request(app)
      .get(`/api/cases/${caseId}/matches`)
      .set("Authorization", `Bearer ${coord.token}`);
    expect(matches.status).toBe(200);
    expect(matches.body.matches.length).toBeGreaterThan(0);
    const topMatch = matches.body.matches[0];
    expect(topMatch.professional.category).toBe("lawyer");

    // 4. Coordinator sends referral to verified lawyer
    const refRes = await request(app)
      .post(`/api/cases/${caseId}/referrals`)
      .set("Authorization", `Bearer ${coord.token}`)
      .send({
        professional_id: topMatch.professional.id,
        coordinator_brief: "Financial abuse case requesting PWDVA legal guidance.",
      });
    expect(refRes.status).toBe(201);
    const referralId = refRes.body.referral.id as string;

    // Lawyer cannot message before accepting
    const preAcceptMsg = await request(app)
      .post(`/api/messages/${caseId}`)
      .set("Authorization", `Bearer ${lawyer.token}`)
      .send({ body: "Attempting message before acceptance" });
    expect(preAcceptMsg.status).toBe(403);

    // 5. Lawyer accepts referral
    const accept = await request(app)
      .patch(`/api/professionals/referrals/${referralId}`)
      .set("Authorization", `Bearer ${lawyer.token}`)
      .send({ decision: "accepted", note: "Available for confidential legal consultation." });
    expect(accept.status).toBe(200);
    expect(accept.body.referral.status).toBe("accepted");

    // 6. Victim confirms continuation -> support_in_progress
    const cont = await request(app)
      .post(`/api/cases/${caseId}/continuation`)
      .set("Authorization", `Bearer ${victim1.token}`)
      .send({ continue_support: true });
    expect(cont.status).toBe(200);
    expect(cont.body.case.status).toBe("support_in_progress");

    // 7. Authorized messaging succeeds; Victim 2 still blocked
    const msg = await request(app)
      .post(`/api/messages/${caseId}`)
      .set("Authorization", `Bearer ${lawyer.token}`)
      .send({ body: "Hello, I am a verified legal-aid lawyer ready to explain your options." });
    expect(msg.status).toBe(201);

    const v2MsgDenied = await request(app)
      .get(`/api/messages/${caseId}`)
      .set("Authorization", `Bearer ${victim2.token}`);
    expect(v2MsgDenied.status).toBe(403);
  });

  it("enforces admin verification before displaying new professionals publicly", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      email: "new.counsellor@demo.safenest.local",
      password: "SafeNest@123",
      display_name: "Priya Counsellor",
      role: "professional",
    });
    expect(reg.status).toBe(201);

    const onboarding = await request(app)
      .post("/api/professionals/register")
      .set("Authorization", `Bearer ${reg.body.token}`)
      .send({
        full_name: "Priya Sharma (Synthetic)",
        category: "counsellor",
        qualifications: "M.Sc Counselling Psychology",
        licence_number: "SYNTH-2026-999",
        organization_name: "Demo Clinic",
        experience_years: 4,
        service_districts: ["Bengaluru Urban"],
        languages: ["en", "hi"],
        specializations: ["emotional_abuse"],
        contact_email: "new.counsellor@demo.safenest.local",
      });
    expect(onboarding.status).toBe(201);
    expect(onboarding.body.professional.verification_status).toBe("pending");

    // Must NOT appear in public verified directory yet
    const dirBefore = await request(app).get("/api/professionals");
    expect(
      dirBefore.body.professionals.some(
        (p: { id: string }) => p.id === onboarding.body.professional.id
      )
    ).toBe(false);

    // Victim cannot verify professionals
    const victim = await loginAs("victim@demo.safenest.local");
    const victimTry = await request(app)
      .patch(`/api/admin/verifications/${onboarding.body.professional.id}`)
      .set("Authorization", `Bearer ${victim.token}`)
      .send({ status: "verified", review_notes: "Unauthorized" });
    expect(victimTry.status).toBe(403);

    // Admin verifies professional -> now appears publicly
    const admin = await loginAs("admin@demo.safenest.local");
    const verified = await request(app)
      .patch(`/api/admin/verifications/${onboarding.body.professional.id}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ status: "verified", review_notes: "Credentials checked" });
    expect(verified.status).toBe(200);

    const dirAfter = await request(app).get("/api/professionals");
    expect(
      dirAfter.body.professionals.some(
        (p: { id: string }) => p.id === onboarding.body.professional.id
      )
    ).toBe(true);
  });

  it("handles Scenario J escalation & Emergency Admin partner acceptance recording", async () => {
    const coord = await loginAs("coordinator@demo.safenest.local");
    const emergencyAdmin = await loginAs("emergency@demo.safenest.local");

    const list = await request(app).get("/api/cases").set("Authorization", `Bearer ${coord.token}`);
    const targetCaseId = list.body.cases[0].id as string;

    const esc = await request(app)
      .post(`/api/cases/${targetCaseId}/escalate`)
      .set("Authorization", `Bearer ${coord.token}`)
      .send({ reason: "No professional response within threshold" });
    expect(esc.status).toBe(200);
    expect(esc.body.case.status).toBe("escalated");
    expect(esc.body.scenario_j_playbook.code).toBe("J");
    expect(esc.body.alternative_helplines.length).toBeGreaterThan(0);

    const partner = await request(app)
      .post(`/api/cases/${targetCaseId}/emergency-partner`)
      .set("Authorization", `Bearer ${emergencyAdmin.token}`)
      .send({ partner_name: "Sakhi One Stop Centre Bengaluru", accepted: true });
    expect(partner.status).toBe(200);
    expect(partner.body.case.external_responder_accepted).toBe(true);
  });

  it("supports middleman Staged Identity Reveal, Parallel Care Team Dossier, 48h Check-In & SLA Re-Route", async () => {
    const victim = await loginAs("victim@demo.safenest.local");
    const coord = await loginAs("coordinator@demo.safenest.local");
    const lawyer = await loginAs("lawyer@demo.safenest.local");

    // 1. Victim submits request with safe phone + discreet cover phrase
    const created = await request(app)
      .post("/api/requests")
      .set("Authorization", `Bearer ${victim.token}`)
      .send({
        abuse_types: ["financial_abuse", "emotional_abuse"],
        support_needed: ["legal_advice", "counselling"],
        urgency: "urgent",
        is_anonymous: false,
        preferred_language: "en",
        district: "Bengaluru Urban",
        safe_contact_method: "phone",
        safe_contact_value: "+91-9800001234",
        safe_contact_time: "Weekdays 11 AM - 2 PM",
        safe_cover_phrase: "Calling about tailoring order",
        description: "Need legal advice and counselling discreetly.",
        consent: {
          data_collection_accepted: true,
          confidentiality_limits_acknowledged: true,
          safe_contact_authorized: true,
        },
      });
    expect(created.status).toBe(201);
    const caseId = created.body.case.id as string;

    // 2. Coordinator fetches matches and dispatches Parallel Care Team with Warm Handoff Dossier
    const matchesRes = await request(app)
      .get(`/api/cases/${caseId}/matches`)
      .set("Authorization", `Bearer ${coord.token}`);
    expect(matchesRes.status).toBe(200);
    const lawyerMatch = matchesRes.body.matches.find(
      (m: { professional: { category: string } }) => m.professional.category === "lawyer"
    );
    const counsellorMatch = matchesRes.body.matches.find(
      (m: { professional: { category: string } }) => m.professional.category === "counsellor"
    );
    const swMatch = matchesRes.body.matches.find(
      (m: { professional: { category: string } }) => m.professional.category === "social_worker"
    );
    expect(lawyerMatch && counsellorMatch && swMatch).toBeTruthy();

    const teamRes = await request(app)
      .post(`/api/cases/${caseId}/care-team`)
      .set("Authorization", `Bearer ${coord.token}`)
      .send({
        professional_ids: [lawyerMatch.professional.id, counsellorMatch.professional.id],
        coordinator_brief: "Parallel legal + counselling care team.",
        handoff_dossier: {
          summary: "Survivor needs coordinated PWDVA guidance and trauma counselling.",
          key_safety_notes: "Use cover phrase if phone is unlocked.",
          share_description: true,
          share_safe_window: true,
          share_cover_phrase: true,
        },
      });
    expect(teamRes.status).toBe(201);
    expect(teamRes.body.referrals.length).toBe(2);
    const lawyerRef = teamRes.body.referrals.find(
      (r: { professional_id: string }) => r.professional_id === lawyerMatch.professional.id
    );
    expect(lawyerRef.handoff_dossier.summary).toContain("PWDVA");

    // 3. Lawyer accepts referral -> direct phone MUST still be redacted until survivor approves reveal
    const acceptRes = await request(app)
      .patch(`/api/professionals/referrals/${lawyerRef.id}`)
      .set("Authorization", `Bearer ${lawyer.token}`)
      .send({ decision: "accepted", note: "Ready to help via in-app first." });
    expect(acceptRes.status).toBe(200);

    const caseBeforeReveal = await request(app)
      .get(`/api/cases/${caseId}`)
      .set("Authorization", `Bearer ${lawyer.token}`);
    expect(caseBeforeReveal.status).toBe(200);
    expect(caseBeforeReveal.body.case.request.contact_redacted).toBe(true);
    expect(caseBeforeReveal.body.case.request.safe_contact_value).toBeNull();
    expect(caseBeforeReveal.body.case.request.safe_cover_phrase).toBe("Calling about tailoring order");

    // 4. Survivor approves Staged Identity Reveal -> lawyer can now see safe contact value
    const revealRes = await request(app)
      .post(`/api/cases/${caseId}/referrals/${lawyerRef.id}/reveal-identity`)
      .set("Authorization", `Bearer ${victim.token}`)
      .send({ reveal: true });
    expect(revealRes.status).toBe(200);
    expect(revealRes.body.referral.identity_revealed).toBe(true);

    const caseAfterReveal = await request(app)
      .get(`/api/cases/${caseId}`)
      .set("Authorization", `Bearer ${lawyer.token}`);
    expect(caseAfterReveal.body.case.request.contact_redacted).toBe(false);
    expect(caseAfterReveal.body.case.request.safe_contact_value).toBe("+91-9800001234");

    // 5. Survivor submits 48h Check-In requesting a different professional
    const checkinRes = await request(app)
      .post(`/api/cases/${caseId}/referrals/${lawyerRef.id}/checkin`)
      .set("Authorization", `Bearer ${victim.token}`)
      .send({ outcome: "switch_requested", note: "Would prefer another specialist." });
    expect(checkinRes.status).toBe(200);
    expect(checkinRes.body.referral.checkin_status).toBe("switch_requested");
    expect(checkinRes.body.case.status).toBe("professional_matching");

    // 6. Coordinator re-routes referral to next match carrying over the Warm Handoff Dossier
    const rerouteRes = await request(app)
      .post(`/api/cases/${caseId}/referrals/${lawyerRef.id}/reroute`)
      .set("Authorization", `Bearer ${coord.token}`)
      .send({
        new_professional_id: swMatch.professional.id,
        reason: "Re-routed per survivor 48h check-in request",
      });
    expect(rerouteRes.status).toBe(201);
    expect(rerouteRes.body.cancelled.status).toBe("cancelled");
    expect(rerouteRes.body.cancelled.identity_revealed).toBe(false);
    expect(rerouteRes.body.replacement.professional_id).toBe(swMatch.professional.id);
    expect(rerouteRes.body.replacement.handoff_dossier.summary).toContain("PWDVA");
  });
});
