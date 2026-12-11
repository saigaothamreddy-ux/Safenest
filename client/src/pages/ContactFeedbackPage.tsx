import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { apiRequest } from "../lib/api";

export const ContactFeedbackPage: React.FC = () => {
  const [complaintType, setComplaintType] = useState("feedback");
  const [caseRef, setCaseRef] = useState("");
  const [subject, setSubject] = useState("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      await apiRequest("/complaints", {
        method: "POST",
        body: {
          complaint_type: complaintType,
          case_reference: caseRef || undefined,
          subject,
          details,
        },
      });
      setDone(true);
      setSubject("");
      setDetails("");
      setCaseRef("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit feedback.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Accountability &amp; Feedback</p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Contact &amp; Feedback</h1>
        <p className="text-sm text-[#544135]">
          Share feedback, report a service delay, raise a privacy concern, or submit a complaint about a referral. All submissions are logged for administrator review.
        </p>
      </div>

      {done && (
        <div className="rounded-2xl bg-[#EEF4EC] border border-[#546B4D] p-4 text-sm text-[#2F5328] flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5" />
          Thank you. Your submission has been recorded for administrator review.
        </div>
      )}

      <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#E5DACB] p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">Type</label>
            <select value={complaintType} onChange={(e) => setComplaintType(e.target.value)} className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm">
              <option value="feedback">General Feedback</option>
              <option value="service_delay">Service / Response Delay</option>
              <option value="professional_conduct">Professional Conduct Concern</option>
              <option value="privacy_concern">Privacy or Security Concern</option>
              <option value="technical_issue">Technical Issue</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">Case Reference (optional)</label>
            <input value={caseRef} onChange={(e) => setCaseRef(e.target.value)} placeholder="SN-2026-XXXXXX" className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#544135] mb-1">Subject *</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#544135] mb-1">Details *</label>
          <textarea rows={4} value={details} onChange={(e) => setDetails(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
        </div>
        {error && <p className="text-sm text-[#9E3E33]">{error}</p>}
        <button type="submit" disabled={sending} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#3E2D23] text-white font-semibold text-sm cursor-pointer">
          <Send className="w-4 h-4" />
          {sending ? "Submitting..." : "Submit to SAFENEST Team"}
        </button>
      </form>
    </div>
  );
};
