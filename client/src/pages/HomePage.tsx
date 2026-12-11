import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  CheckCircle2,
  HeartHandshake,
  Lock,
  PhoneCall,
  Scale,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { useI18n } from "../i18n/I18nContext";

export const HomePage: React.FC = () => {
  const { t } = useI18n();

  return (
    <div className="space-y-20 pb-10">
      {/* Hero Section — Warm Editorial Sanctuary Panel */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10">
        <div className="rounded-[28px] overflow-hidden sanctuary-card-elevated grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 bg-[#3E2D23] text-[#FAF6F0] p-8 sm:p-11 flex flex-col justify-between gap-10 relative overflow-hidden">
            <div
              className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full opacity-20"
              style={{
                background: "radial-gradient(circle, #E6B89C 0%, transparent 70%)",
              }}
              aria-hidden="true"
            />
            <div className="space-y-5 relative">
              <div className="w-12 h-0.5 rounded-full bg-[#E6B89C]" />
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#D8CBB9] font-medium">
                Awareness · Safety · Human Support
              </p>
              <h1 className="font-display text-3xl sm:text-[38px] font-medium leading-[1.15] text-white">
                {t("subtitle")}
              </h1>
              <p className="text-sm leading-relaxed text-[#E5DACB]/95 max-w-md">{t("tagline")}</p>
            </div>

            <div className="rounded-2xl bg-[#4B382C]/90 border border-[#654E40]/80 p-5 space-y-2 text-xs text-[#E5DACB] relative">
              <div className="font-semibold text-white flex items-center gap-2 text-[13px]">
                <ShieldCheck className="w-4 h-4 text-[#E6B89C] shrink-0" aria-hidden="true" />
                Human-Centered Intermediary
              </div>
              <p className="leading-relaxed text-[#E5DACB]/90">
                You do not have to search for a lawyer, counsellor, doctor, or shelter alone. A verified human coordinator guides every step.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-11 lg:p-12 flex flex-col justify-center space-y-7 bg-[#FFFDF9]">
            <div className="space-y-4">
              <h2 className="font-display text-3xl sm:text-[34px] font-medium text-[#3E2D23] leading-[1.2] max-w-xl">
                {t("heroTitle")}
              </h2>
              <p className="text-[15.5px] text-[#544135] leading-[1.7] max-w-xl">
                {t("heroDesc")}
              </p>
            </div>

            <div className="flex flex-wrap gap-3.5">
              <Link
                to="/request-support"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm shadow-xs transition-all duration-150"
              >
                {t("ctaRequest")}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/emergency"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#9E3E33] hover:bg-[#823228] text-white font-semibold text-sm shadow-xs transition-all duration-150"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                {t("ctaEmergency")}
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 border-t border-[#F1EAE0] text-xs text-[#786355]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 text-[#546B4D]" aria-hidden="true" />
                {t("ctaAnonymous")}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#546B4D]" aria-hidden="true" />
                No forced ID or photo uploads
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* How Human Coordination Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
            Transparent Workflow
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#3E2D23]">
            {t("howTitle")}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            [t("step1"), t("step1Desc")],
            [t("step2"), t("step2Desc")],
            [t("step3"), t("step3Desc")],
            [t("step4"), t("step4Desc")],
          ].map(([title, desc], idx) => (
            <div
              key={title}
              className="rounded-2xl sanctuary-card p-6 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-display text-2xl font-medium text-[#8B5E3C]/85 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="h-px flex-1 ml-3 bg-[#EFE6DA]" aria-hidden="true" />
                </div>
                <h3 className="font-semibold text-[15px] text-[#3E2D23] leading-snug">{title}</h3>
                <p className="text-sm text-[#544135] leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Support Pathways */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#8B5E3C] font-semibold">
              Verified Pathways
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#3E2D23]">
              Explore Support &amp; Protection Services
            </h2>
          </div>
          <Link
            to="/get-help"
            className="text-sm font-semibold text-[#8B5E3C] hover:text-[#6F482B] inline-flex items-center gap-1.5 transition-colors"
          >
            Browse by Situation (Scenarios A–J)
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Scale,
              title: "Legal Assistance",
              desc: "Verified legal-aid lawyers, PWDVA protection orders, maintenance & NALSA 15100 guidance.",
              to: "/legal-assistance",
            },
            {
              icon: HeartHandshake,
              title: "Counselling & Emotional Care",
              desc: "Trauma-informed, licensed counsellors and confidential Tele-MANAS (14416) support.",
              to: "/counselling",
            },
            {
              icon: Stethoscope,
              title: "Medical Assistance",
              desc: "Injury care, medico-legal documentation guidance, and public hospital support desks.",
              to: "/medical-assistance",
            },
            {
              icon: Building2,
              title: "Shelters & NGO Directory",
              desc: "Interactive OpenStreetMap of verified Sakhi One Stop Centres, NGOs, and transit intake desks.",
              to: "/shelters",
            },
            {
              icon: Lock,
              title: "Digital & Financial Safety",
              desc: "Protect accounts, passwords, OTPs, banking privacy, and report cyber abuse via 1930.",
              to: "/digital-safety",
            },
            {
              icon: BookOpen,
              title: "Understand Abuse & Warning Signs",
              desc: "Recognize visible and hidden patterns—physical, emotional, financial, and digital harm.",
              to: "/types-of-violence",
            },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group rounded-2xl sanctuary-card hover:border-[#8B5E3C]/70 hover:-translate-y-0.5 p-6 space-y-3.5 transition-all duration-150 flex flex-col justify-between"
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="w-10 h-10 rounded-xl bg-[#F1EAE0] text-[#3E2D23] flex items-center justify-center group-hover:bg-[#3E2D23] group-hover:text-[#FAF6F0] transition-colors duration-150">
                    <card.icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#B9A794] group-hover:text-[#8B5E3C] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="font-semibold text-[15.5px] text-[#3E2D23]">{card.title}</h3>
                <p className="text-sm text-[#544135] leading-relaxed">{card.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Professional CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-[28px] bg-[#F1EAE0] border border-[#E5DACB] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8B5E3C]">
              <Users className="w-4 h-4" aria-hidden="true" />
              For Lawyers, Counsellors, Doctors, Social Workers &amp; Shelters
            </div>
            <h2 className="font-display text-2xl font-medium text-[#3E2D23]">
              Join the SAFENEST Verified Professional Network
            </h2>
            <p className="text-sm text-[#544135] leading-relaxed">
              Submit your credentials for administrator verification, control your availability, and receive pre-screened human referrals in your district and languages.
            </p>
          </div>
          <Link
            to="/register-professional"
            className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm transition-colors shadow-xs"
          >
            Register as a Professional
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
};
