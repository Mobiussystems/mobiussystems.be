import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const js = readFileSync(new URL('../static/assets/measurement.js', import.meta.url), 'utf8');
function setup(saved) {
  const no = {value:'no'}, yes = {value:'yes'}, settings = {};
  const panel = { querySelectorAll: () => [no, yes], querySelector: () => ({focus(){}}) };
  const events = {}, scripts = [], deleted = [];
  let reloads = 0;
  const context = {
    location:{ origin:'https://mobiussystems.be', pathname:'/en/', search:'?name=private', reload(){reloads++;} },
    document:{
      referrer:'https://source.example/path?name=private',
      head:{ appendChild: s => scripts.push(s) }, createElement:()=>({}),
      querySelector: s => s.endsWith('choice') ? panel : settings,
      set cookie(s){deleted.push(s)}
    },
    window:{addEventListener:(k,v)=>events[k]=v}, URL,
    localStorage:{ getItem:()=>saved, setItem:(k,v)=>{saved=v;} },
    setTimeout(){}, clearTimeout(){}
  };
  vm.runInNewContext(js,context);
  return {no,yes,settings,panel,events,scripts,deleted,win:context.window,saved:()=>saved,reloads:()=>reloads};
}
test('No requests on initial view, refusal, invalid or expired choice',()=>{
  for (const value of [null,'bad',JSON.stringify({allow:true,until:1})]) {
    const t=setup(value);
    assert.equal(t.panel.hidden,false);
    t.no.onclick();
    assert.equal(t.scripts.length,0);
    const next=setup(t.saved());
    assert.equal(next.panel.hidden,true);
    assert.equal(next.scripts.length,0);
  }
});
test('Opt in once, restrict ads, strip query strings and withdraw',()=>{
  const t=setup();
  t.yes.onclick();
  assert.equal(t.win.mobiusAnalyticsConsent,false);
  assert.equal(t.scripts[0].src,'https://www.googletagmanager.com/gtag/js?id=G-NK4MM67R24');
  t.scripts[0].onload();
  assert.equal(t.win.mobiusAnalyticsConsent,true);
  assert.equal(t.win.dataLayer[0][2].ad_storage,'denied');
  assert.ok(!JSON.stringify(t.win.dataLayer).includes('private'));
  assert.equal(setup(t.saved()).scripts.length,1);
  t.settings.onclick();
  t.yes.onclick();
  assert.equal(t.scripts.length,1);
  t.settings.onclick();
  t.no.onclick();
  assert.equal(t.win.mobiusAnalyticsConsent,false);
  assert.equal(t.win['ga-disable-G-NK4MM67R24'],true);
  assert.equal(t.reloads(),1);
  assert.match(t.deleted.at(-1),/^_ga_NK4MM67R24=; Max-Age=0/);
});
