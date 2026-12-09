import { useEffect } from "react";
import { initPwaInstallListener } from "@/hooks/use-pwa-install";

export function PwaRegister() {
  useEffect(() => {
    initPwaInstallListener();
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  }, []);

  return null;
}
