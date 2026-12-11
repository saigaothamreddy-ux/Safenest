import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";

export const AdminDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.roles.includes("admin");
  const [tab, setTab] = useState<"overview" | "verifications" | "emergency" | "helplines" | "complaints" | "audit">("overview");
  const [stats, setStats] = useState<any>(null);
  const [integrations, setIntegrations] = useState<any>(null);
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [cases, setCases] = useState<any[]>([]);
  const [helplines, setHelplines] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [partnerInputs, setPartnerInputs] = useState<Record<string, string>>({});
  const [newHelpline, setNewHelpline] = useState({
    name: "",
    number: "",
    category: "women",
    service_description: "",
    operating_hours: "24x7",
    applicable_location: "All India",
    official_website: "https://wcd.nic.in/",
    official_source: "",
    last_verified_date: "2026-12-11",
    is_active: true,
  });
  const [banner, setBanner] = useState<string | null>(null);

  const loadAll = async () => {
    const [sRes, cRes, hRes, aRes] = await Promise.all([
      apiRequest<any>("/admin/stats"),
      apiRequest<any>("/cases"),
      apiRequest<any>("/directory/helplines"),
      apiRequest<any>("/admin/audit-logs"),
    ]);
    setStats(sRes.stats);
    setIntegrations(sRes.integrations);
    setCases(cRes.cases || []);
    setHelplines(hRes.helplines || []);
    setAuditLogs(aRes.audit_logs || []);

    if (isAdmin) {
      const [vRes, compRes] = await Promise.all([
        apiRequest<any>("/admin/verifications"),
        apiRequest<any>("/admin/complaints"),
      ]);
      setProfessionals(vRes.professionals || []);
      setComplaints(compRes.complaints || []);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, []);

  const verifyProf = async (profId: string, status: string) => {
    await apiRequest(`/admin/verifications/${profId}`, {
      method: "PATCH",
      body: { status, review_notes: `Admin verification status updated to ${status}` },
    });
    setBanner(`Professional verification updated to ${status}.`);
    await loadAll();
  };

  const recordPartner = async (caseId: string, accepted: boolean) => {
    const partner_name = partnerInputs[caseId]?.trim() || "Authorized Emergency Partner";
    await apiRequest(`/cases/${caseId}/emergency-partner`, {
      method: "POST",
      body: { partner_name, accepted },
    });
    setBanner(`Recorded external partner (${partner_name}) acceptance=${accepted}.`);
    await loadAll();
  };

  const addHelpline = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/directory/helplines", {
      method: "POST",
      body: newHelpline,
    });
    setBanner("Verified helpline entry added.");
    setNewHelpline({ ...newHelpline, name: "", number: "", service_description: "", official_source: "" });
    await loadAll();
  };

  const resolveComplaint = async (id: string) => {
    await apiRequest(`/admin/complaints/${id}`, {
      method: "PATCH",
      body: { status: "resolved", admin_resolution: "Reviewed and addressed by SAFENEST supervisor." },
    });
    setBanner("Complaint marked resolved.");
    await loadAll();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">
            {isAdmin ? "Supervisor & System Administration" : "Emergency Support Administration"}
          </p>
          <h1 className="text-2xl font-bold text-[#3E2D23]">{user?.display_name}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            ["overview", "Aggregate Overview"],
            ...(isAdmin ? [["verifications", "Professional Verification"]] : []),
            ["emergency", "Urgent & Escalation Monitor"],
            ["helplines", "Helplines"],
            ...(isAdmin ? [["complaints", "Complaints & Feedback"]] : []),
            ["audit", "Audit Logs"],
          ].map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === k ? "bg-[#3E2D23] text-white" : "bg-white border border-[#E5DACB] text-[#544135]"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className="rounded-xl bg-[#EEF4EC] border border-[#546B4D] px-4 py-2.5 text-sm text-[#2F5328]">
          {banner}
        </div>
      )}

      {tab === "overview" && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              ["Total Requests", stats.total_support_requests],
              ["Open Cases", stats.open_cases],
              ["Urgent Open", stats.urgent_open_cases],
              ["Escalated", stats.escalated_cases],
              ["Verified Pros", stats.verified_professionals],
              ["Pending Verify", stats.pending_professional_verifications],
            ].map(([lbl, val]) => (
              <div key={String(lbl)} className="rounded-2xl bg-white border border-[#E5DACB] p-4">
                <div className="text-xs text-[#786355]">{lbl}</div>
                <div className="text-2xl font-bold text-[#3E2D23] mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white border border-[#E5DACB] p-5 space-y-2">
              <h2 className="font-bold text-sm text-[#3E2D23]">Aggregate Cases by Category (Privacy-Safe)</h2>
              {stats.cases_by_category.map((row: any) => (
                <div key={row.category} className="flex justify-between text-sm py-1 border-b border-[#F1EAE0] capitalize">
                  <span>{row.category.replace(/_/g, " ")}</span>
                  <strong>{row.count}</strong>
                </div>
              ))}
              <p className="text-xs text-[#786355] pt-2">
                Average Referral Response Time:{" "}
                <strong>{stats.avg_referral_response_hours !== null ? `${stats.avg_referral_response_hours} hrs` : "No completed referral responses yet"}</strong>
              </p>
            </div>

            {integrations && (
              <div className="rounded-2xl bg-white border border-[#E5DACB] p-5 space-y-2 text-xs">
                <h2 className="font-bold text-sm text-[#3E2D23]">Live Infrastructure &amp; Integration Status</h2>
                <div className="flex justify-between py-1 border-b border-[#F1EAE0]"><span>Data Provider</span><strong>{integrations.dataProvider}</strong></div>
                <div className="flex justify-between py-1 border-b border-[#F1EAE0]"><span>Supabase Cloud</span><strong>{integrations.supabaseConfigured ? "Configured" : "Not Configured (Local SQLite Dev)"}</strong></div>
                <div className="flex justify-between py-1 border-b border-[#F1EAE0]"><span>Maps</span><strong>{integrations.mapsProvider}</strong></div>
                <div className="flex justify-between py-1 border-b border-[#F1EAE0]"><span>Email Notifications</span><strong>{integrations.emailConfigured ? "Configured" : "Unavailable (Set RESEND_API_KEY)"}</strong></div>
                <div className="flex justify-between py-1 border-b border-[#F1EAE0]"><span>Twilio SMS</span><strong>{integrations.smsConfigured ? "Configured" : "Unavailable (Set TWILIO_* keys)"}</strong></div>
                <div className="flex justify-between py-1"><span>AI Categorization Helper</span><strong>{integrations.aiConfigured ? `Active (${integrations.aiProvider})` : "Unavailable (Rule-based fallback)"}</strong></div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "verifications" && (
        <div className="space-y-3">
          {professionals.map((p) => (
            <div key={p.id} className="rounded-2xl bg-white border border-[#E5DACB] p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#3E2D23]">{p.full_name}</span>
                  <StatusBadge value={p.verification_status} />
                </div>
                <div className="text-xs text-[#544135]">
                  {p.category.replace(/_/g, " ")} • {p.qualifications} • Licence: {p.licence_number || "N/A"}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => verifyProf(p.id, "verified")} className="px-3 py-1.5 rounded-lg bg-[#546B4D] text-white text-xs font-semibold cursor-pointer">
                  Verify
                </button>
                <button type="button" onClick={() => verifyProf(p.id, "under_review")} className="px-3 py-1.5 rounded-lg bg-[#F1EAE0] text-[#3E2D23] text-xs font-semibold cursor-pointer">
                  Under Review
                </button>
                <button type="button" onClick={() => verifyProf(p.id, "rejected")} className="px-3 py-1.5 rounded-lg bg-[#9E3E33] text-white text-xs font-semibold cursor-pointer">
                  Reject
                </button>
                <button type="button" onClick={() => verifyProf(p.id, "suspended")} className="px-3 py-1.5 rounded-lg border border-[#9E3E33] text-[#9E3E33] text-xs font-semibold cursor-pointer">
                  Suspend
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "emergency" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#F9E7E5] border border-[#9E3E33] p-4 text-xs text-[#3E2D23]">
            <strong>Transparency Notice:</strong> Emergency Support Administrators monitor urgent/escalated cases and manually record whether an external authorized partner (e.g., One Stop Centre, CWC, local responder) has actually accepted a referral. SAFENEST never implies automated police or ambulance dispatch.
          </div>
          {cases
            .filter((c) => c.urgency === "immediate_danger" || c.urgency === "urgent" || c.status === "escalated")
            .map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-[#E5DACB] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#3E2D23]">{c.case_reference}</span>{" "}
                    <span className="text-xs text-[#786355]">• Scenario {c.scenario_code} • {c.request?.district}</span>
                  </div>
                  <div className="flex gap-2">
                    <StatusBadge value={c.urgency} />
                    <StatusBadge value={c.status} />
                  </div>
                </div>
                <div className="text-xs text-[#544135]">
                  External Partner Recorded:{" "}
                  <strong>
                    {c.external_responder_partner
                      ? `${c.external_responder_partner} (${c.external_responder_accepted ? "ACCEPTED" : "NOT ACCEPTED"})`
                      : "None recorded"}
                  </strong>
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={partnerInputs[c.id] || ""}
                    onChange={(e) => setPartnerInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder="External partner name (e.g. Sakhi OSC Bengaluru)"
                    className="flex-1 min-w-[220px] rounded-xl border border-[#D8CBB9] px-3 py-1.5 text-xs"
                  />
                  <button type="button" onClick={() => recordPartner(c.id, true)} className="px-3.5 py-1.5 rounded-xl bg-[#546B4D] text-white text-xs font-semibold cursor-pointer">
                    Record Partner Accepted
                  </button>
                  <button type="button" onClick={() => recordPartner(c.id, false)} className="px-3.5 py-1.5 rounded-xl border border-[#D8CBB9] text-[#3E2D23] text-xs font-semibold cursor-pointer">
                    Record Pending / Declined
                  </button>
                </div>
              </div>
            ))}
        </div>
      )}

      {tab === "helplines" && (
        <div className="space-y-6">
          <form onSubmit={addHelpline} className="rounded-2xl bg-white border border-[#E5DACB] p-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input placeholder="Helpline Name *" value={newHelpline.name} onChange={(e) => setNewHelpline({ ...newHelpline, name: e.target.value })} required className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs" />
            <input placeholder="Phone Number *" value={newHelpline.number} onChange={(e) => setNewHelpline({ ...newHelpline, number: e.target.value })} required className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs" />
            <select value={newHelpline.category} onChange={(e) => setNewHelpline({ ...newHelpline, category: e.target.value })} className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs">
              <option value="emergency">emergency</option>
              <option value="women">women</option>
              <option value="child">child</option>
              <option value="cybercrime">cybercrime</option>
              <option value="legal_aid">legal_aid</option>
              <option value="elder">elder</option>
              <option value="mental_health">mental_health</option>
            </select>
            <input placeholder="Service Description *" value={newHelpline.service_description} onChange={(e) => setNewHelpline({ ...newHelpline, service_description: e.target.value })} required className="sm:col-span-2 rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs" />
            <input placeholder="Official Source *" value={newHelpline.official_source} onChange={(e) => setNewHelpline({ ...newHelpline, official_source: e.target.value })} required className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs" />
            <button type="submit" className="sm:col-span-3 rounded-xl bg-[#3E2D23] text-white text-xs font-semibold py-2.5 cursor-pointer">
              Add Verified Helpline Entry
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {helplines.map((h) => (
              <div key={h.id} className="rounded-2xl bg-white border border-[#E5DACB] p-4 text-xs space-y-1">
                <div className="font-bold text-sm text-[#3E2D23]">{h.number} — {h.name}</div>
                <div className="text-[#544135]">{h.service_description}</div>
                <div className="text-[#786355]">Source: {h.official_source} • Verified: {h.last_verified_date}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "complaints" && (
        <div className="space-y-3">
          {complaints.length === 0 ? (
            <p className="text-sm text-[#786355]">No complaints or feedback submissions yet.</p>
          ) : (
            complaints.map((c) => (
              <div key={c.id} className="rounded-2xl bg-white border border-[#E5DACB] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#3E2D23]">{c.subject}</span>
                    <StatusBadge value={c.status} />
                  </div>
                  <p className="text-xs text-[#544135]">{c.details}</p>
                </div>
                {c.status !== "resolved" && (
                  <button type="button" onClick={() => resolveComplaint(c.id)} className="px-3.5 py-2 rounded-xl bg-[#546B4D] text-white text-xs font-semibold cursor-pointer">
                    Mark Resolved
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "audit" && (
        <div className="rounded-2xl bg-white border border-[#E5DACB] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#3E2D23] mb-2">
            <ShieldCheck className="w-4 h-4 text-[#546B4D]" />
            Append-Only System Audit Logs (Zero PII Stored)
          </div>
          <div className="space-y-1.5 max-h-[460px] overflow-y-auto text-xs">
            {auditLogs.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#F1EAE0]">
                <div>
                  <span className="font-semibold text-[#3E2D23]">{a.action}</span>{" "}
                  <span className="text-[#786355]">({a.actor_role} → {a.resource_type})</span>
                </div>
                <span className="text-[#786355]">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
