import React from "react";
import { Link } from "react-router-dom";

export const WarningSignsPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Recognizing Harm</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">
        Warning Signs—and Why Disclosure Can Be Hard
      </h1>
      <p className="text-base text-[#544135]">
        Recognizing patterns early is an important first step toward safety. Listen without judgment and never pressure someone to disclose more than they feel safe sharing.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#3E2D23]">Possible Warning Signs</h2>
        <ul className="space-y-2.5 text-sm text-[#544135] list-disc pl-5">
          <li>A person seems consistently anxious or afraid around a specific family member.</li>
          <li>One person controls money, phone access, passwords, contact, or movement.</li>
          <li>Frequent threats, humiliating insults, or recurring unexplained injuries.</li>
          <li>Sudden isolation from friends, coworkers, relatives, or community support.</li>
          <li>Children showing sudden fear, withdrawn behaviour, or disrupted schooling.</li>
        </ul>
      </div>

      <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#3E2D23]">Why People May Not Speak Up</h2>
        <ul className="space-y-2.5 text-sm text-[#544135] list-disc pl-5">
          <li>Fear of retaliation against themselves, their children, or relatives.</li>
          <li>Fear of not being believed or being blamed for the abuse.</li>
          <li>Financial or emotional dependence on the person causing harm.</li>
          <li>Social stigma or family pressure to keep matters private.</li>
          <li>Uncertainty about where to go safely or what happens after reporting.</li>
        </ul>
      </div>
    </div>

    <div className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-4">
      <h2 className="text-lg font-bold text-[#3E2D23]">How to Support Someone Safely (Third-Party Guidance)</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
        {[
          ["01. Prioritize Safety", "If danger is immediate, move to safety and contact 112."],
          ["02. Listen Without Judgment", "Believe them; avoid blaming or pressuring immediate decisions."],
          ["03. Do Not Confront the Abuser", "Confronting the abuser can escalate danger to the victim."],
          ["04. Explore Options Together", "Share SAFENEST or verified helplines (181, 1098, 15100) privately."],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl bg-[#FAF6F0] p-4 border border-[#E5DACB]">
            <div className="font-semibold text-[#3E2D23] mb-1">{t}</div>
            <p className="text-xs text-[#544135] leading-relaxed">{d}</p>
          </div>
        ))}
      </div>
      <div className="pt-2 flex flex-wrap gap-3">
        <Link to="/request-support" className="px-5 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
          Submit a Confidential or Third-Party Concern
        </Link>
        <Link to="/safety-planning" className="px-5 py-2.5 rounded-xl border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold">
          Build a Safety Plan
        </Link>
      </div>
    </div>
  </div>
);
