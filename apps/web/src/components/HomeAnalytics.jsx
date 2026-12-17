'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { choose, frameSource, readPreference, subscribe } from './home-analytics.mjs';

// @haam/analytics 1.0.0 · vendored from haam-microsite/packages/analytics.
// An opt-out only. This cookie never confers access or grants consent.
function haamInternalTraffic() {
  if (typeof document === "undefined") return false;
  try {
    const flags = (document.cookie || "").split(/;\s*/);
    if (flags.includes("__Secure-haam_internal=agent")) return true;
    return flags.includes("__Secure-haam_internal=owner") &&
      !flags.includes("__Secure-haam_test=1");
  } catch { return true; }
}

const button = {
  color: 'inherit', background: 'transparent', border: '1px solid currentColor',
  minHeight: 44, padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: 6, font: 'inherit',
};

export default function HomeAnalytics() {
  const saved = useSyncExternalStore(subscribe, readPreference, () => '');
  useEffect(() => { if (frameSource(saved)) countPublicView(); }, [saved]);
  if (!saved) return null;
  const source = frameSource(saved);
  return (
    <details style={{ width: 'min(calc(100% - 3rem), 73.75rem)', margin: '1rem auto', fontSize: 15, lineHeight: 1.5 }}>
      <summary style={{ cursor: 'pointer', paddingBlock: 12, textDecoration: 'underline' }}>Preferências de estatísticas</summary>
      <p style={{ maxWidth: '64ch', marginBlock: 12 }}>
        Podemos usar o Google Analytics + Vercel para contar visitas a esta página inicial?
        Se aceitar, guardamos um identificador aleatório no navegador.
        Pode escolher «Recusar» a qualquer momento para apagar esse identificador e parar a contagem.
      </p>
      <button type="button" style={button} aria-pressed={!!source} onClick={() => choose(true)}>Aceitar</button>{' '}
      <button type="button" style={button} aria-pressed={saved === 'denied'} onClick={() => choose(false)}>Recusar</button>{' '}
      <span role="status">{source ? 'Ativadas' : saved === 'denied' ? 'Desativadas' : ''}</span>
      {source && (
        <iframe hidden title="Estatísticas da página inicial" sandbox="allow-scripts"
          referrerPolicy="no-referrer" srcDoc={source} />
      )}
    </details>
  );
}

// One opted-in production pageview. Keep automatic SPA, form and referrer
// tracking out of the parent document and recheck consent after loading.
function countPublicView() {
  const page = location.href;
  function eligibleForView() {
    if (haamInternalTraffic()) return false;
    try {
      return window.top === window && location.protocol === "https:" &&
        ["www.tedxsaotome.com"].includes(location.host) &&
        location.href === page && page === location.origin + location.pathname &&
        navigator.doNotTrack !== "1" &&
        !("globalPrivacyControl" in navigator && navigator.globalPrivacyControl) &&
        (!!frameSource(readPreference()));
    } catch { return false; }
  }
  if (!eligibleForView() || document.getElementById("public-view-counter")) return;
  const frame = document.createElement("iframe");
  frame.id = "public-view-counter";
  frame.title = "Optional Vercel pageview";
  frame.hidden = true;
  frame.referrerPolicy = "no-referrer";
  document.body.append(frame);
  const doc = frame.contentDocument;
  if (!doc || !frame.contentWindow) return;
  const script = doc.createElement("script");
  script.src = location.origin + "/_vercel/insights/script.js";
  script.referrerPolicy = "no-referrer";
  script.dataset.endpoint = location.origin + "/_vercel/insights";
  script.dataset.disableAutoTrack = "1";
  let sent = false;
  Object.assign(frame.contentWindow, { vaq: [
    ["beforeSend", (event) => {
      if (sent || event.type !== "pageview" || !eligibleForView()) return null;
      sent = true;
      return { type: "pageview", url: page };
    }],
    ["pageview", {}],
  ] });
  script.onerror = () => frame.remove();
  doc.head.append(script);
}
