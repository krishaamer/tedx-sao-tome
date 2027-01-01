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

// Only a deliberate, confirmed visit to the settings fragment changes this host.
if (typeof window !== "undefined" && window.top === window &&
    window.location.hash === "#haam-analytics-settings" && window.location.protocol === "https:") {
  const active = haamInternalTraffic();
  const action = active ? "Remove the owner exclusion" : "Exclude this browser from analytics";
  if (window.confirm(action + " on " + window.location.hostname + "? Analytics consent stays unchanged.")) {
    document.cookie = "__Secure-haam_internal=owner; Path=/; Secure; SameSite=Lax; Max-Age=" + (active ? 0 : 31536000);
    window.alert(haamInternalTraffic() === active ? "Setting unchanged. Check cookie permissions or agent settings." :
      active ? "Owner exclusion removed." : "This browser is excluded.");
  }
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
}

// Home-only measurement. Keep the consent value and random ID on this origin.
const home = 'https://www.tedxsaotome.com/';
const preference = 'haam-home-analytics-v2';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
let refused = false;

function eligible() {
  if (haamInternalTraffic()) return false;
  return location.href === home && window === window.top &&
    navigator.doNotTrack !== '1' && navigator.globalPrivacyControl !== true &&
    typeof crypto.randomUUID === 'function' && 'sandbox' in HTMLIFrameElement.prototype;
}

export function readPreference() {
  if (!eligible()) return '';
  if (refused) return 'denied';
  try {
    const saved = localStorage.getItem(preference);
    return saved === 'denied' || uuid.test(saved) ? saved : 'unset';
  } catch {
    return '';
  }
}

export function subscribe(refresh) {
  const events = ['storage', 'pageshow', 'popstate', 'hashchange', 'haam:preference'];
  for (const event of events) window.addEventListener(event, refresh);
  return () => {
    for (const event of events) window.removeEventListener(event, refresh);
  };
}

export function choose(allow) {
  if (!eligible()) return;
  refused = !allow;
  try {
    if (!allow) localStorage.setItem(preference, 'denied');
    else if (!uuid.test(readPreference())) localStorage.setItem(preference, crypto.randomUUID());
  } catch {
    refused = true;
    try { localStorage.removeItem(preference); } catch { /* Storage is blocked. */ }
  }
  window.dispatchEvent(new Event('haam:preference'));
}

export function frameSource(id) {
  // Never interpolate arbitrary storage contents, document data, or referral URLs.
  if (!uuid.test(id)) return '';
  return `<!doctype html>
<meta name="referrer" content="no-referrer">
<title>TEDxSãoTomé</title>
<script>
  const id = 'G-2JS9WPRSJB';
  window.dataLayer = [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('consent', 'default', {
    analytics_storage: 'granted', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied'
  });
  gtag('js', new Date());
  gtag('config', id, {
    send_page_view: false, allow_google_signals: false,
    allow_ad_personalization_signals: false, client_id: '${id}',
    page_location: '${home}', page_title: 'TEDxSãoTomé', page_referrer: ''
  });
  gtag('event', 'page_view', { send_to: id });
</script>
<script async referrerpolicy="no-referrer"
  src="https://www.googletagmanager.com/gtag/js?id=G-2JS9WPRSJB"></script>`;
}
