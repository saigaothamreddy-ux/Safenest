import React from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Lock, PhoneCall, ShieldAlert } from "lucide-react";

export const DigitalSafetyPage: React.FC = () => (
  <div className="max-w-5xl mx-auto px-4 py-10 space-y-8">
    <div className="space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Technology-Facilitated Abuse</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Digital Safety Basics</h1>
      <p className="text-base text-[#544135]">
        Digital tools, phones, and accounts can be misused to monitor, threaten, impersonate, or financially exploit people. Take precautions only when doing so will not increase personal risk.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {[
        ["Account Passwords & Two-Factor Authentication", "Use unique passwords for email, banking, and social accounts. Enable app-based two-factor authentication (2FA) and sign out unknown devices from Google/Apple/WhatsApp linked-device settings."],
        ["OTPs, Banking PINs & Financial Apps", "Never share an OTP, UPI PIN, or banking password. Check SMS/email forwarding rules that might silently copy alerts to someone else."],
        ["Location Sharing & Device Privacy", "Review shared location settings in Google Maps, Find My, WhatsApp Live Location, and family cloud groups. If you suspect spyware, use a trusted friend's or public library device to seek help."],
        ["Browser History & Quick Exit Limits", "Using private/incognito browsing helps locally, and SAFENEST's Quick Exit redirects immediately—but neither can guarantee erasing router logs, carrier bills, or installed parental/monitoring software."],
      ].map(([title, desc]) => (
        <div key={title} className="rounded-2xl bg-white border border-[#E5DACB] p-6 space-y-2">
          <Lock className="w-5 h-5 text-[#8B5E3C]" />
          <h2 className="font-bold text-[#3E2D23]">{title}</h2>
          <p className="text-sm text-[#544135] leading-relaxed">{desc}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl bg-[#3E2D23] text-[#FAF6F0] p-6 space-y-4">
      <div className="flex items-center gap-2 font-bold text-lg text-white">
        <ShieldAlert className="w-5 h-5 text-[#E6B89C]" />
        Report Cyber Harassment, Image Abuse, or Online Financial Fraud in India
      </div>
      <div className="flex flex-wrap gap-3">
        <a href="tel:1930" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#9E3E33] text-white font-semibold text-sm">
          <PhoneCall className="w-4 h-4" /> Call 1930 (Cybercrime Helpline)
        </a>
        <a
          href="https://cybercrime.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#3E2D23] font-semibold text-sm"
        >
          Visit cybercrime.gov.in <ExternalLink className="w-4 h-4" />
        </a>
        <Link to="/request-support" className="px-5 py-2.5 rounded-xl border border-[#8B5E3C] text-white font-semibold text-sm">
          Request Digital Safety Coordinator
        </Link>
      </div>
    </div>
  </div>
);
