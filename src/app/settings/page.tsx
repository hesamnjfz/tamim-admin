"use client";

import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Laptop, PenLine, Smartphone, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

type ActiveSessionRow = {
  id: string;
  device: string;
  ip: string;
  location: string;
  isCurrent: boolean;
};

const INITIAL_ACTIVE_SESSIONS: ActiveSessionRow[] = [
  {
    id: "1",
    device: "لپ‌تاپ - Windows / Chrome",
    ip: "192.168.1.45",
    location: "تهران، ایران",
    isCurrent: true,
  },
  {
    id: "2",
    device: "موبایل - iPhone 14 / Safari",
    ip: "5.218.42.12",
    location: "اصفهان، ایران",
    isCurrent: false,
  },
];

type AdminTeamRoleTone = "purple" | "blue" | "amber";

type AdminTeamMemberRow = {
  id: string;
  name: string;
  roleLabel: string;
  roleTone: AdminTeamRoleTone;
  statusLabel: string;
  statusActive: boolean;
};

const MOCK_ADMIN_TEAM_MEMBERS: AdminTeamMemberRow[] = [
  {
    id: "t1",
    name: "سارا احمدی",
    roleLabel: "ادمین کل",
    roleTone: "purple",
    statusLabel: "فعال",
    statusActive: true,
  },
  {
    id: "t2",
    name: "محمد کریمی",
    roleLabel: "پشتیبان تیکت‌ها",
    roleTone: "blue",
    statusLabel: "فعال",
    statusActive: true,
  },
  {
    id: "t3",
    name: "نرگس رضایی",
    roleLabel: "حسابدار",
    roleTone: "amber",
    statusLabel: "غیرفعال",
    statusActive: false,
  },
];

const TEAM_ROLE_OPTIONS: { label: string; tone: AdminTeamRoleTone }[] = [
  { label: "ادمین کل", tone: "purple" },
  { label: "پشتیبان تیکت‌ها", tone: "blue" },
  { label: "حسابدار", tone: "amber" },
];

const ROLE_BADGE_CLASS: Record<AdminTeamRoleTone, string> = {
  purple: "border-purple-200 bg-purple-50 text-purple-800",
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  amber: "border-amber-200 bg-amber-50 text-amber-800",
};

const modalSelectClass = cn(
  "w-full cursor-pointer appearance-none rounded-xl border border-slate-200/90 bg-white/80 px-4 py-3 pe-10 text-sm text-slate-800 shadow-sm",
  "outline-none transition-[box-shadow,border-color]",
  "focus:border-purple-400/50 focus:ring-2 focus:ring-purple-400/30",
);

const modalLabelClass = "mb-2 block text-sm font-medium text-slate-700";

const sectionCardClass = cn(
  "rounded-2xl border border-white/20 bg-white/70 p-6 shadow-sm backdrop-blur-md md:p-7",
);

const sectionHeaderClass =
  "mb-7 space-y-2 border-b border-slate-200/60 pb-7";

const roleBadgeClass = cn(
  "inline-flex max-w-full shrink-0 whitespace-normal rounded-full border px-3 py-1",
  "text-xs font-semibold leading-snug",
);

function roleToneFromLabel(label: string): AdminTeamRoleTone {
  return (
    TEAM_ROLE_OPTIONS.find((r) => r.label === label)?.tone ?? "purple"
  );
}

function SessionDeviceIcon({ device }: { device: string }) {
  const isMobile =
    /موبایل|mobile|iphone|android|ipad/i.test(device) ||
    device.includes("iPhone");
  const Icon = isMobile ? Smartphone : Laptop;
  return (
    <span
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-white/55 shadow-sm backdrop-blur-sm",
        "text-purple-700",
      )}
      aria-hidden
    >
      <Icon className="size-[1.35rem]" strokeWidth={2} />
    </span>
  );
}

function PremiumToggleSwitch({
  id,
  checked,
  onCheckedChange,
  labelledBy,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  labelledBy: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-8 w-[3.35rem] shrink-0 rounded-full p-1 transition-colors duration-300 ease-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-white/80",
        checked
          ? "bg-purple-600 shadow-inner shadow-purple-900/10"
          : "bg-slate-200",
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute top-1 size-6 rounded-full bg-white shadow-md ring-1 ring-black/[0.06] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          checked ? "end-1" : "start-1",
        )}
        aria-hidden
      />
    </button>
  );
}

