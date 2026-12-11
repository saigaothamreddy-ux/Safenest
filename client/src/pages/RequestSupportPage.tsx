import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, PhoneCall, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

const ABUSE_OPTIONS = [
  ["physical_violence", "Physical violence"],
  ["sexual_abuse", "Sexual abuse"],
  ["emotional_abuse", "Emotional abuse"],
  ["psychological_abuse", "Psychological abuse"],
  ["financial_abuse", "Financial abuse"],
  ["technology_facilitated_abuse", "Technology-facilitated abuse"],
  ["child_abuse", "Child abuse"],
  ["elder_abuse_or_neglect", "Elder abuse or neglect"],
  ["other_concerns", "Other concerns"],
];

const SUPPORT_OPTIONS = [
  ["emergency_assistance", "Emergency assistance"],
  ["legal_advice", "Legal advice"],
  ["counselling", "Counselling"],
  ["medical_assistance", "Medical assistance"],
  ["shelter", "Shelter"],
  ["social_worker", "Social worker"],
  ["digital_safety", "Digital safety"],
  ["general_guidance", "General guidance"],
];

export const RequestSupportPage: React.FC = () => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [abuseTypes, setAbuseTypes] = useState<string[]>([]);
  const [supportNeeded, setSupportNeeded] = useState<string[]>([]);
  const [urgency, setUrgency] = useState<string>("non_emergency");
  const [isAnonymous, setIsAnonymous] = useState(!user);
  const [isThirdParty, setIsThirdParty] = useState(false);
  const [thirdPartyRel, setThirdPartyRel] = useState("");
  const [infoBasis, setInfoBasis] = useState<"firsthand" | "suspected">("firsthand");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [district, setDistrict] = useState("Bengaluru Urban");
  const [contactMethod, setContactMethod] = useState("in_app");
  const [contactValue, setContactValue] = useState("");
  const [contactTime, setContactTime] = useState("");
  const [coverPhrase, setCoverPhrase] = useState("");
  const [description, setDescription] = useState("");
  const [consentData, setConsentData] = useState(false);
  const [consentLimits, setConsentLimits] = useState(false);
  const [consentContact, setConsentContact] = useState(true);

  const [aiHelper, setAiHelper] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<any>(null);

  const toggle = (list: string[], setList: (v: string[]) => void, val: string) => {
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);
  };

  const runAssistant = async () => {
    if (description.trim().length < 8) return;
    setAiLoading(true);
    try {
      const res = await apiRequest<any>("/assistant/categorize", {
        method: "POST",
        body: { description, language },
      });
      setAiHelper(res);
      if (abuseTypes.length === 0 && res.suggested_abuse_types?.length) {
        setAbuseTypes(res.suggested_abuse_types);
      }
      if (supportNeeded.length === 0 && res.suggested_support_needs?.length) {
        setSupportNeeded(res.suggested_support_needs);
      }
    } catch {
      // non-blocking helper
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest("/requests", {
        method: "POST",
        body: {
          abuse_types: abuseTypes,
          support_needed: supportNeeded,
          urgency,
          is_anonymous: isAnonymous,
          is_third_party_report: isThirdParty,
          third_party_relationship: isThirdParty ? thirdPartyRel : undefined,
          information_basis: isThirdParty ? infoBasis : undefined,
          preferred_language: language,
          district,
          safe_contact_method: contactMethod,
          safe_contact_value: contactValue || undefined,
          safe_contact_time: contactTime || undefined,
          safe_cover_phrase: coverPhrase.trim() || undefined,
          description: description || undefined,
          ai_suggested_categories: aiHelper?.suggested_support_needs || [],
          consent: {
            data_collection_accepted: consentData,
            confidentiality_limits_acknowledged: consentLimits,
            safe_contact_authorized: consentContact,
          },
        },
      });
      setSubmitted(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="rounded-3xl bg-white border border-[#E5DACB] p-8 space-y-5">
          <div className="flex items-center gap-3 text-[#546B4D]">
            <CheckCircle2 className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold text-[#3E2D23]">Support Request Received</h1>
              <p className="text-sm text-[#544135]">
                Queued for human coordinator review — Scenario {submitted.scenario_playbook.code}: {submitted.scenario_playbook.title}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-5">
            <div>
              <div className="text-[11px] uppercase tracking-[0.14em] text-[#786355] font-medium">Case Reference</div>
              <div className="font-display text-2xl font-semibold text-[#3E2D23] mt-1 tabular-nums">{submitted.reference_code}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-[0.14em] text-[#786355] font-medium">Private Access PIN</div>
              <div className="font-display text-2xl font-semibold text-[#8B5E3C] mt-1 tabular-nums">{submitted.access_pin}</div>
            </div>
            <p className="sm:col-span-2 text-xs text-[#544135] leading-relaxed">{submitted.notice}</p>
          </div>

          <div className="space-y-2">
            <h2 className="font-semibold text-[#3E2D23]">Recommended Next Steps</h2>
            <ul className="list-disc pl-5 text-sm text-[#544135] space-y-1">
              {submitted.scenario_playbook.immediateActions.map((a: string) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            <p className="text-xs text-[#786355] pt-1">{submitted.scenario_playbook.safeguardingNotice}</p>
          </div>

          {submitted.recommended_helplines?.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-semibold text-[#3E2D23]">Verified Helplines Available Now</h2>
              <div className="flex flex-wrap gap-2">
                {submitted.recommended_helplines.map((h: any) => (
                  <a
                    key={h.id}
                    href={`tel:${h.number}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold"
                  >
                    <PhoneCall className="w-4 h-4" />
                    {h.number} — {h.name}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            {user ? (
              <Link to="/dashboard/user" className="px-5 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
                View in My Dashboard
              </Link>
            ) : (
              <Link to="/get-help" className="px-5 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
                Track with Reference &amp; PIN
              </Link>
            )}
            <Link to="/safety-planning" className="px-5 py-2.5 rounded-xl border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold">
              Open Safety Planner
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="space-y-2 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
          5-Step Confidential Intake
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#3E2D23]">
          Request Human Support
        </h1>
        <p className="text-sm text-[#544135] leading-relaxed">
          You can submit an initial enquiry without creating an account. We never require photographs, medical records, or identity documents.
        </p>
      </div>

      {/* Step Indicator */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {["1. Concern", "2. Support", "3. Urgency", "4. Details", "5. Consent"].map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx + 1)}
            className={`py-2.5 px-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              step === idx + 1
                ? "bg-[#3E2D23] text-white border-[#3E2D23] shadow-xs"
                : step > idx + 1
                  ? "bg-[#E5DACB]/90 text-[#3E2D23] border-[#D8CBB9]"
                  : "bg-[#FFFDF9] text-[#786355] border-[#E5DACB] hover:border-[#8B5E3C]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="rounded-[28px] sanctuary-card-elevated p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#3E2D23]">Step 1: What type of harm or concern are you facing?</h2>
            <p className="text-sm text-[#544135]">Select one or more options that apply.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ABUSE_OPTIONS.map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => toggle(abuseTypes, setAbuseTypes, val)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm font-medium cursor-pointer ${
                    abuseTypes.includes(val)
                      ? "bg-[#3E2D23] text-white border-[#3E2D23]"
                      : "bg-[#FAF6F0] text-[#3E2D23] border-[#E5DACB] hover:border-[#8B5E3C]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#3E2D23]">Step 2: What support would help most right now?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SUPPORT_OPTIONS.map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => toggle(supportNeeded, setSupportNeeded, val)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm font-medium cursor-pointer ${
                    supportNeeded.includes(val)
                      ? "bg-[#3E2D23] text-white border-[#3E2D23]"
                      : "bg-[#FAF6F0] text-[#3E2D23] border-[#E5DACB] hover:border-[#8B5E3C]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#3E2D23]">Step 3: How urgent is the situation?</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["immediate_danger", "Immediate danger right now", "Physical safety at immediate risk"],
                ["urgent", "Urgent assistance needed", "Need coordinator review as soon as possible"],
                ["non_emergency", "Non-emergency support", "Want to speak with a lawyer, counsellor, or social worker"],
                ["information_only", "Information & options only", "Exploring safe options privately"],
              ].map(([val, title, sub]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setUrgency(val)}
                  className={`text-left p-4 rounded-xl border cursor-pointer ${
                    urgency === val
                      ? val === "immediate_danger"
                        ? "bg-[#9E3E33] text-white border-[#9E3E33]"
                        : "bg-[#3E2D23] text-white border-[#3E2D23]"
                      : "bg-[#FAF6F0] text-[#3E2D23] border-[#E5DACB]"
                  }`}
                >
                  <div className="font-semibold text-sm">{title}</div>
                  <div className={`text-xs mt-0.5 ${urgency === val ? "text-white/85" : "text-[#786355]"}`}>{sub}</div>
                </button>
              ))}
            </div>

            {urgency === "immediate_danger" && (
              <div className="rounded-2xl bg-[#F9E7E5] border border-[#9E3E33] p-5 space-y-3">
                <div className="flex items-center gap-2 font-bold text-[#9E3E33]">
                  <AlertTriangle className="w-5 h-5" />
                  Immediate Danger — Please Contact Emergency Services First
                </div>
                <p className="text-sm text-[#3E2D23]">
                  Do not wait for an online form response if someone is in immediate danger. Call verified emergency numbers directly:
                </p>
                <div className="flex flex-wrap gap-2">
                  <a href="tel:112" className="px-4 py-2 rounded-xl bg-[#9E3E33] text-white font-bold text-sm">
                    Call 112 (Emergency)
                  </a>
                  <a href="tel:181" className="px-4 py-2 rounded-xl bg-[#3E2D23] text-white font-semibold text-sm">
                    Call 181 (Women)
                  </a>
                  <a href="tel:1098" className="px-4 py-2 rounded-xl bg-[#3E2D23] text-white font-semibold text-sm">
                    Call 1098 (Child)
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#3E2D23]">Step 4: Only Necessary Details &amp; Safe Contact</h2>

            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-sm text-[#3E2D23]">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                />
                Submit anonymously (no account link)
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-[#3E2D23]">
                <input
                  type="checkbox"
                  checked={isThirdParty}
                  onChange={(e) => setIsThirdParty(e.target.checked)}
                />
                I am reporting a concern for someone else (third-party)
              </label>
            </div>

            {isThirdParty && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-[#FAF6F0] p-4 border border-[#E5DACB]">
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1">Your relationship (optional)</label>
                  <input
                    type="text"
                    value={thirdPartyRel}
                    onChange={(e) => setThirdPartyRel(e.target.value)}
                    placeholder="e.g., Friend, Neighbour, Teacher"
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#544135] mb-1">Basis of information</label>
                  <select
                    value={infoBasis}
                    onChange={(e) => setInfoBasis(e.target.value as "firsthand" | "suspected")}
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3 py-2 text-sm"
                  >
                    <option value="firsthand">Firsthand observation / directly told</option>
                    <option value="suspected">Suspected concern</option>
                  </select>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#544135] mb-1">District / City *</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  required
                  className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#544135] mb-1">Preferred Language</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as "en" | "hi")}
                  className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
                >
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिंदी)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#544135] mb-1">Safe Contact Method</label>
                <select
                  value={contactMethod}
                  onChange={(e) => setContactMethod(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
                >
                  <option value="in_app">In-App / Case Reference Only (Most Private)</option>
                  <option value="email">Safe Email Address</option>
                  <option value="phone">Safe Phone Call</option>
                  <option value="sms">Discreet SMS</option>
                  <option value="none">Do not contact me — I will check status myself</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#544135] mb-1">Safe Time Window (optional)</label>
                <input
                  type="text"
                  value={contactTime}
                  onChange={(e) => setContactTime(e.target.value)}
                  placeholder="e.g., Weekdays 11 AM – 3 PM"
                  className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
                />
              </div>
              {contactMethod !== "in_app" && contactMethod !== "none" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#544135] mb-1">
                    Safe {contactMethod.toUpperCase()} contact (only if safe on your device — shielded until you approve reveal)
                  </label>
                  <input
                    type="text"
                    value={contactValue}
                    onChange={(e) => setContactValue(e.target.value)}
                    className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}
              <div className="sm:col-span-2 rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-4 space-y-2.5">
                <label className="block text-xs font-semibold text-[#3E2D23]">
                  Discreet Cover Phrase / Safe Word (optional)
                </label>
                <p className="text-[11.5px] text-[#786355] leading-relaxed">
                  If a coordinator or approved professional contacts you, they will open with this neutral phrase so anyone nearby hears a routine message.
                </p>
                <input
                  type="text"
                  value={coverPhrase}
                  onChange={(e) => setCoverPhrase(e.target.value)}
                  placeholder='e.g., "Calling about your tailoring order"'
                  className="w-full rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {[
                    "Calling about tailoring order",
                    "Clinic appointment follow-up",
                    "Library book reminder",
                    "Community workshop update",
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setCoverPhrase(chip)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        coverPhrase === chip
                          ? "bg-[#3E2D23] text-white border-[#3E2D23]"
                          : "bg-white text-[#544135] border-[#E5DACB] hover:border-[#8B5E3C]"
                      }`}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#544135]">
                  Optional Description (share only what feels comfortable)
                </label>
                <button
                  type="button"
                  onClick={runAssistant}
                  disabled={aiLoading || description.trim().length < 8}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E3C] hover:underline disabled:opacity-40 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? "Checking..." : "Suggest support categories (Optional Assistant)"}
                </button>
              </div>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what kind of support you are looking for..."
                className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
              />
              {aiHelper && (
                <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-3 text-xs space-y-1 text-[#544135]">
                  <div className="font-semibold text-[#3E2D23]">
                    Category Assistant ({aiHelper.configured ? `AI: ${aiHelper.provider}` : "Keyword helper — AI key not configured"})
                  </div>
                  <p>{aiHelper.resource_summary}</p>
                  <p className="text-[11px] text-[#786355]">{aiHelper.disclaimer}</p>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#3E2D23]">Step 5: Informed Consent &amp; Confidentiality</h2>
            <div className="rounded-2xl bg-[#FAF6F0] border border-[#E5DACB] p-4 text-xs text-[#544135] space-y-2 leading-relaxed">
              <p><strong>What is collected:</strong> Only the categories, general district, safe contact preferences, and optional note you submit.</p>
              <p><strong>Who can access it:</strong> Assigned SAFENEST human coordinators, and only a verified professional you are referred to. Other professionals and users cannot search your record.</p>
              <p><strong>Limits of confidentiality:</strong> Where Indian law imposes mandatory child-protection reporting (e.g., POCSO / JJ Act) or an imminent threat to life is disclosed, statutory safeguarding duties may apply.</p>
              <p><strong>Withdrawing consent:</strong> You may close your request or update your contact preferences at any time from your dashboard or by contacting a coordinator.</p>
            </div>

            <label className="flex items-start gap-2.5 text-sm text-[#3E2D23]">
              <input type="checkbox" checked={consentData} onChange={(e) => setConsentData(e.target.checked)} className="mt-1" required />
              <span>I understand what information is collected and consent to SAFENEST coordinators reviewing my request to identify suitable verified support.</span>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-[#3E2D23]">
              <input type="checkbox" checked={consentLimits} onChange={(e) => setConsentLimits(e.target.checked)} className="mt-1" required />
              <span>I understand the scope and legal limits of confidentiality, and that SAFENEST does not replace police, courts, or emergency responders.</span>
            </label>
            <label className="flex items-start gap-2.5 text-sm text-[#3E2D23]">
              <input type="checkbox" checked={consentContact} onChange={(e) => setConsentContact(e.target.checked)} className="mt-1" />
              <span>Authorize my assigned coordinator to reach out only via my selected safe contact method and time window.</span>
            </label>
          </div>
        )}

        {error && <p className="text-sm text-[#9E3E33] font-medium">{error}</p>}

        <div className="flex items-center justify-between pt-4 border-t border-[#F1EAE0]">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2.5 rounded-xl border border-[#D8CBB9] text-sm font-medium text-[#3E2D23] disabled:opacity-40 cursor-pointer"
          >
            Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 1 && abuseTypes.length === 0) {
                  setError("Please select at least one type of concern.");
                  return;
                }
                if (step === 2 && supportNeeded.length === 0) {
                  setError("Please select at least one type of support needed.");
                  return;
                }
                setError(null);
                setStep((s) => s + 1);
              }}
              className="px-6 py-2.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold cursor-pointer"
            >
              Continue
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || !consentData || !consentLimits}
              className="px-6 py-2.5 rounded-xl bg-[#546B4D] hover:bg-[#43563D] disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? "Submitting securely..." : "Submit Confidential Request"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
