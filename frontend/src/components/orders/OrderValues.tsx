export function money(currency: string, value: number) {
  return currency + value.toLocaleString(currency === "₹" ? "en-IN" : "en-US", {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
}

export default function OrderValues({ values }: { values: Record<string, number> }) {
  const currencies = Object.keys(values).sort();
  if (!currencies.length) return <>—</>;
  return currencies.map(currency => (
    <span key={currency} className="block tabular-nums [overflow-wrap:anywhere]">
      {money(currency, values[currency])}
    </span>
  ));
}
