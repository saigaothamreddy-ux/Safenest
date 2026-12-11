import React from "react";
import { Link } from "react-router-dom";

const TYPES = [
  {
    num: "01",
    title: "Physical & Sexual Abuse",
    summary:
      "Using force to hurt, injure, restrain, or intimidate another person; or any sexual contact or activity without freely given consent, including coercion, threats, or exploitation.",
    examples: [
      "Hitting, pushing, restraining, or causing unexplained injuries",
      "Withholding urgent medical attention or blocking movement",
      "Sexual coercion, pressure, or non-consensual acts within a relationship",
    ],
    safeguard: "Safety and medical care come first. In immediate danger, call 112 or move to a safer place.",
    link: "/emergency",
    linkLabel: "Emergency & Medical Resources",
  },
  {
    num: "02",
    title: "Emotional & Psychological Abuse",
    summary:
      "Harmful behaviour does not have to leave a physical injury to affect someone deeply. Repeated humiliation, threats, and control erode confidence and safety.",
    examples: [
      "Insults and humiliation — repeatedly putting someone down or mocking them",
      "Threats and intimidation — using fear to force compliance or silence",
      "Isolation — restricting contact with friends, relatives, or support",
      "Constant control — monitoring choices, clothing, movements, or everyday decisions",
    ],
    safeguard: "The responsibility for abuse always lies with the person choosing to abuse.",
    link: "/counselling",
    linkLabel: "Explore Confidential Counselling",
  },
  {
    num: "03",
    title: "Financial Abuse",
    summary:
      "Occurs when someone uses money or economic resources to control, exploit, or restrict another person's independence.",
    examples: [
      "Taking someone's earnings or salary without permission",
      "Preventing access to bank accounts, ATM cards, or household money",
      "Forcing someone to hand over income or leave employment",
      "Creating loans or debt in another person's name",
    ],
    safeguard: "Build financial awareness, secure important records when safe, and consult verified legal aid (15100).",
    link: "/legal-assistance",
    linkLabel: "Explore Legal-Aid Support",
  },
  {
    num: "04",
    title: "Technology-Facilitated Abuse",
    summary:
      "Digital tools, phones, accounts, and online platforms can be misused to threaten, monitor, embarrass, or exploit family members.",
    examples: [
      "Accessing phones, email, or social accounts without permission",
      "Sharing or threatening to share private photos or messages",
      "Impersonation, online harassment, or unwanted GPS/location tracking",
      "OTP, banking, or online financial coercion and scams",
    ],
    safeguard: "Use unique passwords and 2FA; never share OTPs or banking PINs; report cyber abuse via 1930 / cybercrime.gov.in.",
    link: "/digital-safety",
    linkLabel: "Digital Safety Guide",
  },
  {
    num: "05",
    title: "Child Abuse & Neglect",
    summary:
      "Children exposed to or experiencing family violence may suffer fear, disrupted learning, physical harm, or difficulty trusting adults.",
    examples: [
      "Physical punishment causing injury, verbal terrorizing, or sexual exploitation",
      "Witnessing violence between caregivers inside the home",
      "Neglect of food, schooling, safety, or medical care",
    ],
    safeguard: "Call Child Helpline 1098 (24x7) immediately if a child is at risk. SAFENEST applies restricted safeguarding access.",
    link: "/request-support",
    linkLabel: "Report Safely / Request Safeguarding Help",
  },
  {
    num: "06",
    title: "Elder Abuse or Neglect",
    summary:
      "Older or dependent adults who rely on family members for care, housing, or daily support can face neglect, financial exploitation, or intimidation.",
    examples: [
      "Withholding medication, food, or medical visits",
      "Coercing property transfers or taking pensions without consent",
      "Verbal humiliation, isolation, or threats of abandonment",
    ],
    safeguard: "Connect with Elder Line 14567 and SAFENEST verified social workers, doctors, and legal-aid lawyers.",
    link: "/request-support",
    linkLabel: "Request Elder Support",
  },
];

export const TypesOfViolencePage: React.FC = () => (
  <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
    <div className="max-w-3xl space-y-2">
      <p className="text-xs uppercase tracking-widest text-[#8B5E3C] font-semibold">Understanding Harm</p>
      <h1 className="text-3xl font-bold text-[#3E2D23]">Types of Family Violence</h1>
      <p className="text-base text-[#544135]">
        Abuse is not always visible. It can involve physical force, emotional intimidation, financial restriction, or digital surveillance—affecting women, children, partners, and older adults.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {TYPES.map((t) => (
        <div key={t.num} className="rounded-2xl bg-white border border-[#E5DACB] p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#3E2D23] text-white font-bold text-sm flex items-center justify-center">
                {t.num}
              </span>
              <h2 className="text-xl font-bold text-[#3E2D23]">{t.title}</h2>
            </div>
            <p className="text-sm text-[#544135] leading-relaxed">{t.summary}</p>
            <ul className="list-disc pl-5 text-sm text-[#3E2D23] space-y-1">
              {t.examples.map((ex) => (
                <li key={ex}>{ex}</li>
              ))}
            </ul>
            <div className="rounded-xl bg-[#F1EAE0] p-3 text-xs text-[#3E2D23]">
              <strong>Key Safeguard:</strong> {t.safeguard}
            </div>
          </div>
          <Link to={t.link} className="text-sm font-semibold text-[#8B5E3C] hover:underline">
            {t.linkLabel} →
          </Link>
        </div>
      ))}
    </div>
  </div>
);
