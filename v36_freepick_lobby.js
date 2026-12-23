// v36_freepick_lobby.js — Online Free-Pick Invite (friend chooses own owner name & club)

function v36IsFreePickEnabled() {
  const cfg = typeof ensureMpSettings === 'function' ? ensureMpSettings() : (s && s.mpSettings) || {};
  return cfg.freePickInvite !== false;
}

function v36ToggleFreePick(val) {
  const cfg = typeof ensureMpSettings === 'function' ? ensureMpSettings() : (s.mpSettings = s.mpSettings || {});
  cfg.freePickInvite = !!val;
  if (typeof saveCareer === 'function') saveCareer();
  if (typeof render === 'function') render();
  if (typeof toast === 'function') toast(cfg.freePickInvite ? 'Свободный вход по приглашению включён' : 'Свободный вход отключён (ручное назначение)');
}

function v36BuildCatalog() {
  if (!s || !Array.isArray(s.clubs)) return [];
  const blocked = new Set([
    s.id,
    ...((s.holding && s.holding.ownedClubs) || []),
    ...(typeof getAllHumanOwners === 'function' ? getAllHumanOwners().filter(o => o.mode !== 'net').map(o => o.id) : [])
  ]);
  return s.clubs.filter(c => !blocked.has(c.i)).map(c => {
    const lg = league(c.i);
    return {
      clubId: c.i,
      clubName: c.name,
      league: L[lg] || ('Лига ' + lg),
      lg,
      mode: 'net',
      profile: {
        id: c.i,
        mode: 'net',
        ready: false,
        name: '',
        cash: Math.max(4, Math.round(((rates[c.i] || 65) - 55) * 12) / 10),
        autoAdvance: false
      }
    };
  });
}

function v36ApplyHostPicks(data) {
  if (!data || !s) return false;
  let changed = false;
  s.owners = Array.isArray(s.owners) ? s.owners : [];
  for (const v of (data.picks || [])) {
    const all = typeof getAllHumanOwners === 'function' ? getAllHumanOwners() : [];
    if (all.some(o => o.slotId === v.slotId || o.id === v.clubId) || v.clubId === s.id) continue;
    const o = ensureSecondProfile({
      ...(v.profile || {}),
      id: v.clubId,
      slotId: v.slotId,
      name: v.name || ('Владелец #' + v.slotId),
      mode: 'net',
      ready: false
    });
    s.owners.push(o);
    if (!s.second) s.second = o;
    const lg = league(o.id);
    if (Array.isArray(s.activeLeagues) && !s.activeLeagues.includes(lg)) s.activeLeagues.push(lg);
    if (typeof toast === 'function') toast(o.name + ' · ' + team(o.id).name + ' присоединился к комнате!');
    changed = true;
  }
  if (data.slots && typeof getAllHumanOwners === 'function') {
    for (const o of getAllHumanOwners()) {
      const slot = data.slots[String(o.slotId)] || data.slots[o.slotId];
      if (slot && slot.clubId === o.id && slot.name && slot.name !== o.name) {
        o.name = slot.name;
        changed = true;
      }
    }
  }
  if (changed) {
    if (typeof saveCareer === 'function') saveCareer();
    if (typeof hub !== 'undefined' && hub && hub.hidden && typeof render === 'function') render();
  }
  return changed;
}

function v36InviteUrl(ip, code) {
  return 'http://' + ip + ':18747/?room=' + encodeURIComponent(code) + '&invite=1';
}

function v36InvitesHtml() {
  if (!session24) return '';
  const ips = (session24.ips && session24.ips.length) ? session24.ips : ['127.0.0.1'];
  const urls = ips.map(ip => v36InviteUrl(ip, session24.code));
  return '<p>Отправьте другу ссылку-приглашение. Он откроет её в браузере, введёт <b>своё имя владельца</b> и выберет <b>любой свободный клуб</b> из 526 команд:</p>' +
    urls.map((url, i) => '<div class="row wrap" style="margin:6px 0"><input id="invite36_' + i + '" style="flex:1;min-width:200px" readonly onclick="this.select()" value="' + escapeText(url) + '"> ' + btn('Копировать ссылку', 'v36CopyInvite(' + i + ')') + '</div>').join('') +
    '<p class="mini">Для Cloudflare-туннеля добавьте к адресу туннеля <code>/?room=' + escapeText(session24.code) + '&amp;invite=1</code> (или <code>#' + escapeText(session24.code) + '</code>).</p>' +
    '<small>Код комнаты (ручной ввод)</small><div class="row wrap"><input id="invite36_code" style="flex:1" readonly onclick="this.select()" value="' + escapeText(session24.code) + '"> ' + btn('Копировать код', "copyMpText('" + escapeText(session24.code) + "','Код скопирован')") + '</div>';
}

async function v36CopyInvite(i) {
  const input = document.getElementById('invite36_' + i);
  if (!input) return;
  input.select();
  try {
    await navigator.clipboard.writeText(input.value);
    if (typeof toast === 'function') toast('Ссылка-приглашение скопирована');
  } catch {
    if (typeof toast === 'function') toast(document.execCommand('copy') ? 'Ссылка-приглашение скопирована' : 'Нажмите Ctrl+C');
  }
}

