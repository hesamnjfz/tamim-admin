import type { Variants } from "framer-motion";

/** ظرف اصلی داشبورد: ترتیب ظاهر شدن فرزندان */
export const dashboardContainerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.072,
      delayChildren: 0.04,
    },
  },
};

export const fadeUpItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1],
    },
  },
};

/** برای ردیف‌های جدول داخل کارت فعالیت‌ها */
export const activityRowsContainerVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.08,
    },
  },
};
