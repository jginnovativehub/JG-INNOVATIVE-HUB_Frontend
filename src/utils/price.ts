export const formatPrice = (price: number) => {
  return price.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export const GST_RATE = 0.18;

/**
 * Compute GST-inclusive retail price rounded to whole rupees for display.
 * Backend stores GST-exclusive sellingPrice and charges 18% GST at checkout/invoice.
 */
export const getGstInclusivePrice = (exGstPrice: number, gstPercentage = 18): number => {
  const base = Number(exGstPrice) || 0;
  if (base <= 0) return 0;
  const pct = Number.isFinite(gstPercentage) && gstPercentage > 0 ? gstPercentage : 18;
  return Math.round(base * (1 + pct / 100));
};

export const formatRupees = (amount: number): string => {
  return Math.round(Number(amount) || 0).toLocaleString('en-IN');
};

/**
 * Compute integer % OFF comparing MRP against GST-inclusive selling price.
 */
export const getDiscountPercent = (mrp: number, inclusivePrice: number): number => {
  if (!mrp || mrp <= 0 || inclusivePrice <= 0 || inclusivePrice >= mrp) return 0;
  return Math.round(((mrp - inclusivePrice) / mrp) * 100);
};

export const calculateGstBreakdown = (subtotal: number) => {
  const sub = Math.round(subtotal * 100) / 100;
  const gstAmount = Math.round(sub * GST_RATE * 100) / 100;
  const total = Math.round((sub + gstAmount) * 100) / 100;
  return { subtotal: sub, gstAmount, total };
};
