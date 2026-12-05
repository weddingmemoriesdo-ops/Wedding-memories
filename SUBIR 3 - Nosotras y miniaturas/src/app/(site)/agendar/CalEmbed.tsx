"use client";

import { useEffect, useId } from "react";

type CalFn = ((...args: unknown[]) => void) & { loaded?: boolean; ns?: Record<string, unknown>; q?: unknown[] };
declare global { interface Window { Cal?: CalFn } }

/**
 * Inserta el calendario de Cal.com (código oficial de "embed inline").
 * Cal.com sincroniza con Google Calendar, por lo que no hay reservas duplicadas.
 * El token de la solicitud viaja como metadata y vuelve en el webhook.
 */
export function CalEmbed({ calLink, name, email, inquiryToken }: { calLink: string; name?: string; email?: string; inquiryToken?: string }) {
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    /* eslint-disable */
    (function (C: any, A: string, L: string) {
      const p = function (a: any, ar: any) { a.q.push(ar); };
      const d = C.document;
      C.Cal = C.Cal || function () {
        const cal = C.Cal; const ar = arguments;
        if (!cal.loaded) { cal.ns = {}; cal.q = cal.q || []; d.head.appendChild(d.createElement("script")).src = A; cal.loaded = true; }
        if (ar[0] === L) { const api: any = function () { p(api, arguments); }; const namespace = ar[1]; api.q = api.q || [];
          if (typeof namespace === "string") { cal.ns[namespace] = cal.ns[namespace] || api; p(cal.ns[namespace], ar); p(cal, ["initNamespace", namespace]); } else p(cal, ar); return; }
        p(cal, ar);
      };
    })(window, "https://app.cal.com/embed/embed.js", "init");
    /* eslint-enable */

    const Cal = window.Cal!;
    Cal("init", { origin: "https://cal.com" });
    const config: Record<string, string> = { layout: "month_view", theme: "light" };
    if (name) config.name = name;
    if (email) config.email = email;
    if (inquiryToken) config["metadata[inquiry]"] = inquiryToken;
    Cal("inline", { elementOrSelector: `#cal-${id}`, calLink, config });
    Cal("ui", { theme: "light", cssVarsPerTheme: { light: { "cal-brand": "#962020" } }, hideEventTypeDetails: false });
  }, [calLink, name, email, inquiryToken, id]);

  return <div id={`cal-${id}`} className="h-full w-full overflow-auto" />;
}
