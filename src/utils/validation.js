export const validateEmail = (email) => {
  if (!email || !email.trim()) return true; // Optional field logic if empty
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

/**
 * Sanitizes phone input: strips all non-digit characters and caps at 10 digits.
 * @param {string|number} value
 * @returns {string} 0-10 digit string
 */
export const sanitizePhone = (value) => {
  if (!value) return "";
  let digits = String(value).replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  return digits.slice(0, 10);
};

/**
 * Validates Indian mobile numbers: exactly 10 digits starting with 6, 7, 8, or 9.
 * @param {string|number} value
 * @returns {boolean}
 */
export const isValidPhone = (value) => {
  if (!value) return false;
  const cleaned = String(value).replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(cleaned);
};

// Backward-compatibility alias
export const validatePhone = isValidPhone;

/**
 * Sane maximum monetary amount: ₹1,00,00,000 (1 Crore)
 */
export const MAX_MONEY_AMOUNT = 10000000;

/**
 * Validates a monetary input field:
 * - Must be a valid positive number
 * - Up to 2 decimal places (no fractional paise)
 * - No negatives
 * - Sane maximum (<= ₹1,00,00,000)
 *
 * @param {string|number} value
 * @param {Object} [options]
 * @param {string} [options.fieldName="Amount"]
 * @param {boolean} [options.allowZero=false]
 * @param {number} [options.min=0.01]
 * @param {number} [options.max=MAX_MONEY_AMOUNT]
 * @returns {{ isValid: boolean, error?: string, parsedAmount?: number }}
 */
export const validateMoneyAmount = (value, options = {}) => {
  const {
    fieldName = "Amount",
    allowZero = false,
    min = allowZero ? 0 : 0.01,
    max = MAX_MONEY_AMOUNT,
  } = options;

  if (value === undefined || value === null || String(value).trim() === "") {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const str = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    return { isValid: false, error: `${fieldName} must be a valid number` };
  }

  const num = Number(str);
  if (isNaN(num) || !isFinite(num)) {
    return { isValid: false, error: `${fieldName} must be a valid number` };
  }

  if (num < 0) {
    return { isValid: false, error: `${fieldName} cannot be negative` };
  }

  if (!allowZero && num <= 0) {
    return { isValid: false, error: `${fieldName} must be greater than 0` };
  }

  if (num < min) {
    return { isValid: false, error: `${fieldName} must be at least ₹${min}` };
  }

  if (num > max) {
    return { isValid: false, error: `${fieldName} cannot exceed ₹${max.toLocaleString("en-IN")}` };
  }

  // Check decimals: at most 2 decimal places
  if (str.includes(".")) {
    const parts = str.split(".");
    if (parts[1] && parts[1].length > 2) {
      return { isValid: false, error: `${fieldName} cannot have more than 2 decimal places` };
    }
  }

  return { isValid: true, parsedAmount: Math.round(num * 100) / 100 };
};

/**
 * Standardized Indian Rupees (en-IN) currency formatter.
 * Formats consistently with ₹ and 2 decimal places.
 *
 * @param {number|string} amount
 * @param {boolean} [alwaysShowDecimals=true]
 * @returns {string} e.g. "₹1,50,000.00"
 */
export const formatCurrencyINR = (amount, alwaysShowDecimals = true) => {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: alwaysShowDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
};
