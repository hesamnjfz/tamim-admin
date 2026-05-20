"use client";

import { cn } from "@/lib/utils";
import { formatJalaliToday, toPersianDigits } from "@/lib/format-jalali";
import {
  activityRowsContainerVariants,
  fadeUpItemVariants,
} from "./dashboard-motion";
import { motion } from "framer-motion";

export type ActivityStatus = "paid" | "pending" | "cancelled";

export type ActivityRow = {
  id: string;
  customer: string;
  contractType: string;
  amountTomans: number;
  status: ActivityStatus;
  date: Date;
};

const STATUS_META: Record<
  ActivityStatus,
  { label: string; className: string }
> = {
  paid: {
    label: "پرداخت شده",
    className:
      "bg-emerald-100/95 text-emerald-900 ring-1 ring-emerald-200/70 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.65)]",
  },
  pending: {
    label: "در انتظار تایید",
    className:
      "bg-amber-100/95 text-amber-950 ring-1 ring-amber-200/70 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.65)]",
  },
  cancelled: {
    label: "لغو شده",
    className:
      "bg-rose-100/95 text-rose-900 ring-1 ring-rose-200/70 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.65)]",
  },
};

function StatusBadge({ status }: { status: ActivityStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium md:text-xs",
        meta.className,
      )}
    >
      {meta.label}
    </span>
  );
}

function formatMoneyTomans(n: number): string {
  return `${toPersianDigits(n.toLocaleString("en-US"))} تومان`;
}

const mobileCardInteractive = cn(
  "nm-card cursor-pointer rounded-2xl p-4 text-start",
  "transition-[transform,box-shadow] duration-150 ease-out active:scale-95",
  "nm-btn-press",
);

const desktopRowInteractive = cn(
  "text-slate-800 transition-colors hover:bg-white/25",
  "transition-transform duration-150 ease-out active:scale-95",
);

export default function RecentActivities({
  rows,
  className,
}: {
  rows: ActivityRow[];
  className?: string;
}) {
  return (
    <motion.section
      variants={fadeUpItemVariants}
      aria-labelledby="recent-activities-heading"
      className={cn(
        "nm-card w-full rounded-3xl p-4 md:p-6",
        className,
      )}
    >
      <h2
        id="recent-activities-heading"
        className="text-base font-semibold text-slate-800 md:text-lg"
      >
        آخرین قراردادها و تراکنش‌ها
      </h2>

      <motion.div
        variants={activityRowsContainerVariants}
        initial="hidden"
        animate="show"
        className="mt-5 flex flex-col gap-3 md:hidden"
      >
        {rows.map((row) => (
          <motion.article
            key={row.id}
            variants={fadeUpItemVariants}
            className={mobileCardInteractive}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/40 pb-3">
              <span className="text-sm font-semibold text-slate-800">
                {row.customer}
              </span>
              <StatusBadge status={row.status} />
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <dt>نوع قرارداد</dt>
                <dd className="font-medium text-slate-800">{row.contractType}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>مبلغ</dt>
                <dd className="tabular-nums font-semibold text-slate-900">
                  {formatMoneyTomans(row.amountTomans)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>تاریخ</dt>
                <dd className="tabular-nums text-slate-700">
                  {formatJalaliToday(row.date)}
                </dd>
              </div>
            </dl>
          </motion.article>
        ))}
      </motion.div>

      <div className="mt-5 hidden overflow-x-hidden md:block">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="text-start text-xs font-semibold tracking-wide text-slate-500">
              <th className="pb-3 ps-1 pe-2 font-medium">مشتری</th>
              <th className="pb-3 px-2 font-medium">نوع قرارداد</th>
              <th className="pb-3 px-2 font-medium">مبلغ</th>
              <th className="pb-3 px-2 font-medium">وضعیت</th>
              <th className="pb-3 ps-2 pe-1 font-medium">تاریخ</th>
            </tr>
          </thead>
          <motion.tbody
            variants={activityRowsContainerVariants}
            initial="hidden"
            animate="show"
            className="divide-y divide-slate-200/35"
          >
            {rows.map((row) => (
              <motion.tr
                key={row.id}
                variants={fadeUpItemVariants}
                className={desktopRowInteractive}
              >
                <td className="py-3 ps-1 pe-2 font-medium">{row.customer}</td>
                <td className="px-2 py-3 text-slate-700">{row.contractType}</td>
                <td className="px-2 py-3 tabular-nums font-semibold text-slate-900">
                  {formatMoneyTomans(row.amountTomans)}
                </td>
                <td className="px-2 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="py-3 ps-2 pe-1 text-xs tabular-nums text-slate-600">
                  {formatJalaliToday(row.date)}
                </td>
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
      </div>
    </motion.section>
  );
}
