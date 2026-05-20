"use client";

import ContractsTrendChart from "@/components/dashboard/ContractsTrendChart";
import DashboardQuickActions from "@/components/dashboard/DashboardQuickActions";
import RecentActivities, { type ActivityRow } from "@/components/dashboard/RecentActivities";
import {
  dashboardContainerVariants,
  fadeUpItemVariants,
} from "@/components/dashboard/dashboard-motion";
import { cn } from "@/lib/utils";
import { formatJalaliToday, toPersianDigits } from "@/lib/format-jalali";
import { useClientMounted } from "@/lib/use-client-mounted";
import { motion } from "framer-motion";
import { AdminNotificationBell } from "@/components/notifications/AdminNotificationBell";
import { DollarSign, FileText, MessageSquare, Users } from "lucide-react";

/** نمونهٔ نمایشی؛ تاریخ‌ها ثابت برای هماهنگی SSR */
const RECENT_ROWS: ActivityRow[] = [
  {
    id: "r1",
    customer: "شرکت آریا تدبیر",
    contractType: "پشتیبانی نرم‌افزار",
    amountTomans: 45_800_000,
    status: "paid",
    date: new Date("2026-05-11T10:30:00"),
  },
  {
    id: "r2",
    customer: "موسسه دانش ورزان",
    contractType: "قرارداد پیمانکاری",
    amountTomans: 128_500_000,
    status: "pending",
    date: new Date("2026-05-10T14:15:00"),
  },
  {
    id: "r3",
    customer: "فروشگاه زنجیره‌ای پارسیان",
    contractType: "لایسنس سالانه",
    amountTomans: 19_900_000,
    status: "paid",
    date: new Date("2026-05-09T09:00:00"),
  },
  {
    id: "r4",
    customer: "استودیو بازی‌سازی نوآور",
    contractType: "توسعهٔ اختصاصی",
    amountTomans: 72_000_000,
    status: "cancelled",
    date: new Date("2026-05-08T16:45:00"),
  },
  {
    id: "r5",
    customer: "کلینیک دامپزشکی سبز",
    contractType: "نگهداری زیرساخت",
    amountTomans: 8_750_000,
    status: "pending",
    date: new Date("2026-05-07T11:20:00"),
  },
];

/** نمونهٔ نمایشی؛ بعداً می‌توان از API خواند */
const STATS = [
  {
    title: "فروش کل",
    value: 284_000_000,
    changePct: 12,
    Icon: DollarSign,
    iconBg: "bg-emerald-100 text-emerald-600",
  },
  {
    title: "کاربران",
    value: 18_420,
    changePct: 8,
    Icon: Users,
    iconBg: "bg-sky-100 text-sky-600",
  },
  {
    title: "قراردادها",
    value: 943,
    changePct: -3,
    Icon: FileText,
    iconBg: "bg-violet-100 text-violet-600",
  },
  {
    title: "تیکت‌ها",
    value: 67,
    changePct: 5,
    Icon: MessageSquare,
    iconBg: "bg-rose-100 text-rose-600",
  },
] as const;

function formatStatNumber(n: number): string {
  return toPersianDigits(n.toLocaleString("en-US"));
}

export default function AdminDashboardPage() {
  const mounted = useClientMounted();
  const jalaliLine = mounted ? formatJalaliToday(new Date()) : "";
  return (
    <motion.div
      variants={dashboardContainerVariants}
      initial="hidden"
      animate="show"
      className={cn(
        "mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4",
        "gap-x-4 gap-y-8 md:gap-x-6 md:gap-y-10 lg:gap-y-12",
      )}
    >
      <motion.header
        variants={fadeUpItemVariants}
        className="relative z-20 col-span-2 flex flex-wrap items-start justify-between gap-4 overflow-visible md:col-span-4 md:gap-6"
      >
        <div className="min-w-0 space-y-2">
          <h1 className="text-xl font-semibold tracking-tight text-slate-800 md:text-2xl">
            سلام، مدیریت عزیز
          </h1>
          <p
            className="min-h-[1.625rem] text-sm leading-relaxed text-slate-600 md:text-base"
            suppressHydrationWarning
          >
            {jalaliLine || "…"}
          </p>
        </div>

        <div className="relative shrink-0 overflow-visible">
          <AdminNotificationBell />
        </div>
      </motion.header>

      {STATS.map((stat) => {
        const Icon = stat.Icon;
        const positive = stat.changePct >= 0;
        return (
          <motion.article
            key={stat.title}
            variants={fadeUpItemVariants}
            whileHover={{ y: -5 }}
            className={cn(
              "nm-card cursor-default rounded-3xl p-4 md:p-6",
              "flex flex-col gap-4 md:gap-5",
              "transition-[transform,box-shadow] duration-150 ease-out active:scale-95",
            )}
          >
            <div
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full md:size-14",
                "nm-inset",
                stat.iconBg,
              )}
            >
              <Icon className="size-5 md:size-6" aria-hidden />
            </div>
            <div className="space-y-2 md:space-y-3">
              <h2 className="text-xs font-medium text-slate-600 md:text-sm">
                {stat.title}
              </h2>
              <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900 md:text-3xl">
                {formatStatNumber(stat.value)}
              </p>
              <p
                className={cn(
                  "text-xs font-medium md:text-sm",
                  positive ? "text-emerald-600/90" : "text-rose-600/90",
                )}
              >
                {positive ? "+" : ""}
                {toPersianDigits(Math.abs(stat.changePct))}٪{" "}
                {positive ? "رشد" : "کاهش"} نسبت به ماه قبل
              </p>
            </div>
          </motion.article>
        );
      })}

      <motion.div
        variants={fadeUpItemVariants}
        className="col-span-2 min-w-0 md:col-span-4 xl:col-span-2 xl:w-full xl:max-w-none"
      >
        <ContractsTrendChart />
      </motion.div>

      <RecentActivities
        rows={RECENT_ROWS}
        className="col-span-2 min-w-0 md:col-span-4 xl:col-span-2"
      />

      <DashboardQuickActions className="col-span-2 md:col-span-4" />
    </motion.div>
  );
}
