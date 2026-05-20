import { useSyncExternalStore } from "react";

function noopSubscribe() {
  return () => {};
}

/** برای مقایسهٔ ایمن SSR با کلاینت بدون useEffect */
export function useClientMounted(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
