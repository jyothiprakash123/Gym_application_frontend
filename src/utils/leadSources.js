export const SOURCE_CATEGORY_OPTIONS = [
  {
    key: "internal_direct",
    label: "Internal Team Referrals & Direct Leads",
    shortLabel: "Internal & Direct",
    sources: ["Walk-in", "Member Referral", "Staff Referral", "Referral", "Direct", "Phone Inquiry"],
  },
  {
    key: "paid_marketing",
    label: "Paid Marketing Campaigns & Ads",
    shortLabel: "Paid Marketing",
    sources: ["Instagram Ads", "Facebook Ads", "Google Ads", "Meta Ads", "YouTube Ads", "Paid Ads", "Influencer", "Print / Flyer"],
  },
  {
    key: "organic_external",
    label: "Organic Leads & Other External Sources",
    shortLabel: "Organic & External",
    sources: ["Website", "Social Media", "Google Search", "Organic", "Event / Partner", "Other"],
  },
];

export const CAMPAIGN_CHANNELS = [
  "Instagram Ads",
  "Facebook Ads",
  "Google Ads",
  "Meta Ads",
  "YouTube Ads",
  "Influencer",
  "Print / Flyer",
  "Paid Ads",
];

export const classifyLeadSource = (source, explicitCategory = null) => {
  if (explicitCategory && SOURCE_CATEGORY_OPTIONS.some((c) => c.key === explicitCategory)) {
    return explicitCategory;
  }
  const s = String(source || "").trim().toLowerCase();
  if (!s) return "organic_external";
  if (
    s.includes("referral") ||
    s.includes("walk-in") ||
    s.includes("walk in") ||
    s.includes("walkin") ||
    s.includes("direct") ||
    s.includes("staff") ||
    s.includes("internal") ||
    s.includes("phone")
  ) {
    return "internal_direct";
  }
  if (
    s.includes("ad") ||
    s.includes("paid") ||
    s.includes("campaign") ||
    s.includes("sponsored") ||
    s.includes("meta") ||
    s.includes("ppc") ||
    s.includes("influencer") ||
    s.includes("flyer") ||
    s.includes("print") ||
    s.includes("banner") ||
    s.includes("hoarding")
  ) {
    return "paid_marketing";
  }
  return "organic_external";
};

export const getCategoryMeta = (categoryKey) => {
  return (
    SOURCE_CATEGORY_OPTIONS.find((c) => c.key === categoryKey) ||
    SOURCE_CATEGORY_OPTIONS[2]
  );
};

export const getPreviousMonthKey = (refDate = new Date()) => {
  const d = new Date(refDate);
  let year = d.getFullYear();
  let month = d.getMonth();
  if (month === 0) {
    year -= 1;
    month = 12;
  }
  return `${year}-${String(month).padStart(2, "0")}`;
};

export const getCurrentMonthKey = (refDate = new Date()) => {
  const d = new Date(refDate);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export const formatCurrencyINR = (amount) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
};
