import React, { useEffect, useState } from "react";
import { AlertTriangle, Clock, ExternalLink, MapPin, PhoneCall, ShieldCheck } from "lucide-react";
import { apiRequest } from "../lib/api";

export const EmergencyAssistancePage: React.FC = () => {
  const [helplines, setHelplines] = useState<any[]>([]);

  useEffect(() => {
    apiRequest<{ helplines: any[] }>("/directory/helplines")
      .then((r) => setHelplines(r.helplines || []))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-9">
      <div className="rounded-[28px] bg-[#9E3E33] text-white p-8 sm:p-10 space-y-5 shadow-sm relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full opacity-20"
          style={{
            background: "radial-gradient(circle, #FFFDF9 0%, transparent 70%)",
          }}
          aria-hidden="true"
        />
        <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] font-semibold bg-white/15 px-3.5 py-1.5 rounded-full relative">
          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
          Immediate Danger Guidance
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-medium leading-[1.18] max-w-3xl relative">
          If you or someone near you is in immediate danger, contact emergency services directly now.
        </h1>
        <p className="text-sm sm:text-[15.5px] text-white/90 max-w-3xl leading-relaxed relative">
          Do not complete a lengthy online form first. SAFENEST is a support-coordination platform and{" "}
          <strong className="font-semibold text-white">
            cannot automatically dispatch police or ambulances
          </strong>
          . The buttons below open your device's real phone dialler or verified Government of India portals.
        </p>
        <div className="flex flex-wrap gap-3 pt-2 relative tabular-nums">
          <a
            href="tel:112"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#FAF6F0] text-[#9E3E33] font-bold text-base shadow-sm transition-colors"
          >
            <PhoneCall className="w-5 h-5" aria-hidden="true" />
            Call 112 — Emergency Response
          </a>
          <a
            href="tel:181"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm transition-colors"
          >
            <PhoneCall className="w-4 h-4 text-[#E6B89C]" aria-hidden="true" />
            Call 181 — Women's Helpline
          </a>
          <a
            href="tel:1098"
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm transition-colors"
          >
            <PhoneCall className="w-4 h-4 text-[#E6B89C]" aria-hidden="true" />
            Call 1098 — Child Helpline
          </a>
        </div>
      </div>

      <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-5 text-sm text-[#3E2D23] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#8B5E3C] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold">Device Safety Reminder:</strong> If it is unsafe to use your own phone or device, seek help from a trusted neighbour, friend, colleague, hospital staff member, or a safer device.
        </p>
      </div>

      <div className="space-y-5">
        <div className="space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
            Government &amp; Statutory Services
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#3E2D23]">
            Verified Indian Emergency &amp; National Helplines
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {helplines.map((h) => (
            <div
              key={h.id}
              className="rounded-2xl sanctuary-card hover:border-[#8B5E3C]/60 p-6 space-y-4 flex flex-col justify-between transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-0.5">
                    <span className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#8B5E3C]">
                      {h.category.replace(/_/g, " ")}
                    </span>
                    <h3 className="font-semibold text-lg text-[#3E2D23] leading-snug">{h.name}</h3>
                  </div>
                  <span className="font-display text-3xl font-semibold text-[#9E3E33] shrink-0 tabular-nums leading-none">
                    {h.number}
                  </span>
                </div>
                <p className="text-sm text-[#544135] leading-relaxed">{h.service_description}</p>
                <div className="grid grid-cols-2 gap-2.5 text-xs text-[#786355] pt-1">
                  <div className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#8B5E3C] shrink-0" aria-hidden="true" />
                    <span>{h.operating_hours}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#8B5E3C] shrink-0" aria-hidden="true" />
                    <span>{h.applicable_location}</span>
                  </div>
                  <div className="col-span-2 text-[11.5px]">
                    <strong className="text-[#544135]">Official Source:</strong> {h.official_source}
                  </div>
                  <div className="col-span-2 text-[11.5px] tabular-nums">
                    <strong className="text-[#544135]">Last Verified:</strong> {h.last_verified_date}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-3.5 border-t border-[#F1EAE0]">
                <a
                  href={`tel:${h.number}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white text-xs font-semibold transition-colors tabular-nums"
                >
                  <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                  Dial {h.number}
                </a>
                {h.official_website && (
                  <a
                    href={h.official_website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#D8CBB9] text-[#3E2D23] hover:bg-[#FAF6F0] text-xs font-semibold transition-colors"
                  >
                    Official Website
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
