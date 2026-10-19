export const validateEmail = (email) => {
  if (!email || !email.trim()) return true; // Optional field logic if empty
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const validatePhone = (phone) => {
  if (!phone) return false;
  return /^\d{10,15}$/.test(phone.trim().replace(/\s/g, ""));
};

export const sanitizePhone = (val) => {
  if (!val) return "";
  return String(val).replace(/\D/g, "").slice(0, 15);
};
