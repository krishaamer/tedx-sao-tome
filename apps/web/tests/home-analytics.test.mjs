import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { choose, frameSource, readPreference, subscribe } from '../src/components/home-analytics.mjs';

test('GA4 receives one consented homepage view in an isolated document', () => {
  const home = 'https://www.tedxsaotome.com/';
  const store = new Map();
  globalThis.window = new EventTarget();
  window.top = window;
  globalThis.location = { href: home };
  globalThis.HTMLIFrameElement = class { get sandbox() { return ''; } };
  globalThis.localStorage = {
    getItem: key => store.get(key), setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key),
  };
  let refreshes = 0;
  const unsubscribe = subscribe(() => refreshes++);
  const source = () => frameSource(readPreference());
  assert.equal(source(), '');
  assert.equal(store.size, 0);
  choose(true);
  assert.equal(refreshes, 1);
  const frame = source();
  assert.match(frame, /gtag\/js\?id=G-2JS9WPRSJB/);
  const sandbox = { window: {} };
  runInNewContext(frame.match(/<script>([\s\S]+?)<\/script>/)[1], sandbox);
  const events = sandbox.window.dataLayer;
  assert.equal(events.filter(a => a[0] === 'event' && a[1] === 'page_view').length, 1);
  const config = events.find(a => a[0] === 'config')[2];
  assert.equal(config.page_location, home);
  assert.equal(config.page_referrer, '');
  assert.equal(config.send_page_view, false);
  assert.equal(config.allow_google_signals, false);
  choose(true);
  assert.equal(source(), frame);
  for (const href of [home + '?private', home + '#section', home + 'login', 'https://preview.vercel.app/', home.replace('https', 'http')]) {
    location.href = href;
    assert.equal(source(), '');
  }
  location.href = home;
  window.top = {};
  assert.equal(source(), '');
  window.top = window;
  Object.defineProperty(navigator, 'doNotTrack', { value: '1', configurable: true });
  assert.equal(source(), '');
  delete navigator.doNotTrack;
  Object.defineProperty(navigator, 'globalPrivacyControl', { value: true, configurable: true });
  assert.equal(source(), '');
  delete navigator.globalPrivacyControl;
  assert.equal(frameSource('</script><script>unexpected</script>'), '');
  choose(false);
  assert.equal(source(), '');
  assert.deepEqual([...store.values()], ['denied']);
  unsubscribe();
  const blocked = () => { throw Error('Storage unavailable'); };
  globalThis.localStorage = { getItem: blocked, setItem: blocked };
  choose(true);
  assert.equal(source(), '');
});
