import React from "react";

export const PrivacyPolicyPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Trust &amp; Transparency</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Privacy &amp; Safety Policy</h1>
      <p className="text-sm text-[#544135]">
        SAFENEST is designed around data minimization, role-based access control, PostgreSQL Row Level Security, and honest communication about technical and legal limits.
      </p>
    </div>

    <div className="space-y-4">
      {[
        ["1. Minimal Data Collection", "Help seekers can submit an initial enquiry anonymously without creating an account. We never require photographs, identity documents, or medical records to request human support."],
        ["2. Role-Based Access & Isolation", "Sensitive case data is separated from general user profiles. Victims access only their own cases. Verified professionals access ONLY cases explicitly referred to them—they can never search all victim records. Internal coordinator notes are never exposed publicly."],
        ["3. Discreet Notifications & Zero Leakage", "Sensitive descriptions, private messages, and identities are never placed in URLs, public logs, or SMS/email notification previews. Sessions automatically expire after inactivity."],
        ["4. Limits of Confidentiality", "While SAFENEST protects user privacy rigorously, statutory safeguarding obligations under Indian law (including child protection under POCSO / Juvenile Justice Act) or credible imminent threats to life may require escalation to authorized safeguarding partners."],
        ["5. Honest Quick-Exit & Encryption Disclosures", "Our Quick Exit button clears session storage and redirects to a neutral page immediately, but cannot guarantee deleting browser history, network/router records, or installed device-monitoring software. We protect data in transit (HTTPS in production) and at rest via database security, and do not claim end-to-end encryption unless independently audited."],
        ["6. Data Retention & Consent Withdrawal", "Registered users can configure data retention preferences (30–1825 days), update safe contact preferences, or close their support request at any time."],
      ].map(([title, body]) => (
        <div key={title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-1.5">
          <h2 className="font-bold text-[#3E2D23]">{title}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{body}</p>
        </div>
      ))}
    </div>
  </div>
);
