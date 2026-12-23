// v36_staff_delegation_test.cjs — Tests for FM27 Staff Responsibilities Matrix & ALL 526 Clubs Autonomous Staff
const assert = require('assert');
const fs = require('fs');

const html = fs.readFileSync('Owner.html', 'utf8');
const mData = html.match(/<script id="data"[^>]*>([\s\S]*?)<\/script>/);
const dataText = mData ? mData[1] : '';
const scStart = html.indexOf('<script>', html.indexOf('id="data"')) + 8;
const source = html.slice(scStart, html.lastIndexOf('</script>'));

const store = {};
const noop = () => {};
const makeEl = (id) => ({
  id, innerHTML: '', value: '', hidden: false, open: false, textContent: '',
  style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  addEventListener: noop, showModal() { this.open = true; }, close() { this.open = false; },
  querySelector: () => null, querySelectorAll: () => [], scrollIntoView: noop, focus: noop, select: noop,
});
const els = new Map();
const getEl = (id) => { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); };
global.window = global; global.scrollTo = noop; global.requestAnimationFrame = noop;
global.localStorage = {
  getItem: k => Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null,
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; },
};
global.sessionStorage = global.localStorage;
global.alert = noop;
global.confirm = () => true;
global.prompt = () => '';
global.fetch = () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) });
global.navigator = { clipboard: { writeText: () => Promise.resolve() } };
global.location = { protocol: 'file:', hash: '', search: '' };
global.document = {
  body: { classList: { add: noop, remove: noop, toggle: noop, contains: () => false }, appendChild: noop },
  getElementById: id => id === 'data' ? { textContent: dataText } : getEl(id),
  querySelector: sel => sel === '#data' ? { textContent: dataText } : getEl(sel.replace(/^#/, '')),
  querySelectorAll: () => [],
  createElement: () => makeEl('dyn'),
  addEventListener: noop,
  execCommand: () => true,
};
global.D = getEl('D'); global.hub = getEl('hub'); global.A = getEl('A'); global.B = getEl('B'); global.S = getEl('S'); global.C = getEl('C');

const tail = `
  start(19);
  assert.equal(s.clubs.length, 526, '526 clubs invariant');
  const st = ensureStaffDelegation();
  assert.equal(V36_STAFF_TASKS.length, 19, 'Expected 19 FM27 staff tasks');
  assert.equal(V36_STAFF_ROLES.length, 8, 'Expected 8 staff roles');
  assert(v36RoleDisplayName('coach').includes('Жданов'), 'Temza head coach must display Zhdanov');
  assert(v36RoleDisplayName('assist').includes('Анна Лебедева'), 'Assistant must display Anna Lebedeva');

  // 1) Owner-manual preset: staff must NOT touch anything
  fmApplyStaffPreset('owner');
  assert.equal(Object.values(st.tasks).filter(v => v !== 'owner').length, 0, 'Owner preset must assign all 19 tasks to owner');
  const cashBeforeOwner = s.cash;
  const ownerActs = runPlayerStaffDelegation(true);
  assert.equal(ownerActs.length, 0, 'Owner preset must execute 0 automated staff actions');
  assert.equal(s.cash, cashBeforeOwner, 'Owner preset must not alter cash');

  // 2) FM27 balanced preset & real execution
  fmApplyStaffPreset('fm27');
  const fm27Delegated = Object.values(st.tasks).filter(v => v !== 'owner').length;
  assert(fm27Delegated >= 12 && fm27Delegated <= 16, 'FM27 preset should delegate balanced tasks, got ' + fm27Delegated);
  // Make a player tired & expiring to verify real medical + contract execution
  const p0 = mine().players[0];
  p0.fit = 55;
  const p1 = mine().players.find(p => p.r >= 74 && p.age <= 30);
  p1.contract = s.year + 1;
  const oldContract = p1.contract;
  const acts = runPlayerStaffDelegation(true);
  assert(acts.length >= 4, 'Delegated staff must execute real actions, got ' + acts.length);
  assert(p0.fit > 55, 'Delegated medical staff must recover fatigued player');
  assert(p1.contract > oldContract, 'Delegated sporting director must renew expiring key contract');
  assert(st.log.length >= 4, 'Staff activity log must record actions');

  // 3) Max delegation preset
  fmApplyStaffPreset('max');
  assert.equal(Object.values(st.tasks).filter(v => v === 'owner').length, 0, 'Max preset delegates all 19 tasks');
  const maxActs = runPlayerStaffDelegation(true);
  assert(maxActs.length >= 2, 'Max delegation should run cleanly');

  // 4) ALL 525 AI Clubs autonomous staff simulation + performance
  const aiClub = s.clubs.find(c => c.i !== 19);
  aiClub.players[0].contract = s.year;
  aiClub.players[0].age = 25;
  aiClub.players[0].r = 75;
  aiClub.players[1].fit = 58;
  // Shrink another AI club below 20 to verify emergency academy promotion
  const smallAi = s.clubs.find(c => c.i !== 19 && c.i !== aiClub.i);
  smallAi.players = smallAi.players.slice(0, 18);

  const t0 = Date.now();
  const wRes = runWorldStaffSimulation(true);
  const dt = Date.now() - t0;
  assert.equal(wRes.clubsProcessed, 525, 'Must process all 525 AI clubs, got ' + wRes.clubsProcessed);
  assert(aiClub.players[0].contract > s.year, 'AI sporting director must renew expiring AI star contract');
  assert(aiClub.players[1].fit > 58, 'AI medical staff must recover fatigued AI player');
  assert.equal(smallAi.players.length, 19, 'AI academy director must promote youth talent when squad < 20');
  assert(wRes.totalActions > 500, 'AI staff should perform hundreds of actions across 525 clubs');
  assert(wRes.recent.length > 0, 'World staff recent feed should populate');
  assert(dt < 250, '525-club staff sim must be fast (<250ms), took ' + dt + 'ms');

  // 5) UI rendering: all 8 FM27 Portal subtabs + Staff page quick bar
  const subtabs = ['portal', 'tactics', 'dynamics', 'scouting', 'datahub', 'medical', 'vision', 'staff'];
  for (const tab of subtabs) {
    fmSetTab(tab);
    const out = fmHubPage();
    assert(typeof out === 'string' && out.length > 300, 'FM27 subtab ' + tab + ' must render');
  }
  const staffHtml = fmStaffDelegationView();
  assert(staffHtml.includes('Матрица обязанностей персонала') && staffHtml.includes('Жданов') && staffHtml.includes('525'), 'FM27 Staff view missing key UI');
  const depHtml = departments35();
  assert(depHtml.includes('Обязанности персонала FM27'), 'Departments page must link to FM27 Staff Responsibilities');

  // 6) Save size overhead check (< 15 KB for v36Staff)
  const v36KB = Math.round(JSON.stringify(s.v36Staff).length / 1024 * 10) / 10;
  assert(v36KB < 15, 'v36Staff save size must be < 15 KB, got ' + v36KB + ' KB');

  console.log('v36_staff_delegation_test ALL PASSED! 19 tasks, 525 AI clubs in ' + dt + 'ms, world actions: ' + wRes.totalActions + ', v36Staff size: ' + v36KB + ' KB, 8 FM27 subtabs OK');
`;

eval(source + '\n' + tail);
