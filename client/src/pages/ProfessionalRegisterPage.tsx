import React, { useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, CheckCircle2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../lib/api";

export const ProfessionalRegisterPage: React.FC = () => {
  const { user, professionalProfile, refreshMe } = useAuth();
  const [fullName, setFullName] = useState(user?.display_name || "");
  const [category, setCategory] = useState("lawyer");
  const [qualifications, setQualifications] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");
  const [orgName, setOrgName] = useState("");
  const [experienceYears, setExperienceYears] = useState("3");
  const [districts, setDistricts] = useState("Bengaluru Urban");
  const [languages, setLanguages] = useState<string[]>(["en", "hi"]);
  const [specializations, setSpecializations] = useState<string[]>(["financial_abuse", "emotional_abuse"]);
  const [availabilityNotes, setAvailabilityNotes] = useState("Mon–Sat 10 AM – 6 PM");
  const [contactEmail, setContactEmail] = useState(user?.email || "");
  const [contactPhone, setContactPhone] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const toggleItem = (list: string[], setList: (v: string[]) => void, val: string) =>
    setList(list.includes(val) ? list.filter((x) => x !== val) : [...list, val]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiRequest("/professionals/register", {
        method: "POST",
        body: {
          full_name: fullName,
          category,
          qualifications,
          licence_number: licenceNumber || undefined,
          organization_name: orgName || undefined,
          experience_years: Number(experienceYears),
          service_districts: districts.split(",").map((s) => s.trim()).filter(Boolean),
          languages,
          specializations,
          availability_notes: availabilityNotes || undefined,
          contact_email: contactEmail,
          contact_phone: contactPhone || undefined,
        },
      });
      await refreshMe();
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">
          Credential Verification &amp; Onboarding
        </p>
        <h1 className="text-3xl font-bold text-[#3E2D23]">Professional Registration</h1>
        <p className="text-sm text-[#544135]">
          Lawyers, licensed counsellors, doctors, social workers, NGO representatives, and shelter representatives must undergo administrator credential verification before appearing in the public directory or receiving referrals.
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl bg-white border border-[#E5DACB] p-8 space-y-4">
          <h2 className="font-bold text-lg text-[#3E2D23]">Step 1: Create or Sign In to a Professional Account</h2>
          <p className="text-sm text-[#544135]">
            Register with the <strong>Verified Professional</strong> role first, then return here to submit your credentials.
          </p>
          <Link to="/auth?mode=register&role=professional" className="inline-block px-5 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
            Sign In / Create Professional Account
          </Link>
        </div>
      ) : professionalProfile || done ? (
        <div className="rounded-2xl bg-white border border-[#E5DACB] p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#546B4D]">
            <CheckCircle2 className="w-6 h-6" />
            <h2 className="font-bold text-xl text-[#3E2D23]">Professional Credentials Submitted</h2>
          </div>
          <p className="text-sm text-[#544135]">
            Current verification status:{" "}
            <strong className="uppercase text-[#8B5E3C]">
              {professionalProfile?.verification_status || "pending"}
            </strong>
            . You will appear in the public directory and receive coordinator referrals once verified by an administrator.
          </p>
          <Link to="/dashboard/professional" className="inline-block px-5 py-2.5 rounded-xl bg-[#3E2D23] text-white text-sm font-semibold">
            Open Professional Dashboard
          </Link>
        </div>
      ) : !user.roles.includes("professional") ? (
        <div className="rounded-2xl bg-[#F1EAE0] border border-[#E5DACB] p-6 text-sm text-[#3E2D23]">
          Your current account does not have the <strong>professional</strong> role. Please sign out and register a new account selecting <em>Verified Professional</em>.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-3xl bg-white border border-[#E5DACB] p-6 sm:p-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Full Name *</label>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Professional Category *</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm">
                <option value="lawyer">Lawyer / Legal Aid</option>
                <option value="counsellor">Licensed Counsellor</option>
                <option value="doctor">Doctor / Healthcare</option>
                <option value="social_worker">Social Worker</option>
                <option value="ngo_representative">NGO Representative</option>
                <option value="shelter_representative">Shelter Representative</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#544135] mb-1">Qualifications &amp; Degrees *</label>
              <input value={qualifications} onChange={(e) => setQualifications(e.target.value)} required placeholder="e.g., LL.B., Family Law Panel / M.Phil Clinical Psychology" className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Registration / Licence Number (where applicable)</label>
              <input value={licenceNumber} onChange={(e) => setLicenceNumber(e.target.value)} placeholder="Bar Council / RCI / NMC / NGO Reg No." className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Organization / Practice</label>
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Years of Experience *</label>
              <input type="number" min={0} max={70} value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Service Districts (comma-separated) *</label>
              <input value={districts} onChange={(e) => setDistricts(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Official Contact Email *</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} required className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#544135] mb-1">Official Phone (optional)</label>
              <input value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#544135] mb-1">Availability Schedule Notes</label>
              <input value={availabilityNotes} onChange={(e) => setAvailabilityNotes(e.target.value)} className="w-full rounded-xl border border-[#D8CBB9] px-3.5 py-2.5 text-sm" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#544135]">Languages Spoken</div>
            <div className="flex gap-3">
              {[["en", "English"], ["hi", "Hindi (हिंदी)"]].map(([code, lbl]) => (
                <label key={code} className="inline-flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={languages.includes(code)} onChange={() => toggleItem(languages, setLanguages, code)} />
                  {lbl}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#544135]">Areas of Specialization</div>
            <div className="flex flex-wrap gap-2">
              {[
                "physical_violence",
                "sexual_abuse",
                "emotional_abuse",
                "psychological_abuse",
                "financial_abuse",
                "technology_facilitated_abuse",
                "child_abuse",
                "elder_abuse_or_neglect",
              ].map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => toggleItem(specializations, setSpecializations, spec)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer capitalize ${
                    specializations.includes(spec)
                      ? "bg-[#3E2D23] text-white border-[#3E2D23]"
                      : "bg-[#FAF6F0] text-[#544135] border-[#E5DACB]"
                  }`}
                >
                  {spec.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-[#9E3E33]">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#3E2D23] hover:bg-[#544135] text-white font-semibold text-sm cursor-pointer"
          >
            <BadgeCheck className="w-4 h-4" />
            {saving ? "Submitting..." : "Submit for Admin Verification"}
          </button>
        </form>
      )}
    </div>
  );
};
