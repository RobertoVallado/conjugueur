/**
 * 7108 → "7 108" (no-break space), as Intl.NumberFormat('fr-CA') writes it.
 * Not Intl itself: building that formatter costs ~75 ms on a throttled phone.
 */
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0');
