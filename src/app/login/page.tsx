"use client";

import { tamimJson } from "@/lib/api-client";
import { clearTokens, setTokens } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";

function LoginInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextPath = sp.get("next") ?? "/admin";
  const forbidden = sp.get("forbidden") === "1";

  const [step, setStep] = useState<"mobile" | "code">("mobile");
  const [mobile, setMobile] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(
    forbidden ? "فقط کاربران مدیر به پنل دسترسی دارند." : null,
  );
  const [pending, setPending] = useState(false);

  async function onSendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const { ok, envelope } = await tamimJson<{
      sent: boolean;
      expiresInSeconds: number;
    }>("/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile }),
    });
    setPending(false);
    if (!ok || !envelope || envelope.status !== "success") {
      setError(envelope?.message ?? "خطا در ارسال کد");
      return;
    }
    setStep("code");
  }

  async function onVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const { ok, envelope } = await tamimJson<{
      accessToken: string;
      refreshToken: string;
      user: { mobile: string; role: string };
    }>("/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mobile, code }),
    });
    setPending(false);
    if (!ok || !envelope || envelope.status !== "success" || !envelope.data) {
      setError(envelope?.message ?? "کد نادرست یا منقضی");
      return;
    }
    const { accessToken, refreshToken, user } = envelope.data;
    setTokens(accessToken, refreshToken);
    if (user.role !== "ADMIN") {
      clearTokens();
      setError("حساب شما مدیر نیست؛ دسترسی به پنل وجود ندارد.");
      return;
    }
    router.replace(nextPath.startsWith("/") ? nextPath : `/${nextPath}`);
    router.refresh();
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-admin-bg px-4 py-10">
      <div className="nm-card w-full max-w-md space-y-6 rounded-4xl p-6 md:p-8">
        <div className="text-center">
          <h1 className="text-xl font-bold text-slate-800">ورود مدیر</h1>
          <p className="mt-2 text-sm text-slate-600">
            کد یک‌بارمصرف به شمارهٔ شما می‌آید (نسخهٔ توسعه: کد در کنسول بک‌اند
            لاگ می‌شود).
          </p>
        </div>

        {error ? (
          <p className="rounded-2xl bg-rose-50 px-3 py-2 text-center text-sm text-rose-700">
            {error}
          </p>
        ) : null}

        {step === "mobile" ? (
          <form onSubmit={onSendOtp} className="space-y-4">
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              شماره موبایل
              <input
                type="tel"
                dir="ltr"
                inputMode="numeric"
                autoComplete="tel"
                className={cn(
                  "w-full rounded-2xl border border-transparent bg-admin-bg px-4 py-3",
                  "nm-inset text-center text-lg tracking-wide text-slate-800 outline-none",
                )}
                placeholder="09123456789"
                value={mobile}
                onChange={(ev) => setMobile(ev.target.value)}
                required
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className={cn(
                "nm-card w-full rounded-2xl py-3 text-sm font-semibold text-slate-800",
                "active:scale-95 nm-btn-press disabled:opacity-50",
              )}
            >
              {pending ? "در حال ارسال…" : "ارسال کد"}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerify} className="space-y-4">
            <p className="text-center text-xs text-slate-500">{mobile}</p>
            <label className="block space-y-2 text-sm font-medium text-slate-700">
              کد ۵ رقمی
              <input
                type="text"
                dir="ltr"
                inputMode="numeric"
                maxLength={5}
                className={cn(
                  "w-full rounded-2xl border border-transparent bg-admin-bg px-4 py-3",
                  "nm-inset text-center text-2xl tracking-[0.4em] text-slate-800 outline-none",
                )}
                placeholder="●●●●●"
                value={code}
                onChange={(ev) =>
                  setCode(ev.target.value.replace(/\D/g, "").slice(0, 5))
                }
                required
              />
            </label>
            <button
              type="submit"
              disabled={pending || code.length !== 5}
              className={cn(
                "nm-card w-full rounded-2xl py-3 text-sm font-semibold text-slate-800",
                "active:scale-95 nm-btn-press disabled:opacity-50",
              )}
            >
              {pending ? "در حال تأیید…" : "ورود"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("mobile");
                setCode("");
                setError(null);
              }}
              className="w-full text-center text-xs text-slate-600 underline underline-offset-2"
            >
              تغییر شماره
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-admin-bg text-sm text-slate-500">
          در حال بارگذاری…
        </div>
      }
    >
      <LoginInner />
    </Suspense>
  );
}
