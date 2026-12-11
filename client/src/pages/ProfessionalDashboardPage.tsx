import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Clock, FileText, Lock, ShieldCheck, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { CaseMessaging } from "../components/CaseMessaging";
import { StatusBadge } from "../components/StatusBadge";

export const ProfessionalDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [caseDetail, setCaseDetail] = useState<any>(null);
  const [avail, setAvail] = useState("available");
  const [availNotes, setAvailNotes] = useState("");
  const [noteByRef, setNoteByRef] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const load = async () => {
    const res = await apiRequest<any>("/professionals/me/referrals");
    setProfile(res.professional);
    setReferrals(res.referrals || []);
    if (res.professional) {
      setAvail(res.professional.availability_status);
      setAvailNotes(res.professional.availability_notes || "");
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const loadCase = async (caseId: string) => {
    setActiveCaseId(caseId);
    const res = await apiRequest(`/cases/${caseId}`);
    setCaseDetail(res);
  };

  const updateAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/professionals/availability", {
      method: "PATCH",
      body: { availability_status: avail, availability_notes: availNotes },
    });
    setBanner("Availability updated.");
    await load();
  };

  const respond = async (refId: string, decision: "accepted" | "declined" | "completed") => {
    await apiRequest(`/professionals/referrals/${refId}`, {
      method: "PATCH",
      body: { decision, note: noteByRef[refId] || undefined },
    });
    setBanner(`Referral marked as ${decision}.`);
    await load();
    if (activeCaseId) await loadCase(activeCaseId);
  };

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-[28px] sanctuary-card-elevated p-8 space-y-4">
          <h1 className="font-display text-3xl font-medium text-[#3E2D23]">
            Complete Your Professional Onboarding
          </h1>
          <p className="text-sm text-[#544135] leading-relaxed">
            Submit your credentials so a SAFENEST administrator can verify your profile before you receive referrals.
          </p>
          <Link
            to="/register-professional"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold transition-colors"
          >
            Submit Credentials
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
            Verified Professional Workspace ({profile.category.replace(/_/g, " ")})
          </p>
          <h1 className="font-display text-3xl font-medium text-[#3E2D23]">{user?.display_name}</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#786355]">Verification:</span>
          <StatusBadge value={profile.verification_status} />
        </div>
      </div>

      {banner && (
        <div className="rounded-xl bg-[#E8F0E6] border border-[#C5DBBF] px-4 py-3 text-sm text-[#2F5328]">
          {banner}
        </div>
      )}

      {/* Availability Control */}
      <form
        onSubmit={updateAvailability}
        className="rounded-2xl sanctuary-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-[#544135] mb-1">
            Availability Status
          </label>
          <select
            value={avail}
            onChange={(e) => setAvail(e.target.value)}
            className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
          >
            <option value="available">Available for Referrals</option>
            <option value="limited">Limited Capacity</option>
            <option value="unavailable">Temporarily Unavailable</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#544135] mb-1">
            Availability Notes
          </label>
          <input
            value={availNotes}
            onChange={(e) => setAvailNotes(e.target.value)}
            className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold py-2 px-4 transition-colors cursor-pointer"
        >
          Update Availability
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Incoming & Assigned Referrals */}
        <div className="lg:col-span-6 space-y-3">
          <h2 className="font-display text-2xl font-medium text-[#3E2D23]">
            My Referrals ({referrals.length})
          </h2>
          {referrals.length === 0 ? (
            <div className="rounded-2xl sanctuary-card p-6 text-sm text-[#786355]">
              No referrals assigned yet. Professionals can view only cases explicitly referred to them.
            </div>
          ) : (
            referrals.map((r) => (
              <div key={r.id} className="rounded-2xl sanctuary-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-base text-[#3E2D23] tabular-nums">
                      {r.case_reference}
                    </div>
                    <div className="text-xs text-[#786355] capitalize mt-0.5">
                      {r.case_category?.replace(/_/g, " ")} · {r.case_district} ·{" "}
                      {r.case_language === "hi" ? "Hindi" : "English"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {r.case_urgency && <StatusBadge value={r.case_urgency} />}
                    <StatusBadge value={r.status} />
                  </div>
                </div>

                {/* SLA + Identity Shield Status Strip */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#544135]">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <Lock className="w-3.5 h-3.5 text-[#546B4D]" aria-hidden="true" />
                    {r.identity_revealed
                      ? "Survivor approved safe contact reveal"
                      : "Identity shielded — in-app relay only"}
                  </span>
                  {r.status === "pending" && (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                        r.is_sla_overdue ? "text-[#9E3E33]" : "text-[#786355]"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      {r.is_sla_overdue
                        ? "Response SLA overdue"
                        : `Respond within ${r.sla_hours_remaining}h`}
                    </span>
                  )}
                </div>

                {/* Warm Handoff Dossier */}
                {r.handoff_dossier ? (
                  <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-3.5 space-y-1.5 text-xs text-[#3E2D23]">
                    <div className="font-semibold flex items-center gap-1.5 text-[#8B5E3C]">
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      Warm Handoff Dossier (Coordinator Prepared)
                    </div>
                    <p className="leading-relaxed text-[#544135]">{r.handoff_dossier.summary}</p>
                    {r.handoff_dossier.key_safety_notes && (
                      <p className="text-[11.5px] text-[#7D4E1D] bg-[#F6E8D5]/70 px-2.5 py-1.5 rounded-lg">
                        <strong>Safety Notes:</strong> {r.handoff_dossier.key_safety_notes}
                      </p>
                    )}
                  </div>
                ) : (
                  r.coordinator_brief && (
                    <p className="text-xs text-[#544135] bg-[#FAF6F0] p-3 rounded-xl border border-[#E5DACB]">
                      <strong>Coordinator Brief:</strong> {r.coordinator_brief}
                    </p>
                  )
                )}

                {/* Safe-Window & Cover-Script Guardrail */}
                {(r.case_safe_contact_time || r.case_safe_cover_phrase) && (
                  <div className="rounded-xl bg-[#F6E8D5]/60 border border-[#E6CFAF] p-3 text-xs text-[#3E2D23] space-y-1">
                    <div className="font-semibold text-[#7D4E1D] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Safe-Contact &amp; Cover-Script Guardrail
                    </div>
                    {r.case_safe_contact_time && (
                      <div>
                        <strong>Safe Window:</strong> {r.case_safe_contact_time}
                      </div>
                    )}
                    {r.case_safe_cover_phrase && (
                      <div>
                        <strong>Cover Phrase:</strong>{" "}
                        <span className="font-semibold">"{r.case_safe_cover_phrase}"</span>
                      </div>
                    )}
                  </div>
                )}

                <input
                  type="text"
                  value={noteByRef[r.id] || ""}
                  onChange={(e) => setNoteByRef((prev) => ({ ...prev, [r.id]: e.target.value }))}
                  placeholder="Optional response / follow-up note..."
                  className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-xs"
                />

                <div className="flex flex-wrap gap-2">
                  {r.status === "pending" && (
                    <>
                      <button
                        type="button"
                        onClick={() => respond(r.id, "accepted")}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#546B4D] hover:bg-[#43563D] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" /> Accept Referral
                      </button>
                      <button
                        type="button"
                        onClick={() => respond(r.id, "declined")}
                        className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#9E3E33] hover:bg-[#823228] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" /> Decline
                      </button>
                    </>
                  )}
                  {r.status === "accepted" && (
                    <>
                      <button
                        type="button"
                        onClick={() => loadCase(r.case_id)}
                        className="px-3.5 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Open Case &amp; Messaging
                      </button>
                      <button
                        type="button"
                        onClick={() => respond(r.id, "completed")}
                        className="px-3.5 py-2 rounded-xl border border-[#546B4D] text-[#2F5328] hover:bg-[#E8F0E6] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Selected Accepted Case Messaging */}
        <div className="lg:col-span-6">
          {!caseDetail ? (
            <div className="rounded-2xl sanctuary-card p-8 text-center text-sm text-[#786355]">
              Accept a referral and click <strong>Open Case &amp; Messaging</strong> to communicate securely with authorized participants.
            </div>
          ) : (
            <div className="rounded-[28px] sanctuary-card-elevated p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-medium text-[#3E2D23] tabular-nums">
                  {caseDetail.case.case_reference}
                </h3>
                <StatusBadge value={caseDetail.case.status} />
              </div>

              <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-3.5 text-xs text-[#544135] space-y-1">
                <div>
                  Safe Contact Method:{" "}
                  <strong className="capitalize text-[#3E2D23]">
                    {(caseDetail.case.request?.safe_contact_method || "").replace(/_/g, " ")}
                  </strong>{" "}
                  {caseDetail.case.request?.safe_contact_time &&
                    `(${caseDetail.case.request.safe_contact_time})`}
                </div>
                {caseDetail.case.request?.safe_cover_phrase && (
                  <div>
                    Cover Phrase:{" "}
                    <strong className="text-[#3E2D23]">
                      "{caseDetail.case.request.safe_cover_phrase}"
                    </strong>
                  </div>
                )}
                <div className="pt-1">
                  {caseDetail.case.request?.contact_redacted ? (
                    <span className="inline-flex items-center gap-1 text-[#7D4E1D] font-medium">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      Direct contact details are shielded until the survivor approves reveal. Use in-app messaging below.
                    </span>
                  ) : caseDetail.case.request?.safe_contact_value ? (
                    <span className="inline-flex items-center gap-1 text-[#2F5328] font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Approved Safe Contact: {caseDetail.case.request.safe_contact_value}
                    </span>
                  ) : null}
                </div>
              </div>

              <CaseMessaging
                caseId={caseDetail.case.id}
                messages={caseDetail.messages}
                onSent={() => loadCase(caseDetail.case.id)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
