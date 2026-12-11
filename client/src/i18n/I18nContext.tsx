import React, { createContext, useContext, useState } from "react";

export type Lang = "en" | "hi";

const dict: Record<Lang, Record<string, string>> = {
  en: {
    brand: "SAFENEST",
    tagline: "YOU ARE NOT ALONE. WE HELP YOU FIND THE RIGHT SUPPORT.",
    subtitle: "A safe home should be a place of respect—not fear.",
    quickExit: "Quick Exit",
    emergencyBanner: "In immediate danger? Call 112 (Emergency), 181 (Women), 1098 (Child) now.",
    navHome: "Home",
    navGetHelp: "Get Help",
    navRequest: "Request Support",
    navProfessionals: "Find a Professional",
    navShelters: "Shelters & NGOs",
    navHelplines: "Helplines",
    navLearn: "Learn & Safety",
    navEmergency: "Emergency",
    navLogin: "Sign In",
    navDashboard: "Dashboard",
    navLogout: "Sign Out",
    heroTitle: "Safe, human-led support—without having to search alone.",
    heroDesc:
      "SAFENEST connects people affected by family violence with verified lawyers, licensed counsellors, doctors, social workers, shelters, and national helplines through a calm, confidential coordination workflow.",
    ctaRequest: "Request Confidential Support",
    ctaEmergency: "Immediate Emergency Numbers",
    ctaAnonymous: "Anonymous enquiry available — no account required",
    howTitle: "How SAFENEST Coordinates Human Support",
    step1: "1. Share only what feels safe",
    step1Desc: "Submit a guided request anonymously or with an account—no forced ID or photo uploads.",
    step2: "2. Human coordinator review",
    step2Desc: "A trained human coordinator assesses urgency, language, and district—never an automated bot.",
    step3: "3. Verified professional match",
    step3Desc: "We send a referral to an admin-verified lawyer, counsellor, doctor, or shelter representative.",
    step4: "4. You stay in control",
    step4Desc: "Once a professional accepts, you choose whether to continue or close your request anytime.",
    footerDisclaimer:
      "SAFENEST is a human-support intermediary and does not replace police, hospitals, courts, statutory child-protection services, or emergency responders.",
  },
  hi: {
    brand: "SAFENEST (सेफनेस्ट)",
    tagline: "आप अकेले नहीं हैं। हम आपको सही सहायता खोजने में मदद करते हैं।",
    subtitle: "एक सुरक्षित घर सम्मान की जगह होनी चाहिए—डर की नहीं।",
    quickExit: "तुरंत बाहर निकलें",
    emergencyBanner: "तत्काल खतरे में हैं? अभी 112 (आपातकाल), 181 (महिला), 1098 (बाल सहायता) पर कॉल करें।",
    navHome: "होम",
    navGetHelp: "सहायता प्राप्त करें",
    navRequest: "सहायता अनुरोध",
    navProfessionals: "विशेषज्ञ खोजें",
    navShelters: "आश्रय और एनजीओ",
    navHelplines: "हेल्पलाइन",
    navLearn: "जानकारी और सुरक्षा",
    navEmergency: "आपातकाल",
    navLogin: "लॉग इन",
    navDashboard: "डैशबोर्ड",
    navLogout: "लॉग आउट",
    heroTitle: "सुरक्षित, मानवीय सहायता—अकेले भटके बिना।",
    heroDesc:
      "SAFENEST पारिवारिक हिंसा से प्रभावित लोगों को सत्यापित वकीलों, परामर्शदाताओं, डॉक्टरों, सामाजिक कार्यकर्ताओं, आश्रय गृहों और राष्ट्रीय हेल्पलाइनों से गोपनीय रूप से जोड़ता है।",
    ctaRequest: "गोपनीय सहायता का अनुरोध करें",
    ctaEmergency: "तत्काल आपातकालीन नंबर",
    ctaAnonymous: "गुमनाम अनुरोध उपलब्ध — खाता बनाने की आवश्यकता नहीं",
    howTitle: "SAFENEST मानवीय सहायता कैसे समन्वित करता है",
    step1: "1. केवल उतना साझा करें जितना सुरक्षित लगे",
    step1Desc: "बिना खाता बनाए या लॉग इन करके अनुरोध भेजें—किसी पहचान पत्र या फोटो की अनिवार्यता नहीं।",
    step2: "2. मानव समन्वयक द्वारा समीक्षा",
    step2Desc: "एक प्रशिक्षित समन्वयक आपकी भाषा, जिले और आवश्यकता के अनुसार समीक्षा करता है।",
    step3: "3. सत्यापित विशेषज्ञ से मिलान",
    step3Desc: "हम केवल प्रशासक द्वारा सत्यापित वकील, काउंसलर, डॉक्टर या आश्रय प्रतिनिधि को रेफरल भेजते हैं।",
    step4: "4. निर्णय आपके हाथ में",
    step4Desc: "विशेषज्ञ की स्वीकृति के बाद आप चुनते हैं कि सहायता जारी रखनी है या अनुरोध बंद करना है।",
    footerDisclaimer:
      "SAFENEST एक मानवीय सहायता मध्यस्थ मंच है और यह पुलिस, अस्पताल, न्यायालय या आपातकालीन सेवाओं का स्थान नहीं लेता।",
  },
};

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nCtx | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("safenest_lang");
    return saved === "hi" ? "hi" : "en";
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("safenest_lang", l);
    document.documentElement.lang = l;
  };

  const t = (key: string) => dict[lang][key] ?? dict.en[key] ?? key;

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
};

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