function v36ReadRoomCodeFromUrl() {
  if (typeof location === 'undefined') return '';
  try {
    const sp = new URLSearchParams(location.search || '');
    const q = (sp.get('room') || '').trim();
    if (q) return q;
  } catch {}
  return (location.hash || '').replace(/^#/, '').trim();
}

let v36DraftOwnerName = '';

function v36RenderFreePickLobby(el, data, code, errMsg = '') {
  const taken = Number(data.takenCount || 0);
  const maxP = Number(data.maxPlayers || 10);
  const freeSeats = Math.max(0, maxP - 1 - taken);
  el.innerHTML =
    '<div class="guestCard" style="max-width:520px;width:94vw;max-height:92vh;overflow:auto">' +
      '<div class="start-label">ТРИБУНА • ПРИГЛАШЕНИЕ В ОНЛАЙН-ИГРУ</div>' +
      '<h2>Выбор владельца и клуба</h2>' +
      '<p class="mini" id="v36HostInfo"></p>' +
      '<label style="display:block;margin:8px 0">Ваше имя владельца' +
        '<input id="v36Name" maxlength="32" autocomplete="off" placeholder="Например: Алексей Соколов">' +
      '</label>' +
      '<div class="row wrap" style="gap:8px;margin:8px 0">' +
        '<select id="v36League" style="flex:1;min-width:160px"></select>' +
        '<input id="v36Search" style="flex:1;min-width:160px" placeholder="Поиск по 526 клубам…">' +
      '</div>' +
      '<select id="v36Club" size="8" style="width:100%;height:190px;margin:6px 0"></select>' +
      '<p class="mini" id="v36Hint" aria-live="polite"></p>' +
      (errMsg ? '<p class="guestErr" id="v36Err">' + escapeText(errMsg) + '</p>' : '<p class="guestErr" id="v36Err" style="display:none"></p>') +
      '<div class="row wrap" style="gap:8px;margin-top:10px">' +
        '<button class="primary" id="v36JoinBtn" disabled>Присоединиться и выбрать клуб →</button>' +
        '<button type="button" id="v36ReloadBtn">Обновить список</button>' +
        '<button type="button" onclick="showGuestLogin()">Другой код</button>' +
      '</div>' +
    '</div>';

  const nameEl = document.getElementById('v36Name');
  const lgEl = document.getElementById('v36League');
  const searchEl = document.getElementById('v36Search');
  const clubEl = document.getElementById('v36Club');
  const hintEl = document.getElementById('v36Hint');
  const errEl = document.getElementById('v36Err');
  const joinBtn = document.getElementById('v36JoinBtn');
  const hostInfo = document.getElementById('v36HostInfo');

  hostInfo.textContent = 'Ведущий: ' + (data.host || 'Владелец') + ' · Свободных мест: ' + freeSeats + ' из ' + (maxP - 1);
  nameEl.value = v36DraftOwnerName;
  nameEl.oninput = () => { v36DraftOwnerName = nameEl.value; updateJoinState(); };

  lgEl.add(new Option('Все лиги (29)', ''));
  const seenLeagues = new Set();
  for (const x of (data.lobby || [])) {
    if (x.league && !seenLeagues.has(x.league)) {
      seenLeagues.add(x.league);
      lgEl.add(new Option(x.league, x.league));
    }
  }

  function updateJoinState() {
    const nOk = nameEl.value.trim().length >= 2;
    const cOk = clubEl.selectedIndex >= 0 && !clubEl.selectedOptions[0]?.disabled;
    joinBtn.disabled = !(nOk && cOk);
  }

  function fill() {
    clubEl.replaceChildren();
    const q = searchEl.value.trim().toLowerCase();
    const lv = lgEl.value;
    const list = (data.lobby || []).filter(x =>
      (!lv || x.league === lv) &&
      (!q || x.name.toLowerCase().includes(q) || (x.league || '').toLowerCase().includes(q))
    );
    let freeCnt = 0;
    for (const c of list) {
      if (!c.occupied) freeCnt++;
      const opt = new Option(c.name + ' · ' + c.league + (c.occupied ? ' [ЗАНЯТ]' : ' [свободен]'), c.clubId);
      opt.disabled = !!c.occupied;
      clubEl.add(opt);
    }
    clubEl.selectedIndex = -1;
    hintEl.textContent = 'Показано клубов: ' + list.length + ' · Свободно: ' + freeCnt;
    updateJoinState();
  }

  clubEl.onchange = () => {
    const opt = clubEl.selectedOptions[0];
    if (opt) hintEl.textContent = 'Выбран клуб: ' + opt.text;
    updateJoinState();
  };
  lgEl.onchange = fill;
  searchEl.oninput = fill;
  fill();

  document.getElementById('v36ReloadBtn').onclick = () => guestConnect(code);
  joinBtn.onclick = () => {
    const nm = nameEl.value.trim();
    if (nm.length < 2 || nm.length > 32) {
      errEl.textContent = 'Введите имя владельца (от 2 до 32 символов).';
      errEl.style.display = 'block';
      nameEl.focus();
      return;
    }
    if (clubEl.selectedIndex < 0) return;
    joinBtn.disabled = true;
    joinBtn.textContent = 'Подключение…';
    v36DraftOwnerName = nm;
    guestConnect(code, { pick: Number(clubEl.value), name: nm });
  };
  nameEl.focus();
}
