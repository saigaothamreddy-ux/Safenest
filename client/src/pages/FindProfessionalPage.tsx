import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, Search } from "lucide-react";
import { apiRequest } from "../lib/api";
import { StatusBadge } from "../components/StatusBadge";

export const FindProfessionalPage: React.FC = () => {
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [language, setLanguage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (district) params.set("district", district);
    if (language) params.set("language", language);
    apiRequest<{ professionals: any[] }>(`/professionals?${params.toString()}`)
      .then((r) => setProfessionals(r.professionals || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [category, language]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">
          Administrator-Verified Directory
        </p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Find a Verified Professional</h1>
        <p className="text-sm text-[#544135]">
          Only professionals whose credentials have been verified by a SAFENEST administrator appear here. For coordinated matching and safe introduction, submit a confidential support request.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-[#E5DACB] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="lawyer">Lawyer / Legal Aid</option>
          <option value="counsellor">Licensed Counsellor</option>
          <option value="doctor">Doctor / Healthcare</option>
          <option value="social_worker">Social Worker</option>
          <option value="ngo_representative">NGO Representative</option>
          <option value="shelter_representative">Shelter Representative</option>
        </select>

        <input
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="Filter by district (e.g. Bengaluru)"
          className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-sm"
        />

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-xl border border-[#D8CBB9] px-3 py-2 text-sm"
        >
          <option value="">All Languages</option>
          <option value="en">English</option>
          <option value="hi">Hindi (हिंदी)</option>
        </select>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold px-4 py-2 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          Search
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#786355]">Loading verified professionals...</p>
      ) : professionals.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#E5DACB] p-8 text-center text-sm text-[#544135]">
          No verified professionals match those exact filters yet. Submit a support request and a human coordinator will match you with partner organizations.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {professionals.map((p) => (
            <div key={p.id} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-bold text-lg text-[#3E2D23]">{p.full_name}</h2>
                      <BadgeCheck className="w-4 h-4 text-[#546B4D]" aria-label="Admin Verified" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#8B5E3C]">
                      {p.category.replace(/_/g, " ")} • {p.experience_years} yrs exp
                    </p>
                  </div>
                  <StatusBadge value={p.availability_status} />
                </div>
                <p className="text-sm text-[#544135]">{p.qualifications}</p>
                {p.organization_name && (
                  <p className="text-xs text-[#786355]">Organization: {p.organization_name}</p>
                )}
                <div className="text-xs text-[#544135] space-y-1">
                  <div><strong>Districts:</strong> {p.service_districts.join(", ")}</div>
                  <div><strong>Languages:</strong> {p.languages.map((l: string) => (l === "hi" ? "Hindi" : "English")).join(", ")}</div>
                  {p.availability_notes && <div><strong>Hours:</strong> {p.availability_notes}</div>}
                </div>
                {p.is_synthetic_demo && (
                  <span className="inline-block text-[11px] px-2 py-0.5 rounded bg-[#F1EAE0] text-[#786355]">
                    Synthetic Demo Profile (Local Testing)
                  </span>
                )}
              </div>

              <div className="pt-3 border-t border-[#F1EAE0] flex items-center justify-between">
                <span className="text-xs text-[#786355]">Coordinated via SAFENEST human intake</span>
                <Link
                  to="/request-support"
                  className="px-4 py-2 rounded-xl bg-[#3E2D23] text-white text-xs font-semibold"
                >
                  Request Referral
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
