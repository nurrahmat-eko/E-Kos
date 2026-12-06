const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export function formatIDR(amount) {
  const num = Number(amount || 0);
  return idrFormatter.format(Math.round(num));
}

/**
 * Menghitung total sewa sesuai BR-03:
 * total = round_half_up(monthlyPrice * durationMonths * (1 - discountPercent / 100))
 */
export function calculateTotalRent(monthlyPrice, durationMonths, discountPercent = 0) {
  const subtotal = Number(monthlyPrice) * Number(durationMonths);
  const raw = subtotal * (1 - Number(discountPercent) / 100);
  const total = Math.floor(raw + 0.5);
  return {
    subtotal,
    discountPercent: Number(discountPercent),
    discountAmount: subtotal - total,
    total,
  };
}
