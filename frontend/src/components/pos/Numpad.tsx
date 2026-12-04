"use client";

interface NumpadProps {
  value: string;
  onChange: (val: string) => void;
  totalAmount: number;
}

export default function Numpad({ value, onChange, totalAmount }: NumpadProps) {
  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", "000", "C"];

  const handleKey = (k: string) => {
    if (k === "C") {
      onChange("");
      return;
    }
    const next = `${value}${k}`.replace(/^0+/, "");
    onChange(next || "0");
  };

  const quickAmounts = [totalAmount, 50000, 100000].filter(
    (v, idx, arr) => v > 0 && arr.indexOf(v) === idx
  );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap gap-1.5">
        {quickAmounts.map((amt) => (
          <button
            key={amt}
            type="button"
            onClick={() => onChange(String(amt))}
            className="flex-1 py-1.5 px-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-900 border border-neutral-300 text-xs font-semibold tabular-nums transition-colors"
          >
            {amt === totalAmount ? "Uang Pas" : `Rp ${(amt / 1000).toLocaleString("id-ID")}rb`}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => handleKey(k)}
            className={`py-2.5 rounded-lg text-sm font-bold tabular-nums transition-colors ${
              k === "C"
                ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800"
            }`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
