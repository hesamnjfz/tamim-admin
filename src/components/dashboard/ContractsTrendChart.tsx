"use client";

import { cn } from "@/lib/utils";
import {
  formatJalaliCompact,
  formatJalaliToday,
  toPersianDigits,
} from "@/lib/format-jalali";
import { useClientMounted } from "@/lib/use-client-mounted";
import { Activity, ChevronDown } from "lucide-react";
import { useId, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type RangeKey = "7d" | "30d";

type ChartRow = {
  tickLabel: string;
  dateObj: Date;
  contracts: number;
  transactions: number;
};

type TooltipPayloadShape = {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: ChartRow }>;
};

function rnd(seed: number, i: number): number {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function buildChartData(days: number): ChartRow[] {
  const rows: ChartRow[] = [];
  const anchor = new Date();
  anchor.setHours(12, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(anchor);
    d.setDate(d.getDate() - i);
    const progress = days - 1 - i;
    const baseC =
      28 +
      progress * (days <= 7 ? 4 : 1.1) +
      rnd(days, i) * (days <= 7 ? 14 : 10);
    const baseT =
      52 +
      progress * (days <= 7 ? 6 : 2) +
      rnd(days + 17, i) * (days <= 7 ? 22 : 15);

    rows.push({
      tickLabel: formatJalaliCompact(d),
      dateObj: d,
      contracts: Math.max(8, Math.round(baseC)),
      transactions: Math.max(15, Math.round(baseT)),
    });
  }

  return rows;
}

function NeumorphicTooltip({ active, payload }: TooltipPayloadShape) {
  if (!active || !payload?.length) {
    return null;
  }

  const row = payload[0]?.payload as ChartRow | undefined;
  if (!row) {
    return null;
  }

  return (
    <div
      className={cn(
        "nm-card rounded-2xl px-3.5 py-2.5 text-start",
        "border border-white/50 shadow-[8px_8px_18px_#d1d9e6,-6px_-6px_18px_#ffffff]",
      )}
    >
      <p className="text-[11px] leading-snug text-slate-500 md:text-xs">
        {formatJalaliToday(row.dateObj)}
      </p>
      <p className="mt-2 text-xs font-semibold text-slate-800 md:text-sm">
        قراردادها:{" "}
        <span className="tabular-nums text-admin-accent">
          {toPersianDigits(row.contracts)}
        </span>
      </p>
      <p className="mt-1 text-xs font-semibold text-slate-800 md:text-sm">
        تراکنش‌ها:{" "}
        <span className="tabular-nums text-admin-accent">
          {toPersianDigits(row.transactions)}
        </span>
      </p>
    </div>
  );
}

const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: "7d", label: "۷ روز اخیر" },
  { value: "30d", label: "۳۰ روز اخیر" },
];

export default function ContractsTrendChart() {
  const [range, setRange] = useState<RangeKey>("7d");
  const mounted = useClientMounted();
  const baseGradientId = useId().replace(/:/g, "");

  const days = range === "7d" ? 7 : 30;

  const chartData = useMemo(() => {
    if (!mounted) {
      return [] as ChartRow[];
    }
    return buildChartData(days);
  }, [mounted, days]);

  const gradientContracts = `${baseGradientId}-c`;
  const gradientTransactions = `${baseGradientId}-t`;

  const fillContracts = `url(#${gradientContracts})`;
  const fillTransactions = `url(#${gradientTransactions})`;

  return (
    <section aria-label="آنالیز پیشرفته" className="w-full">
      <div
        className={cn(
          "nm-card flex w-full flex-col gap-5 rounded-3xl p-4 md:gap-6 md:p-6",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-3 md:gap-4">
          <div className="relative shrink-0">
            <select
              value={range}
              title="بازهٔ زمانی"
              aria-label="فیلتر بازهٔ زمانی نمودار"
              onChange={(e) => setRange(e.target.value as RangeKey)}
              className={cn(
                "nm-card min-w-[10.5rem] cursor-pointer appearance-none rounded-2xl py-2 ps-3 pe-9",
                "text-xs font-medium text-slate-700 outline-none md:text-sm",
                "transition-[transform,box-shadow] duration-150 ease-out active:scale-95",
                "nm-btn-press",
              )}
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 end-2.5 size-4 -translate-y-1/2 text-slate-500"
              aria-hidden
            />
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-2 md:justify-end">
            <Activity
              className="size-5 shrink-0 text-admin-accent md:size-6"
              strokeWidth={2}
              aria-hidden
            />
            <h2 className="text-sm font-semibold leading-snug text-slate-800 md:text-base md:font-bold">
              روند ثبت قراردادها و تراکنش‌ها
            </h2>
          </div>
        </div>

        <div className="relative w-full overflow-x-hidden">
          <div className="aspect-[16/11] w-full min-h-[210px] max-h-[340px] sm:aspect-[16/10] md:max-h-[360px] md:min-h-[240px]">
            {!mounted || chartData.length === 0 ? (
              <div
                className="flex size-full items-center justify-center rounded-2xl bg-admin-bg/40"
                aria-hidden
              >
                <span className="text-xs text-slate-400">
                  در حال آماده‌سازی نمودار…
                </span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  key={range}
                  data={chartData}
                  margin={{ top: 10, left: 4, right: 6, bottom: 6 }}
                  accessibilityLayer={false}
                >
                  <defs>
                    <linearGradient
                      id={gradientTransactions}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#93c5fd"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="55%"
                        stopColor="#c4b5fd"
                        stopOpacity={0.12}
                      />
                      <stop
                        offset="100%"
                        stopColor="#eef2f7"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id={gradientContracts}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#6366f1"
                        stopOpacity={0.42}
                      />
                      <stop
                        offset="45%"
                        stopColor="#818cf8"
                        stopOpacity={0.18}
                      />
                      <stop
                        offset="100%"
                        stopColor="#eef2f7"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 8"
                    stroke="#94a3b8"
                    strokeOpacity={0.22}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="tickLabel"
                    axisLine={false}
                    tickLine={false}
                    interval={range === "30d" ? 5 : 0}
                    tick={{
                      fill: "#64748b",
                      fontSize: 10,
                    }}
                    tickMargin={10}
                    height={34}
                  />
                  <YAxis hide domain={[0, "dataMax + 24"]} />
                  <Tooltip
                    content={<NeumorphicTooltip />}
                    cursor={{
                      stroke: "rgba(99,102,241,0.35)",
                      strokeWidth: 1,
                      strokeDasharray: "4 4",
                    }}
                    wrapperStyle={{ outline: "none" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="transactions"
                    name="تراکنش‌ها"
                    stroke="#60a5fa"
                    strokeWidth={2.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill={fillTransactions}
                    activeDot={{
                      r: 5,
                      strokeWidth: 2,
                      stroke: "#eef2f7",
                      fill: "#60a5fa",
                    }}
                    dot={false}
                    animationDuration={2600}
                    animationBegin={60}
                    animationEasing="ease-out"
                    isAnimationActive
                  />
                  <Area
                    type="monotone"
                    dataKey="contracts"
                    name="قراردادها"
                    stroke="#6366f1"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill={fillContracts}
                    activeDot={{
                      r: 6,
                      strokeWidth: 2,
                      stroke: "#eef2f7",
                      fill: "#6366f1",
                    }}
                    dot={false}
                    animationDuration={2400}
                    animationBegin={140}
                    animationEasing="ease-out"
                    isAnimationActive
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
