import vm from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';

const script = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
for (const mode of ['queued', 'accepted', 'declined', 'blocked', 'throws', 'spam', 'invalid', 'missing']) {
  test(mode, async () => {
    const redirects = [], calls = [];
    let submit;
    const button = {}, status = { setAttribute() {} };
    const form = {
      dataset: { successUrl: '/bedankt/' },
      querySelector: key => ({ '[data-submit]': button, '[data-form-status]': status }[key]),
      checkValidity: () => true, reset() {}, addEventListener: (_, fn) => { submit = fn; }
    };
    const window = {
      location: { assign: path => redirects.push(path) },
      mobiusAnalyticsConsent: mode !== 'declined',
      fetch: async () => ({ ok: true, json: async () => mode === 'invalid'
        ? { ok: false, error: 'invalid' } : { ok: true, sent: mode !== 'spam' } })
    };
    const queued = [];
    if (mode === 'queued') {
      window.mobiusAnalyticsConsent = false;
      window.mobiusQueueLead = path => { queued.push(path); return true; };
    }
    if (mode !== 'missing') window.gtag = (...args) => {
      calls.push(args);
      if (mode === 'throws') throw Error('unavailable');
      if (mode === 'accepted') {
        args[2].event_callback();
        args[2].event_callback();
      }
    };
    vm.runInNewContext(script, {
      document: { querySelector: key => key === '[data-contact-form]' ? form : null, querySelectorAll: () => [] },
      window, fetch: window.fetch, setTimeout, clearTimeout,
      FormData: class { forEach(cb) { cb('test@example.org', 'email'); } }
    });
    assert.equal(calls.length, 0);
    submit({ preventDefault() {} });
    submit({ preventDefault() {} });
    for (let i = 0; button.disabled && i < 200; i++) await new Promise(r => setTimeout(r, 10));
    assert.equal(button.disabled, false);
    assert.deepEqual(queued, mode === 'queued' ? ['/bedankt/'] : []);
    assert.deepEqual(redirects, ['invalid', 'spam'].includes(mode) ? [] : ['/bedankt/']);
    assert.equal(calls.length, ['accepted', 'blocked', 'throws'].includes(mode) ? 1 : 0);
    if (calls.length) {
      assert.deepEqual(calls[0].slice(0, 2), ['event', 'generate_lead']);
      assert.deepEqual(Object.keys(calls[0][2]), ['event_callback']);
    }
  });
}
