const SIMULATION_DURATIONS = [1, 6, 12];

/**
 * Total sewa dengan aritmetika bilangan bulat (Keputusan Implementasi 3.4):
 * basis = round(discountPercent x 100)
 * total = floor((monthlyPrice x durationMonths x (10000 - basis) + 5000) / 10000)
 * discountPercent boleh number, string, atau Prisma Decimal.
 */
export function calculateTotalRent(
  monthlyPrice,
  durationMonths,
  discountPercent = 0,
) {
  const basis = Math.round(Number(discountPercent) * 100);
  if (
    !Number.isInteger(monthlyPrice) ||
    !Number.isInteger(durationMonths) ||
    !Number.isFinite(basis) ||
    monthlyPrice < 0 ||
    durationMonths <= 0 ||
    basis < 0 ||
    basis > 10000
  ) {
    throw new RangeError("Input perhitungan harga tidak valid.");
  }
  return Math.floor(
    (monthlyPrice * durationMonths * (10000 - basis) + 5000) / 10000,
  );
}

/**
 * Simulasi harga untuk 1, 6, dan 12 bulan.
 * discounts: [{ durationMonths, discountPercent }]. Durasi 1 bulan tanpa diskon.
 * Mengembalikan array kosong jika harga belum ditetapkan.
 */
export function buildPriceSimulation(monthlyPrice, discounts = []) {
  if (monthlyPrice == null) return [];
  return SIMULATION_DURATIONS.map((durationMonths) => {
    const found = discounts.find((d) => d.durationMonths === durationMonths);
    const discountPercent = found ? Number(found.discountPercent) : 0;
    return {
      durationMonths,
      monthlyPrice,
      discountPercent,
      total: calculateTotalRent(monthlyPrice, durationMonths, discountPercent),
    };
  });
}
