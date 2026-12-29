export function canGenerate(deadline) {
  return Number.isFinite(deadline) && deadline - Date.now() >= 60_000;
}
