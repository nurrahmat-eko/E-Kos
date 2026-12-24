export function formatIDR(amount) {
  const num = Math.round(Number(amount || 0));
  const sign = num < 0 ? '-' : '';
  return `${sign}Rp${Math.abs(num).toLocaleString('id-ID')}`;
}

/**
 * Menghitung total sewa sesuai aturan pembulatan backend:
 * total = floor(monthlyPrice * durationMonths * (1 - discountPercent / 100) + 0.5)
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

/**
 * Harga rata-rata per bulan (informasional) dari total periode yang dibulatkan.
 */
export function calculateEffectiveMonthlyPrice(
  monthlyPrice,
  durationMonths,
  discountPercent = 0
) {
  const months = Number(durationMonths);
  if (!months || months <= 0) return 0;
  const { total } = calculateTotalRent(monthlyPrice, months, discountPercent);
  return Math.floor(total / months + 0.5);
}
