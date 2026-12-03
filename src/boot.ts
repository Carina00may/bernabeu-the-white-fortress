// Each label is emitted only after the previous construction step has completed.
const status = document.querySelector<HTMLElement>('#loadStatus')!;
export async function progress(label: string) {
  status.textContent = label;
  await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}
