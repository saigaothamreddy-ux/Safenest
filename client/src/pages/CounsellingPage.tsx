import React from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, PhoneCall } from "lucide-react";

export const CounsellingPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Emotional &amp; Trauma Care</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Counselling Support</h1>
      <p className="text-base text-[#544135]">
        Abuse does not need to leave a physical scar to affect your health, peace, or confidence. SAFENEST connects you privately with licensed, trauma-informed counsellors.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      {[
        ["Trauma-Informed Listening", "Speak at your own pace without judgment, pressure, or blame."],
        ["Private Communication Options", "Choose in-app messaging or safe contact time windows."],
        ["Child & Family Guidance", "Dedicated child-safe psychologists and family-welfare counsellors."],
      ].map(([title, desc]) => (
        <div key={title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2">
          <HeartHandshake className="w-6 h-6 text-[#8B5E3C]" />
          <h2 className="font-bold text-[#3E2D23]">{title}</h2>
          <p className="text-sm text-[#544135]">{desc}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-6 flex flex-wrap items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="font-bold text-[#3E2D23]">Free 24x7 National Mental Health Support — Tele-MANAS</div>
        <p className="text-sm text-[#544135]">Government of India toll-free confidential counselling in multiple languages.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href="tel:14416" className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
          <PhoneCall className="w-4 h-4" /> Call 14416
        </a>
        <Link to="/request-support" className="px-4 py-2.5 rounded-xl bg-white border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold">
          Request a Verified Counsellor
        </Link>
      </div>
    </div>
  </div>
);
