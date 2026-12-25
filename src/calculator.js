/**
 * Round a monetary amount to 2 decimal places.
 * @param {number} value
 * @returns {number}
 */
export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export const PLATFORM_META = {
  burgerking: {
    id: 'burgerking',
    name: 'Burger King Direct',
    shortName: 'BK Direct',
    brandColor: '#D62300',
    accentBg: 'bg-red-500/15',
    accentText: 'text-red-400',
    accentBorder: 'border-red-500/40'
  },
  swiggy: {
    id: 'swiggy',
    name: 'Swiggy',
    shortName: 'Swiggy',
    brandColor: '#FC8019',
    accentBg: 'bg-orange-500/15',
    accentText: 'text-orange-400',
    accentBorder: 'border-orange-500/40'
  },
  zomato: {
    id: 'zomato',
    name: 'Zomato',
    shortName: 'Zomato',
    brandColor: '#E23744',
    accentBg: 'bg-rose-500/15',
    accentText: 'text-rose-400',
    accentBorder: 'border-rose-500/40'
  }
};

/**
 * Calculate the full bill for a single platform:
 * total = itemPrice + deliveryFee + packagingFee + platformFee + 5% GST - couponDiscount
 *
 * @param {object} params
 * @param {string} params.platformId
 * @param {number} params.itemPrice
 * @param {number} params.deliveryFee
 * @param {number} params.packagingFee
 * @param {number} params.platformFee
 * @param {{ code: string, discount: number, label: string } | null} params.coupon
 * @param {string} params.url
 * @param {'live'|'estimated'} params.source
 * @param {string} [params.note]
 * @param {string} [params.matchedItemName]
 */
export function calculatePlatformBill({
  platformId,
  itemPrice,
  deliveryFee,
  packagingFee,
  platformFee,
  coupon,
  url,
  source = 'estimated',
  note = '',
  matchedItemName = ''
}) {
  const safeItemPrice = round2(Math.max(0, itemPrice));
  const safeDelivery = round2(Math.max(0, deliveryFee));
  const safePackaging = round2(Math.max(0, packagingFee));
  const safePlatform = round2(Math.max(0, platformFee));
  const gst = round2(safeItemPrice * 0.05);
  const couponDiscount = round2(Math.max(0, coupon?.discount || 0));

  const subtotalBeforeCoupon = round2(
    safeItemPrice + safeDelivery + safePackaging + safePlatform + gst
  );
  const totalBill = round2(Math.max(0, subtotalBeforeCoupon - couponDiscount));

  const meta = PLATFORM_META[platformId] || {
    id: platformId,
    name: platformId,
    shortName: platformId,
    brandColor: '#6366f1'
  };

  return {
    platformId,
    platformName: meta.name,
    shortName: meta.shortName,
    brandColor: meta.brandColor,
    matchedItemName,
    source,
    note,
    url,
    breakdown: {
      itemPrice: safeItemPrice,
      deliveryFee: safeDelivery,
      packagingFee: safePackaging,
      platformFee: safePlatform,
      gst,
      gstRate: '5%',
      couponDiscount,
      couponCode: coupon?.code || null,
      couponLabel: coupon?.label || null,
      subtotalBeforeCoupon,
      totalBill
    }
  };
}

/**
 * Compare bills across platforms and compute the cheapest winner and savings.
 * @param {Array<ReturnType<typeof calculatePlatformBill>>} bills
 */
export function summarizeComparison(bills) {
  const sorted = [...bills].sort(
    (a, b) => a.breakdown.totalBill - b.breakdown.totalBill
  );

  const cheapest = sorted[0];
  const secondCheapest = sorted[1] || cheapest;
  const mostExpensive = sorted[sorted.length - 1] || cheapest;

  const savingsVsNext = round2(
    secondCheapest.breakdown.totalBill - cheapest.breakdown.totalBill
  );
  const savingsVsHighest = round2(
    mostExpensive.breakdown.totalBill - cheapest.breakdown.totalBill
  );

  return {
    ranked: sorted,
    cheapestPlatformId: cheapest.platformId,
    cheapestPlatformName: cheapest.platformName,
    cheapestTotal: cheapest.breakdown.totalBill,
    highestTotal: mostExpensive.breakdown.totalBill,
    savingsVsNext,
    savingsVsHighest,
    redirectUrl: cheapest.url
  };
}
