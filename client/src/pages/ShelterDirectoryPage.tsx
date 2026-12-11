import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, PhoneCall } from "lucide-react";
import { apiRequest } from "../lib/api";
import { type MapLocation, SupportMap } from "../components/SupportMap";

export const ShelterDirectoryPage: React.FC = () => {
  const [locations, setLocations] = useState<MapLocation[]>([]);
  const [district, setDistrict] = useState("");
  const [locType, setLocType] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (district) params.set("district", district);
    if (locType) params.set("location_type", locType);
    apiRequest<{ locations: MapLocation[] }>(`/directory/locations?${params.toString()}`)
      .then((r) => setLocations(r.locations || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [locType]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-7">
      <div className="space-y-2 max-w-3xl">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
          Verified Support Centres &amp; Interactive Map
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#3E2D23]">
          Shelter &amp; NGO Directory
        </h1>
        <p className="text-sm text-[#544135] leading-relaxed">
          Browse verified Sakhi One Stop Centres, Legal Services Authorities, hospitals, NGOs, and shelter intake desks on OpenStreetMap. Confidential residential shelter locations are shared privately only after coordinator screening.
        </p>
      </div>

      <div className="rounded-2xl sanctuary-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <input
          type="text"
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          placeholder="Search by district (e.g. Bengaluru, Mysuru, Delhi)"
          className="rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
        />
        <select
          value={locType}
          onChange={(e) => setLocType(e.target.value)}
          className="rounded-xl border border-[#D8CBB9] bg-white px-3.5 py-2.5 text-sm"
        >
          <option value="">All Centre Types</option>
          <option value="one_stop_centre">Sakhi One Stop Centre</option>
          <option value="shelter">Transit Shelter / Intake Desk</option>
          <option value="ngo">Support NGO</option>
          <option value="legal_aid">Legal Services Authority</option>
          <option value="hospital">Hospital / Trauma Unit</option>
        </select>
        <button
          type="button"
          onClick={load}
          className="rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-sm font-semibold px-4 py-2.5 transition-colors cursor-pointer"
        >
          Apply Filter
        </button>
      </div>

      <SupportMap locations={locations} />

      {loading ? (
        <p className="text-sm text-[#786355]">Loading verified support locations...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {locations.map((loc) => (
            <div
              key={loc.id}
              className="rounded-2xl sanctuary-card hover:border-[#8B5E3C]/60 p-6 space-y-3 transition-colors flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8B5E3C]">
                      {loc.location_type.replace(/_/g, " ")} · {loc.district}
                    </span>
                    <h2 className="font-display font-medium text-xl text-[#3E2D23] mt-0.5">
                      {loc.name}
                    </h2>
                  </div>
                  {loc.is_synthetic_demo && (
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#F1EAE0] text-[#786355] shrink-0">
                      Synthetic Demo
                    </span>
                  )}
                </div>
                <p className="text-sm text-[#544135] flex items-start gap-1.5 leading-relaxed">
                  <MapPin className="w-4 h-4 text-[#8B5E3C] shrink-0 mt-0.5" aria-hidden="true" />
                  {loc.address}
                </p>
                {loc.operating_hours && (
                  <p className="text-xs text-[#786355]">Hours: {loc.operating_hours}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-3 border-t border-[#F1EAE0]">
                {loc.phone && (
                  <a
                    href={`tel:${loc.phone}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors tabular-nums"
                  >
                    <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                    Call {loc.phone}
                  </a>
                )}
                <Link
                  to="/request-support"
                  className="px-3.5 py-2 rounded-xl border border-[#D8CBB9] text-[#3E2D23] hover:bg-[#FAF6F0] text-xs font-semibold transition-colors"
                >
                  Request Safe Shelter Referral
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
