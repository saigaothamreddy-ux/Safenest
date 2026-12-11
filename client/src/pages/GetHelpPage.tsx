import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, KeyRound, Search } from "lucide-react";
import { apiRequest } from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";

export const GetHelpPage: React.FC = () => {
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [refCode, setRefCode] = useState("");
  const [pin, setPin] = useState("");
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);

  useEffect(() => {
    apiRequest<{ scenarios: any[] }>("/requests/scenarios")
      .then((r) => setScenarios(r.scenarios || []))
      .catch(() => {});
  }, []);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLooking(true);
    setLookupError(null);
    setLookupResult(null);
    try {
      const res = await apiRequest("/requests/lookup", {
        method: "POST",
        body: { reference_code: refCode.trim(), access_pin: pin.trim() },
      });
      setLookupResult(res);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : "Unable to look up case.");
    } finally {
      setLooking(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-10">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Guided Pathways</p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Get Help Based on Your Situation</h1>
        <p className="text-base text-[#544135]">
          Every situation is different. Review the dedicated SAFENEST coordination pathway that best matches your concern, or check the status of an anonymous enquiry below.
        </p>
      </div>

      {/* Anonymous Case Reference Lookup */}
      <div className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-[#8B5E3C]" />
          <h2 className="font-bold text-lg text-[#3E2D23]">Check an Anonymous Request Status</h2>
        </div>
        <form onSubmit={handleLookup} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={refCode}
            onChange={(e) => setRefCode(e.target.value)}
            placeholder="Case Reference (e.g. SN-2026-1001)"
            className="rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
            required
          />
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Access PIN (6 digits)"
            className="rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm"
            required
          />
          <button
            type="submit"
            disabled={looking}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm px-4 py-2.5 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {looking ? "Checking..." : "Check Status"}
          </button>
        </form>
        {lookupError && <p className="text-sm text-[#9E3E33]">{lookupError}</p>}
        {lookupResult && (
          <div className="rounded-xl bg-[#FAF6F0] border border-[#E5DACB] p-4 space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#3E2D23]">{lookupResult.case_reference}</span>
              <div className="flex gap-2">
                <StatusBadge value={lookupResult.status} />
                <StatusBadge value={lookupResult.urgency} />
              </div>
            </div>
            <p className="text-xs text-[#544135]">
              Coordinator: <strong>{lookupResult.assigned_coordinator}</strong> • Category:{" "}
              <strong>{lookupResult.primary_category.replace(/_/g, " ")}</strong>
            </p>
            {lookupResult.referrals?.length > 0 && (
              <div className="text-xs space-y-1 pt-1">
                <div className="font-semibold text-[#3E2D23]">Referrals:</div>
                {lookupResult.referrals.map((r: any) => (
                  <div key={r.id} className="flex items-center gap-2">
                    <StatusBadge value={r.status} />
                    <span>{r.professional_category} — {r.professional_name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Scenarios A–J Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {scenarios.map((s) => (
          <div key={s.code} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#3E2D23] text-white text-xs font-semibold">
                  Scenario {s.code}
                </span>
                {s.restrictedSafeguarding && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F5D6D2] text-[#8E2A20] text-xs font-semibold">
                    Restricted Safeguarding
                  </span>
                )}
              </div>
              <h3 className="font-bold text-lg text-[#3E2D23]">{s.title}</h3>
              <ul className="list-disc pl-5 text-sm text-[#544135] space-y-1">
                {s.immediateActions.map((a: string) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              <p className="text-xs text-[#786355] bg-[#FAF6F0] rounded-lg p-2.5 border border-[#E5DACB]">
                {s.safeguardingNotice}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1EAE0]">
              <div className="flex gap-1.5 flex-wrap">
                {s.helplineNumbers.map((num: string) => (
                  <a
                    key={num}
                    href={`tel:${num}`}
                    className="px-2.5 py-1 rounded-lg bg-[#F1EAE0] text-[#3E2D23] text-xs font-semibold hover:bg-[#E5DACB]"
                  >
                    Call {num}
                  </a>
                ))}
              </div>
              <Link
                to="/request-support"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5E3C] hover:underline"
              >
                Request Support <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