function ModalPortal({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;
  return createPortal(children, document.body);
}

export default function SettingsPage() {
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [emailReports, setEmailReports] = useState(false);
  const [systemPush, setSystemPush] = useState(true);

  const [activeSessions, setActiveSessions] = useState<ActiveSessionRow[]>(
    () => [...INITIAL_ACTIVE_SESSIONS],
  );

  const [users, setUsers] = useState<AdminTeamMemberRow[]>(() => [
    ...MOCK_ADMIN_TEAM_MEMBERS,
  ]);

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] =
    useState<AdminTeamMemberRow | null>(null);

  const [draftRoleLabel, setDraftRoleLabel] = useState("");
  const [draftStatusActive, setDraftStatusActive] = useState(true);

  const [successToast, setSuccessToast] = useState<string | null>(null);

  const handleDisconnectSession = useCallback((sessionId: string) => {
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
  }, []);

  const closeEditModal = useCallback(() => {
    setIsEditModalOpen(false);
    setSelectedUserForEdit(null);
  }, []);

  const openEditModal = useCallback((member: AdminTeamMemberRow) => {
    setSelectedUserForEdit(member);
    setDraftRoleLabel(member.roleLabel);
    setDraftStatusActive(member.statusActive);
    setIsEditModalOpen(true);
  }, []);

  const handleSaveAccessChanges = useCallback(() => {
    if (!selectedUserForEdit) return;

    const roleTone = roleToneFromLabel(draftRoleLabel);
    const statusLabel = draftStatusActive ? "فعال" : "غیرفعال";

    setUsers((prev) =>
      prev.map((user) =>
        user.id === selectedUserForEdit.id
          ? {
              ...user,
              roleLabel: draftRoleLabel,
              roleTone,
              statusActive: draftStatusActive,
              statusLabel,
            }
          : user,
      ),
    );

    closeEditModal();
    setSuccessToast("دسترسی کاربر با موفقیت به‌روزرسانی شد.");
  }, [
    closeEditModal,
    draftRoleLabel,
    draftStatusActive,
    selectedUserForEdit,
  ]);

  useEffect(() => {
    if (!successToast) return;
    const timer = window.setTimeout(() => setSuccessToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [successToast]);

  useEffect(() => {
    if (!isEditModalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeEditModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeEditModal, isEditModalOpen]);

  return (
    <motion.div
      dir="rtl"
      className="mx-auto max-w-5xl space-y-6 pb-12 md:space-y-8"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      <header
        className={cn(
          "rounded-2xl border border-white/20 bg-white/70 p-6 shadow-sm backdrop-blur-md md:p-7",
        )}
      >
        <motion.div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-purple-950 md:text-2xl">
            تنظیمات سیستم
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 md:text-[15px]">
            اطلاع‌رسانی، نشست‌های فعال و مدیریت دسترسی اعضای پنل.
          </p>
        </motion.div>
      </header>

      <section
        aria-label="امنیت و دسترسی"
          className={cn(
            "rounded-3xl border border-slate-200/90 bg-white/75 p-6 shadow-sm backdrop-blur-md md:p-8",
            "ring-1 ring-white/40",
          )}
        >
          <div className="space-y-6 md:space-y-7">
            <div className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <h2 className="text-lg font-semibold text-purple-950 md:text-xl">
                  تنظیمات اطلاع‌رسانی
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                  نحوه دریافت هشدارهای سیستم، تیکت‌های جدید و گزارش‌های مالی را
                  پیکربندی کنید.
                </p>
              </div>

              <ul className="divide-y divide-slate-200/70">
                <li className="flex items-center justify-between gap-5 py-5 first:pt-0">
                  <p
                    id="settings-notify-sms-label"
                    className="min-w-0 flex-1 text-right text-sm font-medium leading-snug text-slate-800"
                  >
                    ارسال پیامک اضطراری
                  </p>
                  <PremiumToggleSwitch
                    id="settings-notify-sms"
                    labelledBy="settings-notify-sms-label"
                    checked={smsAlerts}
                    onCheckedChange={setSmsAlerts}
                  />
                </li>
                <li className="flex items-center justify-between gap-5 py-5">
                  <p
                    id="settings-notify-email-label"
                    className="min-w-0 flex-1 text-right text-sm font-medium leading-snug text-slate-800"
                  >
                    دریافت گزارش‌های هفتگی ایمیل
                  </p>
                  <PremiumToggleSwitch
                    id="settings-notify-email"
                    labelledBy="settings-notify-email-label"
                    checked={emailReports}
                    onCheckedChange={setEmailReports}
                  />
                </li>
                <li className="flex items-center justify-between gap-5 py-5 last:pb-0">
                  <p
                    id="settings-notify-push-label"
                    className="min-w-0 flex-1 text-right text-sm font-medium leading-snug text-slate-800"
                  >
                    اعلان‌های درون‌برنامه‌ای (Push Notifications)
                  </p>
                  <PremiumToggleSwitch
                    id="settings-notify-push"
                    labelledBy="settings-notify-push-label"
                    checked={systemPush}
                    onCheckedChange={setSystemPush}
                  />
                </li>
              </ul>
            </div>

            <div className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <h2 className="text-lg font-semibold text-purple-950 md:text-xl">
                  نشست‌های فعال
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                  دستگاه‌هایی که در حال حاضر به حساب کاربری شما متصل هستند را
                  مدیریت کنید.
                </p>
              </div>

              {activeSessions.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  نشست فعالی ثبت نشده است.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200/70">
                  {activeSessions.map((session) => (
                    <li
                      key={session.id}
                      className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <SessionDeviceIcon device={session.device} />
                        <div className="min-w-0 flex-1 space-y-1.5 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <span className="text-sm font-semibold leading-snug text-slate-900">
                              {session.device}
                            </span>
                            {session.isCurrent ? (
                              <span
                                className={cn(
                                  "inline-flex shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800",
                                )}
                              >
                                این دستگاه
                              </span>
                            ) : null}
                          </div>
                          <p
                            className="font-mono text-xs tabular-nums text-slate-500"
                            dir="ltr"
                          >
                            {session.ip}
                          </p>
                          <p className="text-xs text-slate-600">
                            {session.location}
                          </p>
                        </div>
                      </div>

                      {!session.isCurrent ? (
                        <div className="flex shrink-0 justify-end sm:justify-start">
                          <button
                            type="button"
                            onClick={() =>
                              handleDisconnectSession(session.id)
                            }
                            className={cn(
                              "rounded-xl border border-slate-200/90 bg-white/55 px-4 py-2 text-xs font-semibold text-slate-700 backdrop-blur-sm",
                              "transition-[border-color,background-color,color] duration-150",
                              "hover:border-rose-200/85 hover:bg-rose-50/90 hover:text-rose-900",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/45 focus-visible:ring-offset-2",
                            )}
                          >
                            خروج از حساب
                          </button>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className={sectionCardClass}>
              <div className={sectionHeaderClass}>
                <h2 className="text-lg font-semibold text-purple-950 md:text-xl">
                  مدیریت اعضا و سطوح دسترسی
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                  لیست کاربران دارای دسترسی مدیریتی به پنل و نقش‌های اختصاص
                  یافته به آن‌ها.
                </p>
              </div>

              <div className="overflow-x-auto rounded-xl border border-white/40 bg-white/45 shadow-inner shadow-slate-200/20 backdrop-blur-sm">
                <table className="w-full min-w-[560px] border-collapse text-right text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/75 bg-white/55">
                      <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-5">
                        نام
                      </th>
                      <th className="min-w-[9.5rem] px-4 py-3.5 font-semibold text-slate-700 md:px-5">
                        نقش
                      </th>
                      <th className="px-4 py-3.5 font-semibold text-slate-700 md:px-5">
                        وضعیت
                      </th>
                      <th className="w-32 px-3 py-3.5 md:px-4">
                        <span className="sr-only">عملیات</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((member) => (
                      <tr
                        key={member.id}
                        className={cn(
                          "border-b border-slate-200/65 bg-white/40 transition-colors last:border-b-0 hover:bg-white/70",
                        )}
                      >
                        <td className="px-4 py-4 font-medium text-slate-900 md:px-5">
                          {member.name}
                        </td>
                        <td className="px-4 py-4 md:px-5">
                          <span
                            className={cn(
                              roleBadgeClass,
                              ROLE_BADGE_CLASS[member.roleTone],
                            )}
                          >
                            {member.roleLabel}
                          </span>
                        </td>
                        <td className="px-4 py-4 md:px-5">
                          <span
                            className={cn(
                              roleBadgeClass,
                              member.statusActive
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-slate-100 text-slate-600",
                            )}
                          >
                            {member.statusLabel}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center md:px-4">
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            className={cn(
                              "inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-purple-700",
                              "transition-colors hover:bg-purple-50 hover:text-purple-800",
                              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/40 focus-visible:ring-offset-1",
                            )}
                          >
                            <PenLine
                              className="size-3.5 shrink-0 opacity-90"
                              strokeWidth={2}
                              aria-hidden
                            />
                            <span className="whitespace-nowrap">
                              ویرایش دسترسی
                            </span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
      </section>

      <ModalPortal>
        <AnimatePresence>
          {isEditModalOpen && selectedUserForEdit ? (
            <div className="fixed inset-0 z-[9999]">
              <motion.button
                type="button"
                aria-label="بستن پنجره"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                onClick={closeEditModal}
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="edit-access-modal-title"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className={cn(
                    "pointer-events-auto max-w-md w-full rounded-2xl border border-white/40 bg-white/90 p-6 shadow-2xl",
                  )}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="mb-7 flex items-start justify-between gap-3">
                    <h2
                      id="edit-access-modal-title"
                      className="text-lg font-semibold text-purple-950"
                    >
                      ویرایش دسترسی - {selectedUserForEdit.name}
                    </h2>
                    <button
                      type="button"
                      onClick={closeEditModal}
                      className={cn(
                        "shrink-0 rounded-xl p-2 text-slate-500 transition-colors",
                        "hover:bg-slate-100/80 hover:text-slate-800",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/40",
                      )}
                      aria-label="بستن"
                    >
                      <X className="size-5" aria-hidden />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <label
                        htmlFor="edit-access-role"
                        className={modalLabelClass}
                      >
                        نقش کاربر
                      </label>
                      <div className="relative mt-0.5">
                        <select
                          id="edit-access-role"
                          value={draftRoleLabel}
                          onChange={(e) => setDraftRoleLabel(e.target.value)}
                          className={modalSelectClass}
                        >
                          {TEAM_ROLE_OPTIONS.map((role) => (
                            <option key={role.label} value={role.label}>
                              {role.label}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                          aria-hidden
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 bg-white/60 px-4 py-4">
                      <div className="min-w-0 text-right">
                        <p
                          id="edit-access-status-label"
                          className="text-sm font-medium text-slate-800"
                        >
                          وضعیت حساب
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {draftStatusActive ? "فعال" : "غیرفعال"}
                        </p>
                      </div>
                      <PremiumToggleSwitch
                        id="edit-access-status"
                        labelledBy="edit-access-status-label"
                        checked={draftStatusActive}
                        onCheckedChange={setDraftStatusActive}
                      />
                    </div>
                  </div>

                  <div className="mt-8 flex justify-end border-t border-slate-200/60 pt-7">
                    <button
                      type="button"
                      onClick={handleSaveAccessChanges}
                      className={cn(
                        "inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-white",
                        "bg-purple-600 shadow-[0_8px_20px_rgba(124,58,237,0.35)]",
                        "transition-[transform,background-color,box-shadow] duration-150",
                        "hover:bg-purple-500 active:scale-[0.98]",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/50 focus-visible:ring-offset-2",
                      )}
                    >
                      ثبت تغییرات
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>
          ) : null}
        </AnimatePresence>
      </ModalPortal>

      <ModalPortal>
        <AnimatePresence>
          {successToast ? (
            <motion.p
              key="settings-success-toast"
              role="status"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "fixed bottom-24 left-1/2 z-[10000] w-[min(100%,22rem)] -translate-x-1/2 md:bottom-6",
                "rounded-2xl border border-emerald-200/80 bg-emerald-50/95 px-4 py-3 text-center text-sm font-medium text-emerald-800 shadow-lg backdrop-blur-md",
              )}
            >
              {successToast}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </ModalPortal>
    </motion.div>
  );
}
