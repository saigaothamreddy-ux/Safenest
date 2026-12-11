import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileUp,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";
import { CaseMessaging } from "../components/CaseMessaging";
import { StatusBadge } from "../components/StatusBadge";

export const VictimDashboardPage: React.FC = () => {
  const { user, victimProfile, refreshMe } = useAuth();
  const [cases, setCases] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showPrefs, setShowPrefs] = useState(false);

  const [prefDistrict, setPrefDistrict] = useState(victimProfile?.district || "Bengaluru Urban");
  const [prefMethod, setPrefMethod] = useState(victimProfile?.safe_contact_method || "in_app");
  const [prefTime, setPrefTime] = useState(victimProfile?.safe_contact_time || "");
  const [prefDays, setPrefDays] = useState(String(victimProfile?.data_retention_days || 180));
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const loadCases = async () => {
    const [cRes, nRes] = await Promise.all([
      apiRequest<{ cases: any[] }>("/cases"),
      apiRequest<{ notifications: any[] }>("/notifications"),
    ]);
    setCases(cRes.cases || []);
    setNotifications(nRes.notifications || []);
    if (!selectedId && cRes.cases?.length) {
      setSelectedId(cRes.cases[0].id);
    }
  };

  const loadDetail = async (id: string) => {
    const res = await apiRequest(`/cases/${id}`);
    setDetail(res);
  };

  useEffect(() => {
    loadCases().catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId).catch(() => {});
  }, [selectedId]);

  const handleContinuation = async (continueSupport: boolean) => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/continuation`, {
      method: "POST",
      body: { continue_support: continueSupport },
    });
    setStatusNotice(
      continueSupport
        ? "Thank you. Your support is now active with the assigned professional."
        : "Your support request has been closed as requested."
    );
    await loadCases();
    await loadDetail(selectedId);
  };

  const toggleIdentityReveal = async (referralId: string, reveal: boolean) => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/referrals/${referralId}/reveal-identity`, {
      method: "POST",
      body: { reveal },
    });
    setStatusNotice(
      reveal
        ? "Direct safe contact details unlocked for this verified professional."
        : "Contact shield restored — this professional can reach you via in-app relay only."
    );
    await loadDetail(selectedId);
  };

  const submitCheckin = async (
    referralId: string,
    outcome: "connected" | "waiting" | "switch_requested"
  ) => {
    if (!selectedId) return;
    await apiRequest(`/cases/${selectedId}/referrals/${referralId}/checkin`, {
      method: "POST",
      body: { outcome },
    });
    setStatusNotice(
      outcome === "connected"
        ? "Thank you for checking in. We are glad you connected safely."
        : outcome === "waiting"
          ? "Your coordinator has been discreetly alerted to follow up on your behalf."
          : "Your coordinator has been alerted to match you with a different verified professional."
    );
    await loadCases();
    await loadDetail(selectedId);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await apiRequest(`/cases/${selectedId}/attachments`, {
        method: "POST",
        body: fd,
        isFormData: true,
      });
      setStatusNotice("Optional private file uploaded securely.");
      await loadDetail(selectedId);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : "Upload failed.");
    }
  };

  const savePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest("/auth/preferences", {
      method: "PUT",
      body: {
        district: prefDistrict,
        safe_contact_method: prefMethod,
        safe_contact_time: prefTime || null,
        data_retention_days: Number(prefDays),
      },
    });
    await refreshMe();
    setStatusNotice("Safe contact & privacy preferences saved.");
    setShowPrefs(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
            Help Seeker Workspace
          </p>
          <h1 className="font-display text-3xl font-medium text-[#3E2D23]">
            Welcome, {user?.display_name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPrefs((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8CBB9] bg-[#FFFDF9] hover:bg-[#F1EAE0] text-sm font-semibold text-[#3E2D23] transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" /> Privacy Preferences
          </button>
          <Link
            to="/request-support"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" /> New Support Request
          </Link>
        </div>
      </div>

      {statusNotice && (
        <div className="rounded-xl bg-[#E8F0E6] border border-[#C5DBBF] px-4 py-3 text-sm text-[#2F5328]">
          {statusNotice}
        </div>
      )}

      {showPrefs && (
        <form
          onSubmit={savePrefs}
          className="rounded-2xl sanctuary-card p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">District</label>
            <input
              value={prefDistrict}
              onChange={(e) => setPrefDistrict(e.target.value)}
              className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">
              Safe Contact Method
            </label>
            <select
              value={prefMethod}
              onChange={(e) => setPrefMethod(e.target.value)}
              className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
            >
              <option value="in_app">In-App Only</option>
              <option value="email">Safe Email</option>
              <option value="phone">Safe Phone</option>
              <option value="sms">Discreet SMS</option>
              <option value="none">Do Not Contact</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">
              Safe Contact Window
            </label>
            <input
              value={prefTime}
              onChange={(e) => setPrefTime(e.target.value)}
              placeholder="e.g. 11 AM – 3 PM"
              className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={30}
              max={1825}
              value={prefDays}
              onChange={(e) => setPrefDays(e.target.value)}
              className="w-24 rounded-xl border border-[#D8CBB9] bg-white px-2 py-2 text-sm"
              title="Retention days"
            />
            <button
              type="submit"
              className="flex-1 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold px-4 py-2 transition-colors cursor-pointer"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Case List & Notifications */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl sanctuary-card p-4 space-y-3">
            <h2 className="font-semibold text-sm text-[#3E2D23]">
              My Support Requests ({cases.length})
            </h2>
            {cases.length === 0 ? (
              <p className="text-xs text-[#786355]">You have no support requests yet.</p>
            ) : (
              <div className="space-y-2">
                {cases.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                      selectedId === c.id
                        ? "bg-[#FAF6F0] border-[#8B5E3C] ring-1 ring-[#8B5E3C]/20"
                        : "bg-white border-[#E5DACB] hover:bg-[#FAF6F0]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#3E2D23] tabular-nums">
                        {c.case_reference}
                      </span>
                      <StatusBadge value={c.status} />
                    </div>
                    <div className="text-xs text-[#786355] mt-1 capitalize">
                      {c.primary_category.replace(/_/g, " ")} ·{" "}
                      {new Date(c.created_at).toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl sanctuary-card p-4 space-y-2.5">
            <h2 className="font-semibold text-sm text-[#3E2D23] flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#8B5E3C]" aria-hidden="true" /> Discreet Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#786355]">No notifications.</p>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <div key={n.id} className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB]/70 p-2.5 text-xs">
                  <div className="font-semibold text-[#3E2D23]">{n.title}</div>
                  <div className="text-[#544135] mt-0.5">{n.discreet_message}</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right: Selected Case Details */}
        <div className="lg:col-span-8 space-y-5">
          {!detail ? (
            <div className="rounded-2xl sanctuary-card p-10 text-center text-sm text-[#786355]">
              Select a support request to view status, coordinator updates, referrals, and safe messaging.
            </div>
          ) : (
            <div className="rounded-[28px] sanctuary-card-elevated p-6 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F1EAE0] pb-4">
                <div className="space-y-1">
                  <div className="text-[11px] uppercase tracking-[0.14em] text-[#8B5E3C] font-semibold">
                    Scenario {detail.case.scenario_code}: {detail.scenario_playbook.title}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#3E2D23] tabular-nums">
                    {detail.case.case_reference}
                  </h2>
                  <p className="text-xs text-[#786355] mt-0.5">
                    Assigned Coordinator:{" "}
                    <strong className="text-[#3E2D23]">
                      {detail.case.assigned_coordinator_name || "Awaiting assignment"}
                    </strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge value={detail.case.status} />
                  <StatusBadge value={detail.case.urgency} />
                </div>
              </div>

              {/* Safe Window & Cover Phrase Summary */}
              {(detail.case.request?.safe_contact_time || detail.case.request?.safe_cover_phrase) && (
                <div className="rounded-2xl bg-[#F6E8D5]/60 border border-[#E6CFAF] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#3E2D23]">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#7D4E1D] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[#7D4E1D]">Your Active Safety Guardrails</div>
                      {detail.case.request?.safe_contact_time && (
                        <div>Safe window: {detail.case.request.safe_contact_time}</div>
                      )}
                      {detail.case.request?.safe_cover_phrase && (
                        <div>
                          Cover phrase:{" "}
                          <span className="font-semibold">"{detail.case.request.safe_cover_phrase}"</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#7D4E1D]">Shared only per your consent</span>
                </div>
              )}

              {/* Victim Control Actions */}
              {detail.case.status !== "closed_by_user" && (
                <div className="rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#544135]">
                    <strong>You stay in control:</strong> Confirm continuing once a professional accepts, or close your request anytime.
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detail.case.status === "professional_assigned" && (
                      <button
                        type="button"
                        onClick={() => handleContinuation(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#546B4D] hover:bg-[#43563D] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Confirm &amp; Continue Support
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleContinuation(false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#D8CBB9] bg-white hover:bg-[#F9E7E5] text-[#9E3E33] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" /> Close Request
                    </button>
                  </div>
                </div>
              )}

              {/* Care Team Referrals: Staged Identity Reveal + 48-Hour Check-In */}
              <div className="space-y-3">
                <h3 className="font-semibold text-sm text-[#3E2D23]">
                  Your Verified Care Team &amp; Referrals ({detail.referrals.length})
                </h3>
                {detail.referrals.length === 0 ? (
                  <p className="text-xs text-[#786355]">
                    No referrals sent yet. Your coordinator is reviewing suitable verified professionals.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {detail.referrals.map((r: any) => (
                      <div
                        key={r.id}
                        className="rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-sm text-[#3E2D23]">
                              {r.professional_name}{" "}
                              <span className="text-xs font-normal text-[#8B5E3C] capitalize">
                                ({(r.care_role || r.professional_category || "").replace(/_/g, " ")})
                              </span>
                            </div>
                            {r.professional_response_note && (
                              <p className="text-xs text-[#544135] mt-1">
                                {r.professional_response_note}
                              </p>
                            )}
                          </div>
                          <StatusBadge value={r.status} />
                        </div>

                        {/* Staged Identity Reveal Consent Gate */}
                        {["pending", "accepted"].includes(r.status) && (
                          <div className="rounded-xl bg-white border border-[#E5DACB] p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                            <div className="space-y-0.5">
                              <div className="font-semibold text-[#3E2D23] flex items-center gap-1.5">
                                {r.identity_revealed ? (
                                  <Eye className="w-3.5 h-3.5 text-[#546B4D]" aria-hidden="true" />
                                ) : (
                                  <EyeOff className="w-3.5 h-3.5 text-[#8B5E3C]" aria-hidden="true" />
                                )}
                                {r.identity_revealed
                                  ? "Safe Contact Details Revealed"
                                  : "Identity Shield Active (In-App Relay Only)"}
                              </div>
                              <p className="text-[11px] text-[#786355]">
                                {r.identity_revealed
                                  ? "This professional can see your safe contact details. You can revoke access anytime."
                                  : "Your phone/email stays hidden until you choose to unlock it for this specialist."}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleIdentityReveal(r.id, !r.identity_revealed)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                r.identity_revealed
                                  ? "border border-[#D8CBB9] bg-[#FAF6F0] text-[#9E3E33] hover:bg-[#F9E7E5]"
                                  : "bg-[#3E2D23] hover:bg-[#544135] text-white"
                              }`}
                            >
                              {r.identity_revealed ? "Revoke Contact Access" : "Approve Contact Reveal"}
                            </button>
                          </div>
                        )}

                        {/* 48-Hour Discreet Connection Check-In */}
                        {r.status === "accepted" && (
                          <div className="rounded-xl bg-[#FFFDF9] border border-[#E5DACB] p-3 space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#3E2D23]">
                                48-Hour Connection Check-In: Did you connect safely?
                              </span>
                              {r.checkin_status && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F1EAE0] text-[#544135] font-medium capitalize">
                                  Recorded: {r.checkin_status.replace(/_/g, " ")}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => submitCheckin(r.id, "connected")}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                                  r.checkin_status === "connected"
                                    ? "bg-[#546B4D] text-white"
                                    : "bg-[#E8F0E6] text-[#2F5328] hover:bg-[#DCE9D8]"
                                }`}
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                Connected &amp; Supported
                              </button>
                              <button
                                type="button"
                                onClick={() => submitCheckin(r.id, "waiting")}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                                  r.checkin_status === "waiting"
                                    ? "bg-[#8B5E3C] text-white"
                                    : "bg-[#F6E8D5] text-[#7D4E1D] hover:bg-[#EEDAC0]"
                                }`}
                              >
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                Still Waiting
                              </button>
                              <button
                                type="button"
                                onClick={() => submitCheckin(r.id, "switch_requested")}
                                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                                  r.checkin_status === "switch_requested"
                                    ? "bg-[#9E3E33] text-white"
                                    : "bg-[#F9E7E5] text-[#8E2A20] hover:bg-[#F3D7D3]"
                                }`}
                              >
                                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                                Request Different Professional
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Optional Private File Upload */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#D8CBB9] p-3.5">
                <div className="text-xs text-[#544135]">
                  <strong>Optional Private Files ({detail.attachments.length}):</strong> Never required. PDF/PNG/JPG/TXT up to 10MB.
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F1EAE0] hover:bg-[#E5DACB] text-[#3E2D23] text-xs font-semibold transition-colors cursor-pointer">
                  <FileUp className="w-3.5 h-3.5" aria-hidden="true" /> Upload Optional File
                  <input type="file" onChange={handleUpload} className="hidden" />
                </label>
              </div>

              {/* Secure Human Messaging */}
              <CaseMessaging
                caseId={detail.case.id}
                messages={detail.messages}
                onSent={() => loadDetail(detail.case.id)}
              />

              {/* Status Timeline */}
              <div className="space-y-2">
                <h3 className="font-semibold text-sm text-[#3E2D23]">Case Timeline</h3>
                <div className="space-y-1.5 text-xs text-[#544135]">
                  {detail.history.map((h: any) => (
                    <div key={h.id} className="flex flex-wrap items-center gap-2">
                      <StatusBadge value={h.to_status} />
                      <span>{h.reason || "Status updated"}</span>
                      <span className="text-[#786355] ml-auto tabular-nums">
                        {new Date(h.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
