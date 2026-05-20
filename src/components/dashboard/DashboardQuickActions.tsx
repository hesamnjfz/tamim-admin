"use client";

import { cn } from "@/lib/utils";
import {
  activityRowsContainerVariants,
  fadeUpItemVariants,
} from "./dashboard-motion";
import { motion } from "framer-motion";
import { FilePenLine, Send, UserPlus } from "lucide-react";
import Link from "next/link";

const ACTIONS = [
  {
    label: "ثبت قرارداد جدید",
    icon: FilePenLine,
    ariaLabel: "ثبت قرارداد جدید",
    href: "/admin/contracts?action=new",
  },
  {
    label: "افزودن کاربر",
    icon: UserPlus,
    ariaLabel: "افزودن کاربر جدید",
    href: "/users?action=new",
  },
  {
    label: "ارسال پیام گروهی",
    icon: Send,
    ariaLabel: "ارسال پیام گروهی",
    href: "/messages",
  },
] as const;

const actionClass = cn(
  "nm-card flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-3 py-2.5",
  "text-xs font-medium text-slate-700 md:text-sm",
  "transition-[transform,box-shadow] duration-150 ease-out active:scale-95",
  "nm-btn-press",
);

export default function DashboardQuickActions({ className }: { className?: string }) {
  return (
    <motion.div variants={fadeUpItemVariants} className={cn("w-full", className)}>
      <motion.div
        variants={activityRowsContainerVariants}
        initial="hidden"
        animate="show"
        className="flex flex-wrap items-stretch gap-3 md:gap-4"
        role="group"
        aria-label="دسترسی سریع"
      >
        {ACTIONS.map((a) => {
          const Icon = a.icon;
          const content = (
            <>
              <Icon className="size-4 shrink-0 opacity-90" aria-hidden />
              <span className="truncate">{a.label}</span>
            </>
          );

          return (
            <motion.div
              key={a.label}
              variants={fadeUpItemVariants}
              className="flex min-w-0 flex-1"
            >
              <Link
                href={a.href}
                aria-label={a.ariaLabel}
                className={actionClass}
              >
                {content}
              </Link>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
