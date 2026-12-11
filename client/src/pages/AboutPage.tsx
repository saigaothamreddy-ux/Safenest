import React from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, Scale, ShieldCheck, Users } from "lucide-react";

export const AboutPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
    <div className="space-y-3">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">About SAFENEST</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">
        Connecting People Facing Family Violence with Verified Human Support
      </h1>
      <p className="text-base text-[#544135] leading-relaxed">
        Family violence can affect people of any age—children, women and partners, and older or dependent adults. Fear of blame, social stigma, financial dependence, and uncertainty about where to go often keep people isolated. SAFENEST was built to remove that friction through a calm, accountable human coordination platform.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        {
          icon: HeartHandshake,
          title: "What SAFENEST Does",
          text: "Receives confidential support requests (anonymously or via account), routes them to trained human coordinators, matches them with admin-verified professionals, and coordinates safe introductions.",
        },
        {
          icon: ShieldCheck,
          title: "What SAFENEST Does NOT Replace",
          text: "SAFENEST does not replace police (112), hospitals, courts, statutory child-protection authorities (1098 / CWC), or emergency responders. We never simulate fake emergency dispatch.",
        },
        {
          icon: Users,
          title: "Human Accountability First",
          text: "No referral is marked confirmed until a real verified professional explicitly accepts it. Every sensitive case and safeguarding review is handled by a trained human—never an automated bot.",
        },
        {
          icon: Scale,
          title: "Privacy & Transparency",
          text: "We collect only minimal information, enforce role-based access control and database-level isolation, never force evidence uploads, and clearly disclose confidentiality limits.",
        },
      ].map((c) => (
        <div key={c.title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2.5">
          <c.icon className="w-6 h-6 text-[#8B5E3C]" />
          <h2 className="font-semibold text-lg text-[#3E2D23]">{c.title}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{c.text}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-6 flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm font-medium text-[#3E2D23]">
        Need guidance for yourself or someone you care about?
      </p>
      <div className="flex gap-3">
        <Link to="/request-support" className="px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
          Request Support
        </Link>
        <Link to="/privacy-policy" className="px-4 py-2.5 rounded-xl bg-white border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold">
          Read Privacy Policy
        </Link>
      </div>
    </div>
  </div>
);
