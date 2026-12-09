import { useSyncExternalStore } from "react";

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt(): Promise<void>;
}

interface PwaInstallState {
  canInstall: boolean;
  isIos: boolean;
  isStandalone: boolean;
  hasNativePrompt: boolean;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let installed = false;
let initialized = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true || installed
  );
}

function detectIosSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIosDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  if (!isIosDevice) return false;
  // Chrome/Firefox/Edge on iOS cannot install PWAs cleanly either, or still require Safari Share sheet;
  // showing the Safari Share guide on iOS is helpful across iOS browsers too.
  return true;
}

let cachedSnapshot: PwaInstallState = {
  canInstall: false,
  isIos: false,
  isStandalone: false,
  hasNativePrompt: false,
};

function computeSnapshot(): PwaInstallState {
  const isStandalone = detectStandalone();
  const isIos = detectIosSafari();
  const hasNativePrompt = deferredPrompt !== null;
  const canInstall = !isStandalone && (hasNativePrompt || isIos);

  if (
    cachedSnapshot.canInstall === canInstall &&
    cachedSnapshot.isIos === isIos &&
    cachedSnapshot.isStandalone === isStandalone &&
    cachedSnapshot.hasNativePrompt === hasNativePrompt
  ) {
    return cachedSnapshot;
  }

  cachedSnapshot = { canInstall, isIos, isStandalone, hasNativePrompt };
  return cachedSnapshot;
}

const SERVER_SNAPSHOT: PwaInstallState = {
  canInstall: false,
  isIos: false,
  isStandalone: false,
  hasNativePrompt: false,
};

export function initPwaInstallListener() {
  if (typeof window === "undefined" || initialized) return;
  initialized = true;

  const media = window.matchMedia("(display-mode: standalone)");
  const onDisplayChange = () => notify();
  media.addEventListener?.("change", onDisplayChange);

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    notify();
  });
}

function subscribe(listener: () => void) {
  initPwaInstallListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function triggerNativeInstallPrompt(): Promise<
  "accepted" | "dismissed" | "unavailable"
> {
  if (!deferredPrompt) return "unavailable";
  const promptEvent = deferredPrompt;
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  deferredPrompt = null;
  if (outcome === "accepted") installed = true;
  notify();
  return outcome;
}

export function usePwaInstall() {
  return useSyncExternalStore(subscribe, computeSnapshot, () => SERVER_SNAPSHOT);
}
