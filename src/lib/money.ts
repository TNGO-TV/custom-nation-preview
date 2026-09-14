export function money(cents: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" }).format((cents || 0) / 100);
}

export function parseZar(value: string) {
  const amount = Number(String(value).replace(/,/g, "").trim());
  if (!Number.isFinite(amount) || amount < 0) throw new Error("Enter a valid amount in ZAR.");
  return Math.round(amount * 100);
}
