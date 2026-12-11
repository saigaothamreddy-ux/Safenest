import React, { useEffect, useState } from "react";
import { ExternalLink, PhoneCall } from "lucide-react";
import { apiRequest } from "../lib/api";

export const HelplineDirectoryPage: React.FC = () => {
  const [helplines, setHelplines] = useState<any[]>([]);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const p = category ? `?category=${encodeURIComponent(category)}` : "";
    apiRequest<{ helplines: any[] }>(`/directory/helplines${p}`)
      .then((r) => setHelplines(r.helplines || []))
      .catch(() => {});
  }, [category]);

  const filtered = helplines.filter((h) =>
    `${h.name} ${h.number} ${h.service_description} ${h.applicable_location}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Verified Directory</p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Indian Helpline Directory</h1>
        <p className="text-sm text-[#544135]">
          Every helpline entry displays its verified number, operating hours, geographic scope, official government source, and last verification date. Administrators keep these records updated.
        </p>
      </div>

      <div className="rounded-2xl bg-white border border-[#E5DACB] p-4 flex flex-wrap gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search helpline by name, number, or service..."
          className="flex-1 min-w-[220px] rounded-xl border border-[#D8CBB9] px-3.5 py-2 text-sm"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#D8CBB9] px-3.5 py-2 text-sm"
        >
          <option value="">All Categories</option>
          <option value="emergency">Emergency (112)</option>
          <option value="women">Women (181)</option>
          <option value="child">Child (1098)</option>
          <option value="cybercrime">Cybercrime (1930)</option>
          <option value="legal_aid">Legal Aid (15100)</option>
          <option value="elder">Elder Care (14567)</option>
          <option value="mental_health">Mental Health (14416)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((h) => (
          <div key={h.id} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs uppercase font-semibold text-[#8B5E3C]">
                  {h.category.replace(/_/g, " ")}
                </span>
                <h2 className="font-bold text-lg text-[#3E2D23]">{h.name}</h2>
              </div>
              <span className="text-2xl font-extrabold text-[#9E3E33]">{h.number}</span>
            </div>
            <p className="text-sm text-[#544135]">{h.service_description}</p>
            <div className="text-xs text-[#786355] space-y-1">
              <div><strong>Hours:</strong> {h.operating_hours}</div>
              <div><strong>Location:</strong> {h.applicable_location}</div>
              <div><strong>Official Source:</strong> {h.official_source}</div>
              <div><strong>Last Verified:</strong> {h.last_verified_date}</div>
            </div>
            <div className="flex gap-2 pt-2">
              <a href={`tel:${h.number}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E2D23] text-white text-xs font-semibold">
                <PhoneCall className="w-3.5 h-3.5" /> Call {h.number}
              </a>
              {h.official_website && (
                <a href={h.official_website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8CBB9] text-[#3E2D23] text-xs font-semibold">
                  Official Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
