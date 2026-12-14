"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const PwaContext = createContext(null);

export default function PwaProvider({ children }) {
  const [online, setOnline] = useState(null);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [serviceWorkerError, setServiceWorkerError] = useState("");

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      navigator.standalone === true;
    const appleDevice =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

    setOnline(navigator.onLine);
    setInstalled(standalone);
    setIos(appleDevice);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);

    const captureInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    if (process.env.NODE_ENV === "production") {
      if ("serviceWorker" in navigator && window.isSecureContext) {
        const basePath = process.env.NEXT_PUBLIC_APP_BASE_PATH || "";
        const workerUrl = new URL(`${basePath}/sw.js`, window.location.origin);
        workerUrl.searchParams.set(
          "trailingSlash",
          process.env.NEXT_PUBLIC_APP_TRAILING_SLASH || "false",
        );
        navigator.serviceWorker
          .register(workerUrl.href, {
            scope: `${basePath}/`,
            updateViaCache: "none",
          })
          .catch((error) => {
            console.error("Service worker registration failed.", error);
            setServiceWorkerError(
              "Offline app-shell setup failed. Reopen Business Record while online to try again.",
            );
          });
      } else {
        setServiceWorkerError(
          "Offline app-shell support requires HTTPS or localhost and a browser with service worker support.",
        );
      }
    }

    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    const nativeMode =
      process.env.NEXT_PUBLIC_CAPACITOR_BUILD === "true" ||
      new URLSearchParams(window.location.search).get("native") === "1";
    if (!nativeMode) return undefined;
    let active = true;
    let listener;
    import("@capacitor/app")
      .then(async ({ App }) => {
        const handle = await App.addListener("backButton", ({ canGoBack }) => {
          if (canGoBack) {
            window.history.back();
          } else {
            App.exitApp();
          }
        });
        if (active) {
          listener = handle;
        } else {
          await handle.remove();
        }
      })
      .catch((error) => {
        console.error("Could not register Android back-button handling.", error);
      });
    return () => {
      active = false;
      listener?.remove();
    };
  }, []);

  const value = useMemo(
    () => ({
      online,
      installPrompt,
      installed,
      ios,
      serviceWorkerError,
      setInstallPrompt,
    }),
    [online, installPrompt, installed, ios, serviceWorkerError],
  );

  return (
    <PwaContext.Provider value={value}>
      {online === false ? (
        <div className="offline-banner" role="status" aria-live="polite">
          You’re offline. Saved information stays on this device; nothing is
          syncing to a server.
        </div>
      ) : null}
      {children}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const context = useContext(PwaContext);
  if (!context) {
    throw new Error("usePwa must be used within PwaProvider.");
  }
  return context;
}
