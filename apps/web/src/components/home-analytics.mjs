// Home-only measurement. Keep the consent value and random ID on this origin.
const home = 'https://www.tedxsaotome.com/';
const preference = 'haam-home-analytics-v1';
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
let refused = false;

function eligible() {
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
