"use client";
import { useEffect } from "react";

declare global { interface Window { gtag?: (...args: unknown[]) => void; dataLayer?: unknown[] } }

/** Rastreio de cliques em ofertas: qualquer <a rel~=sponsored> dispara click_offer no GA4 (e a conversão do Google Ads, se configurada). */
export default function Track({ adsId, adsLabel }: { adsId?: string; adsLabel?: string }) {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[rel~='sponsored']") as HTMLAnchorElement | null;
      if (!a) return;
      const url = a.href;
      const id = /MLB-?(\d{6,})/.exec(url)?.[1];
      const size = /\/pneu\/([0-9a-z-]+)/.exec(location.pathname)?.[1] || /\/carro\//.test(location.pathname) ? location.pathname : "";
      const store = /mercadolivre|meli\.la/.test(url) ? "mercadolivre" : /pneustore/.test(url) ? "pneustore" : "outra";
      const payload = { store, item_id: id ? `MLB${id}` : undefined, page: location.pathname, size, transport_type: "beacon" };
      window.gtag?.("event", "click_offer", payload);
      if (adsId && adsLabel) window.gtag?.("event", "conversion", { send_to: `${adsId}/${adsLabel}`, transport_type: "beacon" });
      window.dataLayer?.push({ event: "click_offer", ...payload });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, [adsId, adsLabel]);
  return null;
}
