// Shared elapsed seconds from the first backswing sample to the instep contact.
export const strikeDuration = 0.82;
export const instepContact = strikeDuration * 0.5;
export function kickSample(clock: number, release: number) {
  const t = clock - release + instepContact;
  return t >= 0 && t < strikeDuration ? t : undefined;
}
