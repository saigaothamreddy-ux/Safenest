import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  FileText,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { CaseMessaging } from "../components/CaseMessaging";
import { StatusBadge } from "../components/StatusBadge";

const ALL_STATUSES = [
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
];

export const CoordinatorDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [filter, setFilter] = useState<"all" | "urgent" | "unassigned" | "escalated">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [matches, setMatches] = useState<any[]>([]);
  const [noteText, setNoteText] = useState("");
  const [noteAlert, setNoteAlert] = useState(false);

  // Warm Handoff Dossier + Parallel Care Team state
  const [brief, setBrief] = useState("");
  const [dossierSummary, setDossierSummary] = useState("");
  const [dossierSafetyNotes, setDossierSafetyNotes] = useState("");
  const [shareDesc, setShareDesc] = useState(true);
  const [shareWindow, setShareWindow] = useState(true);
  const [shareCover, setShareCover] = useState(true);
  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);

  const [nextStatus, setNextStatus] = useState("under_review");
  const [banner, setBanner] = useState<string | null>(null);

  const loadCases = async () => {
    const res = await apiRequest<{ cases: any[] }>("/cases");
    setCases(res.cases || []);
    if (!selectedId && res.cases?.length) setSelectedId(res.cases[0].id);
  };

  const loadDetail = async (id: string) => {
    const [d, m] = await Promise.all([
      apiRequest<any>(`/cases/${id}`),
      apiRequest<any>(`/cases/${id}/matches`),
    ]);
    setDetail(d);
    setMatches(m.matches || []);
    setNextStatus(d.case.status);
    setSelectedTeamIds([]);
    const req = d.case.request;
    setDossierSummary(
      req?.description ||
        `Confidential ${d.case.primary_category.replace(/_/g, " ")} support request in ${req?.district || "district"}.`
    );
    setDossierSafetyNotes(
      [
        req?.safe_contact_time ? `Safe window: ${req.safe_contact_time}.` : "",
        req?.safe_cover_phrase ? `Cover phrase: "${req.safe_cover_phrase}".` : "",
        "Use in-app relay messaging unless survivor unlocks direct contact reveal.",
      ]
        .filter(Boolean)
        .join(" ")
    );
  };

  useEffect(() => {
    loadCases().catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId).catch(() => {});
  }, [selectedId]);

  const filtered = cases.filter((c) => {
    if (filter === "urgent") return c.urgency === "immediate_danger" || c.urgency === "urgent";
    if (filter === "unassigned") return !c.assigned_coordinator_id;
    if (filter === "escalated") return c.status === "escalated";
    return true;
  });

  const buildDossierPayload = () =>
    dossierSummary.trim().length >= 4
      ? {
          summary: dossierSummary.trim(),
          key_safety_notes: dossierSafetyNotes.trim() || undefined,
          share_description: shareDesc,
          share_safe_window: shareWindow,
          share_cover_phrase: shareCover,
        }
      : undefined;

  const claimCase = async () => {
    if (!selectedId || !user) return;
    await apiRequest(`/cases/${selectedId}/assign-coordinator`, {
      method: "POST",
      body: { coordinator_id: user.id },
    });
    setBanner("Case assigned to you.");
    await loadCases();
    await loadDetail(selectedId);
  };

  const updateStatus = async () => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/status`, {
      method: "PATCH",
      body: { status: nextStatus, reason: "Updated by human support coordinator" },
    });
    setBanner(`Case status updated to ${nextStatus.replace(/_/g, " ")}.`);
    await loadCases();
    await loadDetail(selectedId);
  };

  const sendReferral = async (professionalId: string) => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/referrals`, {
      method: "POST",
      body: {
        professional_id: professionalId,
        coordinator_brief: brief || "Coordinator-reviewed confidential referral.",
        handoff_dossier: buildDossierPayload(),
      },
    });
    setBrief("");
    setBanner("Referral invitation sent with Warm Handoff Dossier.");
    await loadCases();
    await loadDetail(selectedId);
  };

  const sendParallelCareTeam = async () => {
    if (!selectedId || selectedTeamIds.length === 0) return;
    const res = await apiRequest<{ referrals: any[] }>(`/cases/${selectedId}/care-team`, {
      method: "POST",
      body: {
        professional_ids: selectedTeamIds,
        coordinator_brief: brief || "Parallel multi-disciplinary Care Team referral.",
        handoff_dossier: buildDossierPayload(),
      },
    });
    setBrief("");
    setSelectedTeamIds([]);
    setBanner(
      `Dispatched ${res.referrals.length} parallel Care Team referral(s) with Warm Handoff Dossier.`
    );
    await loadCases();
    await loadDetail(selectedId);
  };

  const rerouteToNextMatch = async (oldReferralId: string, oldProfessionalId: string) => {
    if (!selectedId) return;
    const nextMatch = matches.find((m) => m.professional.id !== oldProfessionalId);
    if (!nextMatch) {
      setBanner("No additional verified professionals available to re-route. Consider escalating.");
      return;
    }
    await apiRequest(`/cases/${selectedId}/referrals/${oldReferralId}/reroute`, {
      method: "POST",
      body: {
        new_professional_id: nextMatch.professional.id,
        reason: "Coordinator SLA / check-in re-route to next verified match",
        handoff_dossier: buildDossierPayload(),
      },
    });
    setBanner(`Re-routed referral to ${nextMatch.professional.full_name} with Warm Handoff Dossier.`);
    await loadCases();
    await loadDetail(selectedId);
  };

  const toggleTeamMember = (profId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(profId) ? prev.filter((id) => id !== profId) : [...prev, profId]
    );
  };

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !noteText.trim()) return;
    await apiRequest(`/cases/${selectedId}/notes`, {
      method: "POST",
      body: { note: noteText.trim(), is_safeguarding_alert: noteAlert },
    });
    setNoteText("");
    setNoteAlert(false);
    await loadDetail(selectedId);
  };

  const escalateCase = async () => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/escalate`, {
      method: "POST",
      body: { reason: "Escalated by coordinator for supervisor & alternative matching review" },
    });
    setBanner("Case escalated to Supervisor / Emergency Admin (Scenario J).");
    await loadCases();
    await loadDetail(selectedId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
            Human Support Coordination Engine
          </p>
          <h1 className="font-display text-3xl font-medium text-[#3E2D23]">Coordinator Dashboard</h1>
        </div>
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F1EAE0] border border-[#E5DACB]">
          {(["all", "urgent", "unassigned", "escalated"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                filter === f
                  ? "bg-[#3E2D23] text-white shadow-xs"
                  : "text-[#544135] hover:text-[#3E2D23]"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className="rounded-xl bg-[#E8F0E6] border border-[#C5DBBF] px-4 py-3 text-sm text-[#2F5328]">
          {banner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Queue Column */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-[11px] font-semibold text-[#786355] uppercase tracking-[0.14em] tabular-nums">
            Coordination Queue ({filtered.length})
          </div>
          {filtered.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedId(c.id)}
              className={`w-full text-left rounded-2xl p-4 border transition-all duration-150 cursor-pointer ${
                selectedId === c.id
                  ? "bg-[#FFFDF9] border-[#8B5E3C] shadow-sm ring-1 ring-[#8B5E3C]/20"
                  : "bg-white/80 border-[#E5DACB] hover:border-[#CBBBA7] hover:bg-white"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-[#3E2D23] tabular-nums">
                  {c.case_reference}
                </span>
                <StatusBadge value={c.urgency} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <StatusBadge value={c.status} />
                <span className="text-[11px] text-[#786355] font-medium">
                  Scenario {c.scenario_code}
                </span>
              </div>
              <div className="text-xs text-[#544135] mt-2 capitalize">
                {c.primary_category.replace(/_/g, " ")} · {c.request?.district}
              </div>
            </button>
          ))}
        </div>

        {/* Active Case Coordination Panel */}
        <div className="lg:col-span-8 space-y-5">
          {!detail ? (
            <div className="rounded-2xl sanctuary-card p-10 text-center text-sm text-[#786355]">
              Select a case from the queue to review, assemble a Care Team, and coordinate follow-up.
            </div>
          ) : (
            <div className="rounded-[28px] sanctuary-card-elevated p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1EAE0] pb-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-[#8B5E3C] uppercase tracking-[0.14em]">
                    Scenario {detail.case.scenario_code}: {detail.scenario_playbook.title}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#3E2D23] tabular-nums">
                    {detail.case.case_reference}
                  </h2>
                  <p className="text-xs text-[#544135] pt-0.5">
                    District: <strong>{detail.case.request?.district}</strong> · Language:{" "}
                    <strong>{detail.case.request?.preferred_language === "hi" ? "Hindi" : "English"}</strong> · Safe Contact:{" "}
                    <strong className="capitalize">
                      {(detail.case.request?.safe_contact_method || "").replace(/_/g, " ")}
                    </strong>{" "}
                    {detail.case.request?.safe_contact_time && `(${detail.case.request.safe_contact_time})`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {detail.case.assigned_coordinator_id !== user?.id && (
                    <button
                      type="button"
                      onClick={claimCase}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" /> Assign to Me
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={escalateCase}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#9E3E33] hover:bg-[#823228] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Escalate Case
                  </button>
                </div>
              </div>

              {/* Safe-Window & Cover-Script Guardrail Banner */}
              {(detail.case.request?.safe_contact_time || detail.case.request?.safe_cover_phrase) && (
                <div className="rounded-2xl bg-[#F6E8D5]/70 border border-[#E6CFAF] p-4 flex flex-wrap items-start justify-between gap-3 text-xs text-[#3E2D23]">
                  <div className="space-y-1">
                    <div className="font-semibold flex items-center gap-1.5 text-[#7D4E1D]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Safe-Contact &amp; Cover-Script Guardrail
                    </div>
                    {detail.case.request?.safe_contact_time && (
                      <p>
                        <strong>Safe Window:</strong> {detail.case.request.safe_contact_time}
                      </p>
                    )}
                    {detail.case.request?.safe_cover_phrase && (
                      <p>
                        <strong>Cover Phrase:</strong>{" "}
                        <span className="px-2 py-0.5 rounded bg-white border border-[#E6CFAF] font-semibold">
                          "{detail.case.request.safe_cover_phrase}"
                        </span>
                      </p>
                    )}
                  </div>
                  <span className="text-[11px] text-[#7D4E1D]">
                    Never reveal SAFENEST outside safe window
                  </span>
                </div>
              )}

              {detail.case.request?.description && (
                <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-4 text-sm text-[#3E2D23]">
                  <div className="text-xs font-semibold text-[#786355] mb-1">Request Description</div>
                  {detail.case.request.description}
                </div>
              )}

              {/* Status Update Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-xs font-medium"
                >
                  {ALL_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace(/_/g, " ")}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={updateStatus}
                  className="px-4 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Update Case Status
                </button>
              </div>

              {/* Active Multi-Professional Care Team & SLA Re-Routing Panel */}
              <div className="rounded-2xl bg-[#FFFDF9] border border-[#E5DACB] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-[#3E2D23] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#8B5E3C]" aria-hidden="true" />
                    Active Care Team &amp; Referral SLA ({detail.referrals.length})
                  </h3>
                  <span className="text-[11px] text-[#786355]">
                    Track parallel specialists, identity shield &amp; 48h check-ins
                  </span>
                </div>

                {detail.referrals.length === 0 ? (
                  <p className="text-xs text-[#786355]">
                    No referrals dispatched yet. Select one or more specialists below to assemble a Care Team.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {detail.referrals.map((r: any) => {
                      const needsReroute =
                        r.status === "pending" ||
                        r.checkin_status === "waiting" ||
                        r.checkin_status === "switch_requested";
                      return (
                        <div
                          key={r.id}
                          className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-3.5 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-sm text-[#3E2D23]">
                                {r.professional_name}{" "}
                                <span className="text-xs font-normal text-[#8B5E3C] capitalize">
                                  ({(r.care_role || r.professional_category || "").replace(/_/g, " ")})
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#786355]">
                                <span className="inline-flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-[#546B4D]" aria-hidden="true" />
                                  {r.identity_revealed ? "Contact Revealed by Survivor" : "Identity Shielded"}
                                </span>
                                {r.status === "pending" && (
                                  <span
                                    className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                                      r.is_sla_overdue ? "text-[#9E3E33]" : "text-[#786355]"
                                    }`}
                                  >
                                    <Clock className="w-3 h-3" aria-hidden="true" />
                                    {r.is_sla_overdue
                                      ? "SLA Overdue"
                                      : `SLA due in ${r.sla_hours_remaining}h`}
                                  </span>
                                )}
                                {r.checkin_status && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-semibold ${
                                      r.checkin_status === "connected"
                                        ? "bg-[#E2EDE0] text-[#2F5328]"
                                        : "bg-[#F5D6D2] text-[#8E2A20]"
                                    }`}
                                  >
                                    48h Check-In: {r.checkin_status.replace(/_/g, " ")}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge value={r.status} />
                              {needsReroute && matches.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => rerouteToNextMatch(r.id, r.professional_id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#3E2D23] hover:bg-[#544135] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                >
                                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                  Re-route to Next Match
                                </button>
                              )}
                            </div>
                          </div>
                          {r.checkin_note && (
                            <p className="text-xs text-[#8E2A20] bg-[#F9E7E5] px-2.5 py-1.5 rounded-lg">
                              Survivor check-in note: {r.checkin_note}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Warm Handoff Dossier + Parallel Care Team Matching Engine */}
              <div className="rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-[#3E2D23] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#8B5E3C]" aria-hidden="true" />
                    Warm Handoff Dossier &amp; Care Team Matching
                  </h3>
                  <span className="text-[11px] text-[#786355]">
                    Tell your story once · Human review required
                  </span>
                </div>

                <div className="rounded-xl bg-white border border-[#E5DACB] p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-[#3E2D23]">
                    Warm Handoff Dossier (sent to selected specialists)
                  </div>
                  <textarea
                    rows={2}
                    value={dossierSummary}
                    onChange={(e) => setDossierSummary(e.target.value)}
                    placeholder="Concise, trauma-informed summary so the survivor does not have to repeat their story..."
                    className="w-full rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={dossierSafetyNotes}
                    onChange={(e) => setDossierSafetyNotes(e.target.value)}
                    placeholder="Key safety notes & contact instructions for professionals..."
                    className="w-full rounded-xl border border-[#D8CBB9] px-3 py-2 text-xs"
                  />
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#544135]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shareDesc}
                        onChange={(e) => setShareDesc(e.target.checked)}
                      />
                      Share full description
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shareWindow}
                        onChange={(e) => setShareWindow(e.target.checked)}
                      />
                      Share safe contact window
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shareCover}
                        onChange={(e) => setShareCover(e.target.checked)}
                      />
                      Share cover phrase
                    </label>
                  </div>
                </div>

                <input
                  type="text"
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  placeholder="Optional short coordinator note for this referral..."
                  className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-xs"
                />

                {matches.length === 0 ? (
                  <p className="text-xs text-[#786355]">
                    No additional eligible verified professionals available. Escalate or direct to verified national helplines.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {matches.map((m) => {
                      const checked = selectedTeamIds.includes(m.professional.id);
                      return (
                        <div
                          key={m.professional.id}
                          className={`rounded-xl bg-white border p-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                            checked ? "border-[#8B5E3C] ring-1 ring-[#8B5E3C]/20" : "border-[#E5DACB]"
                          }`}
                        >
                          <label className="flex items-start gap-2.5 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleTeamMember(m.professional.id)}
                              className="mt-1"
                            />
                            <div className="space-y-0.5">
                              <div className="font-semibold text-sm text-[#3E2D23]">
                                {m.professional.full_name}{" "}
                                <span className="text-xs font-normal text-[#8B5E3C]">
                                  ({m.professional.category.replace(/_/g, " ")} · Match {m.score}%)
                                </span>
                              </div>
                              <div className="text-[11px] text-[#544135]">{m.reasons.join(" · ")}</div>
                            </div>
                          </label>
                          <button
                            type="button"
                            onClick={() => sendReferral(m.professional.id)}
                            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#546B4D] hover:bg-[#43563D] text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Send className="w-3.5 h-3.5" aria-hidden="true" /> Send Referral
                          </button>
                        </div>
                      );
                    })}

                    {selectedTeamIds.length > 0 && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={sendParallelCareTeam}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                        >
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          Send Parallel Care Team Referrals ({selectedTeamIds.length})
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Internal Coordinator Notes (never shown to victims) */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-[#3E2D23]">
                  Internal Coordinator Notes (Staff Only)
                </h3>
                <form onSubmit={addNote} className="space-y-2">
                  <textarea
                    rows={2}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="Document follow-up, safety assessment, or referral coordination..."
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-xs"
                  />
                  <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[#9E3E33] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={noteAlert}
                        onChange={(e) => setNoteAlert(e.target.checked)}
                      />
                      Flag as safeguarding alert
                    </label>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Add Internal Note
                    </button>
                  </div>
                </form>
                <div className="space-y-1.5">
                  {detail.coordinator_notes.map((n: any) => (
                    <div
                      key={n.id}
                      className={`rounded-xl p-3 text-xs border ${
                        n.is_safeguarding_alert
                          ? "bg-[#F9E7E5] border-[#9E3E33]"
                          : "bg-[#FAF6F0] border-[#E5DACB]"
                      }`}
                    >
                      <div className="font-semibold text-[#3E2D23] tabular-nums">
                        {n.author_name} · {new Date(n.created_at).toLocaleString()}
                      </div>
                      <p className="text-[#544135] mt-0.5">{n.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <CaseMessaging
                caseId={detail.case.id}
                messages={detail.messages}
                onSent={() => loadDetail(detail.case.id)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
