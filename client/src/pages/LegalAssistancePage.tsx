import React from "react";
import { Link } from "react-router-dom";
import { PhoneCall, Scale } from "lucide-react";

export const LegalAssistancePage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Rights &amp; Legal Aid</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Legal Assistance</h1>
      <p className="text-base text-[#544135]">
        Understand your legal options calmly before making any decision. SAFENEST connects you with verified legal-aid lawyers and India's statutory Legal Services Authorities.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        ["Protection Orders & Residence Rights (PWDVA 2005)", "Civil remedies under the Protection of Women from Domestic Violence Act include protection orders, right to reside in the shared household, and monetary relief."],
        ["Financial Abuse & Maintenance", "Verified lawyers can explain options for maintenance, recovering withheld personal property or income, and addressing coerced debts."],
        ["Child Protection & Custody Safety", "Safeguarding guidance under the Juvenile Justice Act and POCSO Act with child-protection legal specialists."],
        ["Senior Citizen Protection", "Legal remedies under the Maintenance and Welfare of Parents and Senior Citizens Act for older adults facing neglect or financial exploitation."],
      ].map(([title, desc]) => (
        <div key={title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2">
          <Scale className="w-5 h-5 text-[#8B5E3C]" />
          <h2 className="font-bold text-[#3E2D23]">{title}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-6 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1 max-w-xl">
        <div className="font-bold text-[#3E2D23]">NALSA National Legal Aid Helpline — 15100</div>
        <p className="text-sm text-[#544135]">
          Women, children, and eligible citizens are entitled to free legal aid across India. Information here is educational and not a substitute for qualified legal counsel.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href="tel:15100" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
          <PhoneCall className="w-4 h-4" /> Call 15100
        </a>
        <Link to="/request-support" className="px-4 py-2.5 rounded-xl bg-white border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold">
          Match with a Verified Lawyer
        </Link>
      </div>
    </div>
  </div>
);
