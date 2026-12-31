/** The approved buying rule. Amounts are cents. From an average SOLD price it
 *  keeps $15 for costs and $60 profit at most, $150 at least ($100 on devices
 *  that resell for under $300), rounded down to $5. null = no profit left. */
export function offerFrom(average: number): [number, number] | null {
  const quick = Math.round(average * 0.9), five = (n: number) => Math.floor(n / 500) * 500;
  const low = five(quick - 1500 - (quick < 30000 ? 10000 : 15000)), high = five(quick - 1500 - 6000);
  return low >= 500 && high >= low ? [low, high] : null;
}
