import React, { useState } from "react";
import { Printer, Trash2 } from "lucide-react";

export const SafetyPlanningPage: React.FC = () => {
  const [trustedPerson, setTrustedPerson] = useState("");
  const [safePlace, setSafePlace] = useState("");
  const [codeWord, setCodeWord] = useState("");
  const [docsReady, setDocsReady] = useState<string[]>([]);

  const docItems = [
    "Government ID (Aadhaar / PAN / Voter ID / Passport)",
    "Bank passbook, debit card, or account details",
    "Children's school IDs & birth certificates",
    "Medical prescriptions & key health records",
    "Emergency cash & spare phone charger",
    "Trusted contact phone numbers written on paper",
  ];

  const toggleDoc = (item: string) =>
    setDocsReady((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">
          Private Browser-Only Worksheet
        </p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Personal Safety Planning</h1>
        <p className="text-sm text-[#544135]">
          Nothing you type on this page is saved to our servers or browser storage. Print or note details only if it is safe to keep them.
        </p>
      </div>

      <div className="rounded-3xl bg-white border border-[#E5DACB] p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">
              Trusted person I can contact in an emergency
            </label>
            <input
              type="text"
              value={trustedPerson}
              onChange={(e) => setTrustedPerson(e.target.value)}
              placeholder="Name & safe phone number"
              className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#544135] mb-1">
              Safe place I can go quickly (neighbour, relative, One Stop Centre)
            </label>
            <input
              type="text"
              value={safePlace}
              onChange={(e) => setSafePlace(e.target.value)}
              placeholder="Location & fastest route"
              className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-[#544135] mb-1">
              Signal / code word with a trusted friend or family member
            </label>
            <input
              type="text"
              value={codeWord}
              onChange={(e) => setCodeWord(e.target.value)}
              placeholder="e.g., A neutral phrase meaning 'Please check on me or call 112'"
              className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-[#3E2D23]">Essential Items Checklist (Gather Only If Safe)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {docItems.map((item) => (
              <label key={item} className="flex items-start gap-2.5 p-3 rounded-xl bg-[#FAF6F0] border border-[#E5DACB] text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={docsReady.includes(item)}
                  onChange={() => toggleDoc(item)}
                  className="mt-1"
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Worksheet
          </button>
          <button
            type="button"
            onClick={() => {
              setTrustedPerson("");
              setSafePlace("");
              setCodeWord("");
              setDocsReady([]);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8CBB9] text-[#3E2D23] text-sm font-semibold cursor-pointer"
          >
            <Trash2 className="w-4 h-4" /> Clear All Fields Now
          </button>
        </div>
      </div>
    </div>
  );
};
