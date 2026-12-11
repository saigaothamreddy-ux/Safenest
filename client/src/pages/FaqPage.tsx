import React from "react";

const FAQS = [
  ["Do I need to create an account to ask for help?", "No. You can submit an anonymous support request and track its status securely using your generated Case Reference and 6-digit Access PIN."],
  ["Will SAFENEST automatically contact police or my family?", "No. SAFENEST never automatically contacts police, family members, or alleged abusers. You stay in control of every next step, except where mandatory statutory child-protection laws apply."],
  ["Is SAFENEST an emergency dispatch service?", "No. If you are in immediate physical danger, call 112 (Emergency), 181 (Women), or 1098 (Child) directly. Our emergency buttons open your device's real phone dialler or official government websites."],
  ["How are professionals verified?", "Every lawyer, counsellor, doctor, social worker, NGO representative, and shelter representative must submit credentials and receive explicit administrator verification before appearing in the public directory or receiving referrals."],
  ["What happens if a referred professional does not respond?", "Overdue or declined referrals trigger Scenario J escalation: the coordinator is alerted, alternative verified professionals are recommended, supervisors review the case, and 24x7 national helplines remain visible."],
  ["Does AI decide whether my case is real or assign help?", "Never. Optional AI categorization (if configured) only suggests support categories. Trained human coordinators review every case and every sensitive referral."],
];

export const FaqPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Common Questions</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Frequently Asked Questions</h1>
    </div>
    <div className="space-y-4">
      {FAQS.map(([q, a]) => (
        <div key={q} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2">
          <h2 className="font-bold text-[#3E2D23]">{q}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{a}</p>
        </div>
      ))}
    </div>
  </div>
);
