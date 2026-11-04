"use client";
import { useEffect } from "react";

/** Envia a altura do conteúdo ao pai (postMessage). O snippet de /incorporar escuta e ajusta o iframe. */
export default function EmbedResize() {
  useEffect(() => {
    if (window.parent === window) return;
    const root = document.querySelector(".embed-root") as HTMLElement | null;
    if (!root) return;
    const send = () => window.parent.postMessage({ pmcEmbed: true, height: Math.ceil(root.getBoundingClientRect().height) }, "*");
    const ro = new ResizeObserver(send);
    ro.observe(root);
    send();
    return () => ro.disconnect();
  }, []);
  return null;
}
