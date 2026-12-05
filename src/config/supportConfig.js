export const SUPPORT_EMAIL = (import.meta.env.VITE_SUPPORT_EMAIL || "").trim();

export const SUPPORT_PHONE = (import.meta.env.VITE_SUPPORT_PHONE || "").trim();

export const SUPPORT_PHONE_HREF = SUPPORT_PHONE
  ? `tel:${SUPPORT_PHONE.replace(/[^+\d]/g, "")}`
  : "";
