import React from "react";
import { Link } from "react-router-dom";
import { PhoneCall, Stethoscope } from "lucide-react";

export const MedicalAssistancePage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Health &amp; Urgent Care</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Medical Assistance</h1>
      <p className="text-base text-[#544135]">
        Your physical safety and medical treatment always come first. Hospitals and One Stop Centres provide confidential medical care even if you are undecided about filing a formal report.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {[
        ["Urgent Injury Care", "For severe pain, bleeding, head injury, or breathing difficulty, call 112 or go to the nearest hospital emergency department immediately."],
        ["Medico-Legal Documentation", "Doctors can record injuries accurately in a medico-legal record if you choose to preserve medical evidence for later protection orders."],
        ["Coordinated Doctor Referrals", "SAFENEST coordinators can connect you with verified physicians and public hospital trauma support units."],
      ].map(([title, desc]) => (
        <div key={title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2">
          <Stethoscope className="w-6 h-6 text-[#8B5E3C]" />
          <h2 className="font-bold text-[#3E2D23]">{title}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>

    <div className="flex flex-wrap gap-3">
      <a href="tel:112" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#9E3E33] text-white font-semibold text-sm">
        <PhoneCall className="w-4 h-4" /> Call 112 (Emergency Medical)
      </a>
      <Link to="/request-support" className="px-5 py-3 rounded-xl bg-[#3E2D23] text-white font-semibold text-sm">
        Request Medical Referral
      </Link>
      <Link to="/shelters" className="px-5 py-3 rounded-xl border border-[#D8CBB9] text-[#3E2D23] font-semibold text-sm">
        View Hospitals &amp; One Stop Centres Map
      </Link>
    </div>
  </div>
);
