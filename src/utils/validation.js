export const validateEmail = (email) => {
  if (!email) return true; // Optional field logic if it's empty
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export const validatePhone = (phone) => {
  if (!phone) return false;
  return /^\d{10}$/.test(phone.trim().replace(/\s/g, ''));
};
