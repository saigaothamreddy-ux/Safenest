import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  PhoneCall,
  Shield,
  ShieldAlert,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useI18n } from "../i18n/I18nContext";

export function triggerQuickExit() {
  try {
    sessionStorage.clear();
  } catch {
    // ignore
  }
  window.location.replace("https://www.google.com/search?q=weather+today");
}

const LEARN_GROUPS: { heading: string; items: [string, string][] }[] = [
  {
    heading: "Understand & Stay Safe",
    items: [
      ["/types-of-violence", "Types of Family Violence"],
      ["/warning-signs", "Recognize Warning Signs"],
      ["/digital-safety", "Digital Safety"],
      ["/safety-planning", "Safety Planning"],
    ],
  },
  {
    heading: "Care & Legal Pathways",
    items: [
      ["/counselling", "Counselling Support"],
      ["/legal-assistance", "Legal Assistance"],
      ["/medical-assistance", "Medical Assistance"],
    ],
  },
  {
    heading: "Platform & Trust",
    items: [
      ["/about", "About SAFENEST"],
      ["/register-professional", "Register as a Professional"],
      ["/privacy-policy", "Privacy & Safety Policy"],
      ["/faq", "Frequently Asked Questions"],
      ["/contact", "Contact & Feedback"],
    ],
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, unreadNotifications, logout, getDefaultDashboardPath } = useAuth();
  const { lang, setLang, t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const learnRef = useRef<HTMLDivElement>(null);

  // Close menus on route change
  useEffect(() => {
    setMobileOpen(false);
    setLearnOpen(false);
  }, [location.pathname]);

  // Close Learn dropdown on outside click
  useEffect(() => {
    if (!learnOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (learnRef.current && !learnRef.current.contains(e.target as Node)) {
        setLearnOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [learnOpen]);

  // Double-Escape shortcut for Quick Exit
  useEffect(() => {
    let lastEsc = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLearnOpen(false);
        const now = Date.now();
        if (now - lastEsc < 700) {
          triggerQuickExit();
        }
        lastEsc = now;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `px-2.5 xl:px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${
      isActive
        ? "bg-[#E5DACB]/90 text-[#3E2D23] font-semibold"
        : "text-[#544135] hover:bg-[#F1EAE0] hover:text-[#3E2D23]"
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6F0] text-[#3E2D23]">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#3E2D23] focus:text-[#FAF6F0] focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Calm, High-Contrast Emergency & Quick Exit Bar */}
      <div className="bg-[#3E2D23] text-[#FAF6F0] text-xs sm:text-[13px] border-b border-[#544135]/60 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#EFE6DA]">
              <PhoneCall className="w-3.5 h-3.5 text-[#E6B89C] shrink-0" aria-hidden="true" />
              <span>{t("emergencyBanner")}</span>
            </span>
            <div className="flex items-center gap-1.5 tabular-nums">
              <a
                href="tel:112"
                className="px-2.5 py-0.5 rounded-md bg-[#9E3E33] hover:bg-[#823228] text-white font-semibold transition-colors"
              >
                Call 112
              </a>
              <a
                href="tel:181"
                className="px-2.5 py-0.5 rounded-md bg-[#5C4537] hover:bg-[#6F5342] text-[#FAF6F0] font-medium transition-colors"
              >
                181 Women
              </a>
              <a
                href="tel:1098"
                className="px-2.5 py-0.5 rounded-md bg-[#5C4537] hover:bg-[#6F5342] text-[#FAF6F0] font-medium transition-colors"
              >
                1098 Child
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "hi" : "en")}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#544135] hover:bg-[#6A5243] text-[#FAF6F0] text-xs font-medium transition-colors cursor-pointer"
              aria-label="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-[#E6B89C]" aria-hidden="true" />
              {lang === "en" ? "हिंदी" : "English"}
            </button>
            <button
              type="button"
              onClick={triggerQuickExit}
              title="Leaves this site immediately (press Esc twice). Note: Cannot guarantee clearing browser history or device monitoring."
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#9E3E33] hover:bg-[#7E2F26] text-white font-semibold text-xs transition-colors cursor-pointer shadow-xs"
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              {t("quickExit")} <span className="opacity-85 font-normal">(Esc×2)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Header Navigation */}
      <header className="sticky top-0 z-30 bg-[#FAF6F0]/92 backdrop-blur-md border-b border-[#E5DACB] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <span className="w-9 h-9 rounded-xl bg-[#3E2D23] text-[#FAF6F0] flex items-center justify-center shadow-xs group-hover:bg-[#544135] transition-colors">
              <Shield className="w-[18px] h-[18px] text-[#E6B89C]" aria-hidden="true" />
            </span>
            <div>
              <div className="font-display font-semibold tracking-tight text-xl leading-none text-[#3E2D23]">
                {t("brand")}
              </div>
              <div className="text-[10px] tracking-[0.14em] uppercase text-[#786355] mt-1 font-medium">
                Support &amp; Connection
              </div>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Main navigation">
            <NavLink to="/" className={navClass} end>
              {t("navHome")}
            </NavLink>
            <NavLink to="/get-help" className={navClass}>
              {t("navGetHelp")}
            </NavLink>
            <NavLink to="/request-support" className={navClass}>
              {t("navRequest")}
            </NavLink>
            <NavLink to="/professionals" className={navClass}>
              {t("navProfessionals")}
            </NavLink>
            <NavLink to="/shelters" className={navClass}>
              {t("navShelters")}
            </NavLink>
            <NavLink to="/helplines" className={navClass}>
              {t("navHelplines")}
            </NavLink>

            <div className="relative" ref={learnRef}>
              <button
                type="button"
                onClick={() => setLearnOpen((v) => !v)}
                aria-expanded={learnOpen}
                aria-haspopup="true"
                className={`px-2.5 xl:px-3 py-1.5 rounded-lg text-[13px] font-medium whitespace-nowrap inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  learnOpen
                    ? "bg-[#E5DACB]/90 text-[#3E2D23]"
                    : "text-[#544135] hover:bg-[#F1EAE0] hover:text-[#3E2D23]"
                }`}
              >
                {t("navLearn")}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    learnOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
              {learnOpen && (
                <div className="absolute right-0 mt-2 w-[340px] rounded-2xl bg-[#FFFDF9] border border-[#E5DACB] shadow-lg p-3 z-40 space-y-3">
                  {LEARN_GROUPS.map((group) => (
                    <div key={group.heading} className="space-y-1">
                      <div className="px-2.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B5E3C]">
                        {group.heading}
                      </div>
                      <div className="grid grid-cols-1 gap-0.5">
                        {group.items.map(([to, label]) => (
                          <Link
                            key={to}
                            to={to}
                            onClick={() => setLearnOpen(false)}
                            className="block px-2.5 py-1.5 rounded-lg text-[13px] text-[#544135] hover:bg-[#F1EAE0] hover:text-[#3E2D23] transition-colors"
                          >
                            {label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <NavLink
              to="/emergency"
              className={({ isActive }) =>
                `ml-1 px-2.5 xl:px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[#9E3E33] text-white"
                    : "text-[#9E3E33] hover:bg-[#F9E7E5]"
                }`
              }
            >
              {t("navEmergency")}
            </NavLink>
          </nav>

          <div className="hidden xl:flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <Link
                  to={getDefaultDashboardPath()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-[#FAF6F0] text-[13.5px] font-medium transition-colors shadow-xs"
                >
                  {t("navDashboard")}
                  {unreadNotifications > 0 && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#9E3E33] text-white text-[11px] tabular-nums">
                      <Bell className="w-3 h-3" aria-hidden="true" />
                      {unreadNotifications}
                    </span>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate("/");
                  }}
                  className="p-2 rounded-xl border border-[#E5DACB] bg-[#FFFDF9] text-[#544135] hover:bg-[#F1EAE0] hover:text-[#3E2D23] transition-colors cursor-pointer"
                  title={t("navLogout")}
                  aria-label={t("navLogout")}
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="px-4 py-2 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-[#FAF6F0] text-[13.5px] font-medium transition-colors shadow-xs"
              >
                {t("navLogin")}
              </Link>
            )}
          </div>

          <button
            type="button"
            className="xl:hidden p-2 rounded-xl border border-[#E5DACB] bg-[#FFFDF9] text-[#3E2D23] hover:bg-[#F1EAE0] transition-colors cursor-pointer"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileOpen && (
          <div className="xl:hidden border-t border-[#E5DACB] bg-[#FFFDF9] px-4 py-5 space-y-4 shadow-md">
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                ["/", "Home"],
                ["/get-help", "Get Help"],
                ["/request-support", "Request Support"],
                ["/emergency", "Emergency Help"],
                ["/professionals", "Find Professional"],
                ["/shelters", "Shelters & NGOs"],
                ["/helplines", "Helplines"],
                ["/types-of-violence", "Types of Abuse"],
                ["/warning-signs", "Warning Signs"],
                ["/counselling", "Counselling"],
                ["/legal-assistance", "Legal Aid"],
                ["/medical-assistance", "Medical Help"],
                ["/digital-safety", "Digital Safety"],
                ["/safety-planning", "Safety Planning"],
                ["/register-professional", "Join as Pro"],
                ["/privacy-policy", "Privacy Policy"],
                ["/faq", "FAQ"],
                ["/contact", "Contact"],
              ].map(([to, label]) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-3 py-2.5 rounded-xl font-medium transition-colors ${
                    to === "/emergency"
                      ? "bg-[#F9E7E5] text-[#9E3E33] font-semibold"
                      : "bg-[#FAF6F0] text-[#3E2D23] hover:bg-[#F1EAE0]"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-[#E5DACB] flex gap-2">
              {user ? (
                <>
                  <Link
                    to={getDefaultDashboardPath()}
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white font-medium text-sm"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      setMobileOpen(false);
                      navigate("/");
                    }}
                    className="px-4 py-2.5 rounded-xl border border-[#E5DACB] text-sm font-medium text-[#3E2D23]"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-xl bg-[#3E2D23] text-white font-medium text-sm"
                >
                  Sign In / Register
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Calm, Transparent Footer */}
      <footer className="bg-[#3E2D23] text-[#E5DACB] mt-20 border-t border-[#544135] no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-10 text-sm">
          <div className="md:col-span-4 space-y-3.5">
            <div className="flex items-center gap-2.5 text-white">
              <span className="w-8 h-8 rounded-lg bg-[#544135] flex items-center justify-center">
                <Shield className="w-4 h-4 text-[#E6B89C]" aria-hidden="true" />
              </span>
              <span className="font-display font-semibold text-xl tracking-tight">SAFENEST</span>
            </div>
            <p className="text-xs leading-relaxed text-[#E5DACB] max-w-sm">{t("tagline")}</p>
            <p className="text-xs leading-relaxed text-[#B9A794] max-w-sm">
              {t("footerDisclaimer")}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#E6B89C] mb-3.5">
              Immediate Support
            </h3>
            <ul className="space-y-2.5 text-xs text-[#DDD0BF]">
              <li>
                <Link to="/emergency" className="hover:text-white transition-colors">
                  Emergency Assistance (112 / 181 / 1098)
                </Link>
              </li>
              <li>
                <Link to="/request-support" className="hover:text-white transition-colors">
                  Request Confidential Support
                </Link>
              </li>
              <li>
                <Link to="/get-help" className="hover:text-white transition-colors">
                  Get Help by Situation
                </Link>
              </li>
              <li>
                <Link to="/helplines" className="hover:text-white transition-colors">
                  Verified Indian Helpline Directory
                </Link>
              </li>
              <li>
                <Link to="/shelters" className="hover:text-white transition-colors">
                  Shelter &amp; NGO Directory
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#E6B89C] mb-3.5">
              Knowledge &amp; Services
            </h3>
            <ul className="space-y-2.5 text-xs text-[#DDD0BF]">
              <li>
                <Link to="/types-of-violence" className="hover:text-white transition-colors">
                  Types of Family Violence
                </Link>
              </li>
              <li>
                <Link to="/warning-signs" className="hover:text-white transition-colors">
                  Recognize Warning Signs
                </Link>
              </li>
              <li>
                <Link to="/counselling" className="hover:text-white transition-colors">
                  Counselling
                </Link>
              </li>
              <li>
                <Link to="/legal-assistance" className="hover:text-white transition-colors">
                  Legal Assistance
                </Link>
              </li>
              <li>
                <Link to="/medical-assistance" className="hover:text-white transition-colors">
                  Medical Assistance
                </Link>
              </li>
              <li>
                <Link to="/digital-safety" className="hover:text-white transition-colors">
                  Digital Safety
                </Link>
              </li>
              <li>
                <Link to="/safety-planning" className="hover:text-white transition-colors">
                  Safety Planning
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[11px] uppercase tracking-[0.14em] font-semibold text-[#E6B89C] mb-3.5">
              Platform &amp; Trust
            </h3>
            <ul className="space-y-2.5 text-xs text-[#DDD0BF]">
              <li>
                <Link to="/about" className="hover:text-white transition-colors">
                  About SAFENEST
                </Link>
              </li>
              <li>
                <Link to="/professionals" className="hover:text-white transition-colors">
                  Find a Verified Professional
                </Link>
              </li>
              <li>
                <Link to="/register-professional" className="hover:text-white transition-colors">
                  Professional Registration
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">
                  Privacy &amp; Safety Policy
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition-colors">
                  Contact &amp; Feedback
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#544135]/80 py-4 px-4 sm:px-6 text-center text-xs text-[#B9A794]">
          Quick Exit note: Leaving this page redirects to a neutral search page, but cannot guarantee clearing browser history, network logs, or monitoring software on a shared device.
        </div>
      </footer>
    </div>
  );
};
