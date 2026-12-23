// v30_tournaments.js — Full Tournament Detail, Match Reports & Browsable Statistics across ALL 29 Leagues & ALL Cups
'use strict';

let v30TournType = 'league';   // 'league' | 'cup'
let v30TournSel = 0;           // league index (number) or cup id (string)
let v30TournSub = 'table';     // 'table'|'matches'|'scorers'|'assists'|'ga'|'gk'|'cards'|'teams'|'archive'
let v30TournRound = 'all';     // 'all' or round/stage index
let v30CupDetailTab = 'table'; // subtab inside cups() page

function ensureTournLog() {
  if (!s) return { league: {}, cup: {} };
  if (!s.tournLog || typeof s.tournLog !== 'object') s.tournLog = { league: {}, cup: {} };
  if (!s.tournLog.league || typeof s.tournLog.league !== 'object') s.tournLog.league = {};
  if (!s.tournLog.cup || typeof s.tournLog.cup !== 'object') s.tournLog.cup = {};
  if (!Array.isArray(s.tournArchive)) s.tournArchive = [];
  return s.tournLog;
}

function resetTournLogForNewSeason() {
  if (!s) return;
  // The finished season was archived before the year changed.
  s.tournLog = { league: {}, cup: {} };
}

function archiveSeasonTournaments() {
  if (!s || !Array.isArray(s.clubs) || !s.clubs.length) return;
  ensureTournLog();
  const yr = s.year;
  if (s.tournArchive.some(x => x.year === yr)) return;
  const leaguesSnap = {};
  const leagueCount = typeof L !== 'undefined' ? L.length : 29;
  for (let lg = 0; lg < leagueCount; lg++) {
    if (typeof activeLeague === 'function' && !activeLeague(lg)) continue;
    const tb = typeof table === 'function' ? table(lg) : [];
    if (!tb.length) continue;
    const sc = v30GetLeagueLeaderboard(lg, 'scorers');
    leaguesSnap[lg] = {
      champ: tb[0].name,
      runner: tb[1]?.name || '',
      pts: typeof pts === 'function' ? pts(tb[0]) : (tb[0].w * 3 + tb[0].d),
      scorer: sc[0] ? (sc[0].name + ' (' + sc[0].club + ', ' + sc[0].goals + ')') : '—'
    };
  }
  const cupsSnap = {};
  for (const c of (s.cups || [])) {
    if (!c || !c.id) continue;
    const sc = v30GetCupLeaderboard(c, 'scorers');
    cupsSnap[c.id] = {
      title: c.title,
      win: c.win || '—',
      scorer: sc[0] ? (sc[0].name + ' (' + sc[0].goals + ')') : '—'
    };
  }
  s.tournArchive.unshift({ year: yr, leagues: leaguesSnap, cups: cupsSnap });
  if (s.tournArchive.length > 15) s.tournArchive.length = 15;
}

function _v30StadiumInfo(homeId, crowdHint) {
  if (typeof homeId === 'number' && typeof team === 'function') {
    const c = team(homeId);
    if (c) {
      const cap = (homeId === s.id && typeof stadiumCap === 'function') ? stadiumCap() : Math.round((12 + (c.r || 68) * 0.45) * 1000);
      const crowd = crowdHint || Math.round(cap * (0.58 + (((homeId * 37 + (s.week || 1) * 13) % 35) / 100)));
      const stName = homeId === 19 ? 'Арена «Темза» (Юрга)' : ('Стадион «' + c.name + '»');
      return { stadium: stName, crowd: Math.min(cap, Math.max(1200, crowd)) };
    }
  }
  return { stadium: 'Нейтральная арена', crowd: crowdHint || 38500 };
}

function v30RecordLeagueMatch(a, b, sides, events, meta) {
  if (!s || !sides || sides.length < 2) return;
  const log = ensureTournLog();
  const lg = typeof league === 'function' ? league(a) : 0;
  if (!Array.isArray(log.league[lg])) log.league[lg] = [];
  const arr = log.league[lg];
  const totBall = Math.max(1, (sides[0].ball || 0) + (sides[1].ball || 0));
  const possA = Math.round(100 * (sides[0].ball || 50) / totBall);
  const goals = [];
  const cards = [];

  if (Array.isArray(events) && events.length) {
    for (const ev of events) {
      if (ev.type === 'goal') {
        const mTxt = String(ev.text || '');
        const scName = ev.scorer || mTxt.split('!')[0].split('•').pop().trim().slice(0, 32);
        goals.push([ev.i ? 1 : 0, ev.m || 45, scName, ev.uid || 0, ev.assist || '']);
      } else if (ev.type === 'card' || ev.type === 'red') {
        cards.push([ev.i ? 1 : 0, ev.m || 55, ev.player || String(ev.text || '').slice(0, 28), ev.type === 'red' ? 'r' : 'y']);
      }
    }
  }
  if (!goals.length) {
    for (let si = 0; si < 2; si++) {
      const o = sides[si];
      const pool = [...(o.used || []), ...(o.xi || [])];
      const assisters = pool.filter(t => t.a > 0).map(t => t.p.n);
      let ai = 0;
      for (const t of pool) {
        for (let k = 0; k < (t.g || 0); k++) {
          const min = 8 + ((t.p.uid * 17 + k * 29 + (s.week || 1) * 11) % 81);
          goals.push([si, min, t.p.n, t.p.uid || 0, assisters[ai++] || '']);
        }
      }
    }
    goals.sort((u, v) => u[1] - v[1]);
  }
  if (!cards.length) {
    for (let si = 0; si < 2; si++) {
      const o = sides[si];
      const pool = [...(o.used || []), ...(o.xi || [])];
      for (const t of pool) {
        if (t.yc > 0) cards.push([si, 20 + ((t.p.uid * 13 + (s.week || 1) * 7) % 66), t.p.n, 'y']);
        if (t.red) cards.push([si, 55 + ((t.p.uid * 19) % 33), t.p.n, 'r']);
      }
    }
    cards.sort((u, v) => u[1] - v[1]);
  }

  const stInfo = _v30StadiumInfo(a, meta?.crowd || 0);
  arr.push({
    r: (s.week || 0) + 1,
    a, b,
    x: sides[0].score,
    y: sides[1].score,
    p: '',
    g: goals.slice(0, 12),
    c: cards.slice(0, 10),
    st: [
      sides[0].shots || 0, sides[1].shots || 0,
      sides[0].sot || 0, sides[1].sot || 0,
      Math.round((sides[0].xg || 0) * 10), Math.round((sides[1].xg || 0) * 10),
      possA, stInfo.crowd
    ]
  });
  if (arr.length > 400) arr.splice(0, arr.length - 400);
}

function v30RecordCupMatch(cup, info) {
  if (!s || !cup || !cup.id || !info) return;
  const log = ensureTournLog();
  if (!Array.isArray(log.cup[cup.id])) log.cup[cup.id] = [];
  const arr = log.cup[cup.id];
  if (!cup.stats) cup.stats = { matches: 0, goals: 0, scorers: {}, assists: {}, userMatches: [] };
  if (!cup.stats.gk) cup.stats.gk = {};
  if (!cup.stats.cards) cup.stats.cards = {};
  if (!cup.stats.teams) cup.stats.teams = {};

  const a = info.a, b = info.b, x = info.x | 0, y = info.y | 0;
  const nameA = typeof titleOf === 'function' ? titleOf(a) : String(a);
  const nameB = typeof titleOf === 'function' ? titleOf(b) : String(b);

  // Team aggregates in cup
  for (const [id, nm, gf, ga] of [[a, nameA, x, y], [b, nameB, y, x]]) {
    const key = String(id);
    const rec = cup.stats.teams[key] || { id, name: nm, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, cs: 0, form: [] };
    rec.p++; rec.gf += gf; rec.ga += ga;
    if (gf > ga) { rec.w++; rec.form.push('В'); }
    else if (gf < ga) { rec.l++; rec.form.push('П'); }
    else { rec.d++; rec.form.push('Н'); }
    if (ga === 0) rec.cs++;
    if (rec.form.length > 5) rec.form.shift();
    cup.stats.teams[key] = rec;
  }

  if(info.full33){
    const rec=info.full33
    rec.day34=3;rec.p=info.pen||'';rec.r=info.stage;arr.push(rec)
    rowsFor33(rec).forEach((side,i)=>{
      for(const p of side){
        const [name,pos]=ensureTournLog().people[p[0]],key=name+' ('+(i?nameB:nameA)+')'
        if(p[10]||p[11]){
          const v=cup.stats.cards[key]??={y:0,r:0};v.y+=p[10];v.r+=p[11]
        }
        if(pos==='в'){
          const v=cup.stats.gk[key]??={cs:0,ga:0,m:0}
          const conceded=rec.g.filter(g=>g[0]!==i&&g[1]>p[13]&&(p[13]+p[1]>=90||g[1]<=p[13]+p[1])).length
          v.m++;v.ga+=conceded;if(!conceded&&p[1]>=60)v.cs++
        }
      }
    })
    return
  }
  // GK clean sheets & goals conceded in cup
  for (const [side, ga] of [[a, y], [b, x]]) {
    let gkName = null, clubNm = typeof titleOf === 'function' ? titleOf(side) : String(side);
    if (typeof side === 'number' && typeof team === 'function') {
      const c = team(side);
      const gk = c?.players?.filter(p => p.p === 'в').sort((u, v) => v.r - u.r)[0];
      if (gk) gkName = gk.n;
    } else {
      gkName = 'Вратарь ' + clubNm;
    }
    if (gkName) {
      const k = gkName + ' (' + clubNm + ')';
      const g = cup.stats.gk[k] || { cs: 0, ga: 0, m: 0 };
      g.m++; g.ga += ga; if (ga === 0) g.cs++;
      cup.stats.gk[k] = g;
    }
  }

  // Cards (lightweight deterministic synthesis for cup matches)
  const seed = (arr.length + 1) * 73 + x * 19 + y * 23 + (s.week || 1) * 31;
  const cards = [];
  for (let si = 0; si < 2; si++) {
    const side = si === 0 ? a : b;
    const clubNm = si === 0 ? nameA : nameB;
    const ycCount = (seed + si * 17) % 3;
    for (let k = 0; k < ycCount; k++) {
      let pname = null;
      if (typeof side === 'number' && typeof team === 'function') {
        const c = team(side);
        const p = c?.players?.[(seed + k * 7 + si * 5) % (c.players.length || 1)];
        if (p) pname = p.n;
      } else {
        pname = 'Игрок #' + (3 + ((seed + k * 5) % 14));
      }
      if (pname) {
        const ck = pname + ' (' + clubNm + ')';
        const cr = cup.stats.cards[ck] || { y: 0, r: 0 };
        const isRed = ((seed + k * 41 + si * 13) % 29) === 0;
        if (isRed) cr.r++; else cr.y++;
        cup.stats.cards[ck] = cr;
        cards.push([si, 18 + ((seed + k * 23 + si * 11) % 70), pname, isRed ? 'r' : 'y']);
      }
    }
  }

  // Goals list
  const goals = [];
  const scA = Array.isArray(info.scA) ? info.scA : [];
  const scB = Array.isArray(info.scB) ? info.scB : [];
  const asA = Array.isArray(info.asA) ? info.asA : [];
  const asB = Array.isArray(info.asB) ? info.asB : [];
  scA.forEach((nm, idx) => goals.push([0, 9 + ((seed + idx * 23) % 79), nm, 0, asA[idx] || '']));
  scB.forEach((nm, idx) => goals.push([1, 12 + ((seed + idx * 29 + 11) % 77), nm, 0, asB[idx] || '']));
  goals.sort((u, v) => u[1] - v[1]);

  const shA = info.shots?.[0] ?? (7 + x * 3 + (seed % 6));
  const shB = info.shots?.[1] ?? (6 + y * 3 + ((seed >>> 2) % 6));
  const sotA = Math.min(shA, Math.max(x, Math.round(shA * 0.42)));
  const sotB = Math.min(shB, Math.max(y, Math.round(shB * 0.42)));
  const xgA10 = info.xg ? Math.round(info.xg[0] * 10) : Math.max(3, x * 7 + (shA % 6));
  const xgB10 = info.xg ? Math.round(info.xg[1] * 10) : Math.max(3, y * 7 + (shB % 6));
  const possA = info.poss ?? (44 + (seed % 15));
  const stInfo = _v30StadiumInfo(a, info.crowd || 0);

  arr.push({
    r: info.stage || ('Раунд ' + ((cup.stages?.length || 0) + 1)),
    a, b, x, y,
    p: info.pen || '',
    g: goals.slice(0, 12),
    c: cards.slice(0, 8),
    st: [shA, shB, sotA, sotB, xgA10, xgB10, possA, stInfo.crowd]
  });
  if (arr.length > 220) arr.splice(0, arr.length - 220);
}

// ============================================================
// LEADERBOARDS & AGGREGATION (ALL 29 LEAGUES + ALL CUPS)
// ============================================================

function v30GetLeagueLeaderboard(lgIdx, kind) {
  const clubList = typeof teams === 'function' ? teams(lgIdx) : [];
  if (kind === 'teams') {
    const tb = typeof table === 'function' ? table(lgIdx) : clubList;
    return tb.map((c, idx) => {
      const cs = typeof ensureClubSt === 'function' ? ensureClubSt(c) : (c.st || { xgf: 0, xga: 0, shf: 0, sha: 0, poss: 0, pl: 0, cs: 0 });
      const played = c.w + c.d + c.l;
      const rep = typeof clubReputation === 'function' ? clubReputation(c.i) : (c.r || 70);
      return {
        pos: idx + 1, id: c.i, name: c.name, played, w: c.w, d: c.d, l: c.l,
        gf: c.f, ga: c.a, gd: c.f - c.a, pts: typeof pts === 'function' ? pts(c) : (c.w * 3 + c.d),
        form: (c.form || []).slice(-5),
        xgf: +(cs.xgf || 0).toFixed(1), xga: +(cs.xga || 0).toFixed(1),
        avgShots: played ? +((cs.shf || 0) / played).toFixed(1) : 0,
        poss: cs.pl ? Math.round((cs.poss || 0) / cs.pl) : 50,
        cs: cs.cs || 0, rep
      };
    });
  }

  const allP = clubList.flatMap(c => (c.players || []).map(p => {
    const st = typeof pst === 'function' ? pst(p) : (p.st || { apps: 0, mins: 0, g: 0, a: 0, xg: 0, kp: 0, sv: 0, yc: 0, rc: 0, avg: 0 });
    const lgGoals = (p.byLeague && p.byLeague[lgIdx] != null) ? p.byLeague[lgIdx] : st.g;
    return {
      uid: p.uid, clubId: c.i, name: p.n, pos: p.p, age: p.age, rating: p.r,
      club: c.name, apps: st.apps || 0, mins: st.mins || 0,
      goals: lgGoals || 0, assists: st.a || 0, ga: (lgGoals || 0) + (st.a || 0),
      xg: +(st.xg || 0).toFixed(2), kp: st.kp || 0,
      saves: st.sv || 0, cs: c.st?.cs || 0, conceded: c.a || 0,
      yc: st.yc || 0, rc: st.rc || 0, avg: +(st.avg || 0).toFixed(2)
    };
  }));

  if (kind === 'scorers') return allP.sort((a, b) => b.goals - a.goals || b.xg - a.xg || b.rating - a.rating).slice(0, 25);
  if (kind === 'assists') return allP.sort((a, b) => b.assists - a.assists || b.kp - a.kp || b.rating - a.rating).slice(0, 25);
  if (kind === 'ga') return allP.sort((a, b) => b.ga - a.ga || b.goals - a.goals || b.rating - a.rating).slice(0, 25);
  if (kind === 'gk') return allP.filter(x => x.pos === 'в').sort((a, b) => b.cs - a.cs || b.saves - a.saves || a.conceded - b.conceded).slice(0, 20);
  if (kind === 'cards') return allP.sort((a, b) => (b.rc * 3 + b.yc) - (a.rc * 3 + a.yc) || b.rc - a.rc || b.yc - a.yc).slice(0, 20);
  return allP.slice(0, 25);
}

function _v30ParseCupKey(key) {
  const m = String(key).match(/^(.+?)\s*\(([^)]+)\)$/);
  return m ? { name: m[1].trim(), club: m[2].trim() } : { name: String(key), club: '' };
}

function v30GetCupLeaderboard(cup, kind) {
  if (!cup) return [];
  const st = cup.stats || { scorers: {}, assists: {}, gk: {}, cards: {}, teams: {} };
  if (kind === 'scorers') {
    return Object.entries(st.scorers || {}).map(([k, goals]) => {
      const p = _v30ParseCupKey(k);
      const assists = (st.assists && st.assists[k]) || 0;
      return { name: p.name, club: p.club, goals, assists, ga: goals + assists };
    }).sort((a, b) => b.goals - a.goals || b.assists - a.assists).slice(0, 25);
  }
  if (kind === 'assists') {
    return Object.entries(st.assists || {}).map(([k, assists]) => {
      const p = _v30ParseCupKey(k);
      const goals = (st.scorers && st.scorers[k]) || 0;
      return { name: p.name, club: p.club, assists, goals, ga: goals + assists };
    }).sort((a, b) => b.assists - a.assists || b.goals - a.goals).slice(0, 25);
  }
  if (kind === 'ga') {
    const keys = new Set([...Object.keys(st.scorers || {}), ...Object.keys(st.assists || {})]);
    return [...keys].map(k => {
      const p = _v30ParseCupKey(k);
      const goals = (st.scorers && st.scorers[k]) || 0;
      const assists = (st.assists && st.assists[k]) || 0;
      return { name: p.name, club: p.club, goals, assists, ga: goals + assists };
    }).sort((a, b) => b.ga - a.ga || b.goals - a.goals).slice(0, 25);
  }
  if (kind === 'gk') {
    return Object.entries(st.gk || {}).map(([k, v]) => {
      const p = _v30ParseCupKey(k);
      return { name: p.name, club: p.club, cs: v.cs || 0, conceded: v.ga || 0, apps: v.m || 0 };
    }).sort((a, b) => b.cs - a.cs || a.conceded - b.conceded).slice(0, 20);
  }
  if (kind === 'cards') {
    return Object.entries(st.cards || {}).map(([k, v]) => {
      const p = _v30ParseCupKey(k);
      return { name: p.name, club: p.club, yc: v.y || 0, rc: v.r || 0 };
    }).sort((a, b) => (b.rc * 3 + b.yc) - (a.rc * 3 + a.yc)).slice(0, 20);
  }
  if (kind === 'teams') {
    if (cup.format === 'uefa_league' && Array.isArray(cup.table) && cup.table.length) {
      const ranked = typeof euroLeagueRank === 'function' ? euroLeagueRank(cup.table) : cup.table;
      return ranked.map((t, idx) => {
        const extra = st.teams?.[String(t.id)];
        return {
          pos: idx + 1, id: t.id, name: typeof titleOf === 'function' ? titleOf(t.id) : String(t.id),
          played: t.n || 0, w: t.w || 0, d: t.d || 0, l: t.l || 0,
          gf: t.gf || 0, ga: t.ga || 0, gd: (t.gf || 0) - (t.ga || 0), pts: t.points || 0,
          cs: extra?.cs || 0, form: extra?.form || []
        };
      });
    }
    return Object.values(st.teams || {}).map(t => ({
      id: t.id, name: t.name, played: t.p, w: t.w, d: t.d, l: t.l,
      gf: t.gf, ga: t.ga, gd: t.gf - t.ga, pts: t.w * 3 + t.d, cs: t.cs || 0, form: t.form || []
    })).sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf).map((t, i) => ({ ...t, pos: i + 1 }));
  }
  return [];
}

function v30GetTournamentMatches(type, id) {
  const log = ensureTournLog();
  if (type === 'league') {
    const lg = +id;
    const saved = log.league[lg];
    if (Array.isArray(saved) && saved.length) return saved;
    // Fallback synthesis from s.draw[lg] for older saves
    const out = [];
    const draw = s.draw?.[lg] || [];
    for (let r = 0; r < draw.length; r++) {
      for (const pair of (draw[r] || [])) {
        if (pair.length >= 4 && pair[2] != null && pair[3] != null) {
          const goals = [];
          const sc = Array.isArray(pair[4]) ? pair[4] : [];
          sc.forEach((nm, idx) => goals.push([idx < pair[2] ? 0 : 1, 12 + (idx * 17) % 75, String(nm), 0, '']));
          const stInfo = _v30StadiumInfo(pair[0], 0);
          out.push({
            r: r + 1, a: pair[0], b: pair[1], x: pair[2], y: pair[3], p: '',
            g: goals, c: [],
            st: [8 + pair[2] * 3, 7 + pair[3] * 3, Math.max(pair[2], 3), Math.max(pair[3], 3), Math.max(4, pair[2] * 8), Math.max(4, pair[3] * 8), 51, stInfo.crowd]
          });
        }
      }
    }
    return out;
  }
  const saved = log.cup[id];
  if (Array.isArray(saved) && saved.length) return saved;
  // Fallback synthesis from cup.stages text lines
  const cup = (s.cups || []).find(c => c.id === id);
  if (!cup || !Array.isArray(cup.stages)) return [];
  const out = [];
  cup.stages.forEach((lines, si) => {
    const stName = cup.stageNames?.[si] || ('Раунд ' + (si + 1));
    (lines || []).forEach(line => {
      const m = String(line).match(/^(.+?)\s+(\d+)\s*:\s*(\d+)\s+([^•\[]+)/);
      if (m) {
        const penM = String(line).match(/пен\.\s*([^•\[]+)/);
        out.push({
          r: stName, a: m[1].trim(), b: m[4].trim(), x: +m[2], y: +m[3], p: penM ? penM[1].trim() : '',
          g: [], c: [], st: [9, 8, 4, 3, (+m[2]) * 8 + 4, (+m[3]) * 8 + 4, 50, 28000]
        });
      }
    });
  });
  return out;
}

// ============================================================
// CLICKABLE MATCH REPORT MODAL
// ============================================================

function v30MatchReportHtml(rec, title) {
  if (!rec) return '<p class="mini">Протокол матча недоступен.</p>';
  const nameA = typeof rec.a === 'number' && typeof titleOf === 'function' ? titleOf(rec.a) : String(rec.a);
  const nameB = typeof rec.b === 'number' && typeof titleOf === 'function' ? titleOf(rec.b) : String(rec.b);
  const st = rec.st || [8, 7, 4, 3, 12, 10, 50, 18000];
  const stInfo = _v30StadiumInfo(rec.a, st[7]);
  const possA = st[6] ?? 50, possB = 100 - possA;
  const xgA = (rec.extra?.[0]?.[9] / 100 || (st[4] || 0) / 10).toFixed(2), xgB = (rec.extra?.[1]?.[9] / 100 || (st[5] || 0) / 10).toFixed(2);

  const bar = (label, vA, vB, dispA, dispB) => {
    const tot = Math.max(0.01, (+vA || 0) + (+vB || 0));
    const pA = Math.round(100 * (+vA || 0) / tot);
    return '<div class="v30-mstat">' +
      '<div class="row" style="font-size:12px"><b>' + dispA + '</b><small>' + label + '</small><b>' + dispB + '</b></div>' +
      '<div class="v30-mbar"><span style="width:' + pA + '%"></span></div>' +
    '</div>';
  };

  const goalsHtml = (rec.g && rec.g.length)
    ? rec.g.map(g => {
      const sideNm = g[0] === 0 ? nameA : nameB;
      const ast = g[4] ? ' <small>(пас: ' + escapeText(g[4]) + ')</small>' : '';
      return '<div class="mini" style="padding:2px 0">⚽ <b>' + g[1] + '′</b> · ' + escapeText(g[2]) + ast + ' <span style="opacity:.7">(' + escapeText(sideNm) + ')</span></div>';
    }).join('')
    : '<p class="mini">Без голов.</p>';

  const cardsHtml = (rec.c && rec.c.length)
    ? rec.c.map(c => {
      const sideNm = c[0] === 0 ? nameA : nameB;
      const ico = c[3] === 'r' ? '🟥' : '🟨';
      return '<div class="mini" style="padding:2px 0">' + ico + ' <b>' + c[1] + '′</b> · ' + escapeText(c[2]) + ' <span style="opacity:.7">(' + escapeText(sideNm) + ')</span></div>';
    }).join('')
    : '<p class="mini">Без карточек.</p>';

  const rLabel = typeof rec.r === 'number' ? ('Тур ' + rec.r) : String(rec.r || '');
  return (rec.rows?'':'<p class="mini">Упрощённый протокол · часть показателей расчётная</p>')+'<div class="v30-report-head">' +
      '<div class="mini" style="opacity:.8">' + escapeText(title || '') + (rLabel ? ' • ' + escapeText(rLabel) : '') + '</div>' +
      '<div class="v30-scoreline"><span>' + escapeText(nameA) + '</span><strong>' + rec.x + ' : ' + rec.y + '</strong><span>' + escapeText(nameB) + '</span></div>' +
      (rec.p ? '<div class="mini green">Серия пенальти: победа ' + escapeText(rec.p) + '</div>' : '') +
      '<div class="mini" style="opacity:.75;margin-top:4px">🏟 ' + escapeText(stInfo.stadium) + ' • 👥 ' + (st[7] || stInfo.crowd).toLocaleString('ru-RU') + ' зр.</div>' +
    '</div>' +
    '<div class="line"><label>Голы и ассисты</label>' + goalsHtml + '</div>' +
    '<div class="line"><label>Дисциплина</label>' + cardsHtml + '</div>' +
    '<div class="line"><label>Статистика матча</label>' +
      bar('Владение мячом', possA, possB, possA + '%', possB + '%') +
      bar('Удары', st[0], st[1], st[0], st[1]) +
      bar('Удары в створ', st[2], st[3], st[2], st[3]) +
      bar('xG (ожидаемые голы)', +xgA, +xgB, xgA, xgB) + extra33(rec,bar) +
    '</div>';
}

function v30OpenMatchReport(type, id, idx) {
  const list = v30GetTournamentMatches(type, id);
  const rec = list[idx];
  if (!rec) return toast('Протокол матча не найден');
  const title = type === 'league' ? (L[+id] || 'Лига') : ((s.cups || []).find(c => c.id === id)?.title || 'Кубок');
  modal('Протокол матча • ' + title, v30MatchReportHtml(rec, title));
}

// ============================================================
// UNIFIED BROWSABLE TOURNAMENT EXPLORER UI
// ============================================================

function _v30FormBadges(arr) {
  if (!arr || !arr.length) return '—';
  return arr.slice(-5).map(ch => {
    const bg = ch === 'В' ? '#14532d' : ch === 'П' ? '#7f1d1d' : '#475569';
    return '<span style="display:inline-block;padding:1px 5px;border-radius:4px;font-size:11px;margin-right:2px;background:' + bg + ';color:#fff">' + ch + '</span>';
  }).join('');
}

function v30RenderTournamentExplorer(type, id, opts) {
  const isCup = type === 'cup';
  const cup = isCup ? (s.cups || []).find(c => c.id === id) : null;
  const lgIdx = isCup ? -1 : +id;
  const curSub = opts?.subVar === 'cup' ? v30CupDetailTab : v30TournSub;
  const setSubJs = opts?.subVar === 'cup'
    ? (k => "v30CupDetailTab='" + k + "';render()")
    : (k => "v30TournSub='" + k + "';v30TournRound='all';render()");

  const tabs = [
    ['table', isCup ? 'Сетка / Таблица' : 'Таблица'],
    ['matches', 'Матчи и протоколы'],
    ['scorers', 'Бомбардиры'],
    ['assists', 'Ассистенты'],
    ['ga', 'Гол+Пас'],
    ['gk', 'Вратари'],
    ['cards', 'Карточки'],
    ['teams', 'Команды'],
    ['archive', 'Архив']
  ];

  const subNav = '<div class="row wrap v30-subtabs" style="gap:5px;margin:8px 0 10px">' +
    tabs.map(([k, lbl]) => '<button class="mini-btn ' + (curSub === k ? 'primary' : '') + '" onclick="' + setSubJs(k) + '">' + lbl + '</button>').join('') +
    '</div>';

  let body = '';

  if (curSub === 'table') {
    if (isCup) {
      if (!cup) body = '<p class="mini">Турнир не найден.</p>';
      else {
        const regHtml = typeof regulations === 'function' ? regulations(cup) : '';
        const stagesHtml = cup.stages?.length
          ? cup.stages.map((arr, k) => '<div class="line"><label>' + escapeText(cup.stageNames?.[k] || ('Раунд ' + (k + 1))) + '</label>' +
              arr.map(x => '<div class="mini ' + (x.includes(mine().name) || x.includes('Россия') ? 'green' : '') + '" style="padding:2px 0">' + escapeText(x) + '</div>').join('') + '</div>').join('')
          : '<p class="mini">Турнир стартует в окне <b>тура ' + cup.startWeek + '</b>. Участников: ' + (cup.participants?.length || 0) + '.</p>';
        body = regHtml + stagesHtml;
      }
    } else {
      body = typeof leagueTable === 'function' ? leagueTable(lgIdx, false) : '<p class="mini">Таблица недоступна.</p>';
    }
  } else if (curSub === 'matches') {
    const matches = v30GetTournamentMatches(type, id);
    if (!matches.length) {
      body = '<p class="mini">Сыгранных матчей в этом турнире пока нет.</p>';
    } else {
      const rounds = [...new Set(matches.map(m => String(m.r)))];
      const activeR = (v30TournRound !== 'all' && rounds.includes(String(v30TournRound))) ? String(v30TournRound) : 'all';
      const rSel = '<div class="row wrap" style="gap:6px;margin-bottom:8px"><small>Раунд / Тур:</small>' +
        '<select onchange="v30TournRound=this.value;render()">' +
        '<option value="all"' + (activeR === 'all' ? ' selected' : '') + '>Все (' + matches.length + ' матчей)</option>' +
        rounds.map(r => '<option value="' + escapeText(r) + '"' + (activeR === r ? ' selected' : '') + '>' + (isCup ? escapeText(r) : ('Тур ' + escapeText(r))) + '</option>').join('') +
        '</select></div>';
      const shown = matches.map((m, idx) => ({ m, idx }))
        .filter(x => activeR === 'all' || String(x.m.r) === activeR)
        .slice(-60).reverse();
      body = rSel + '<div class="v30-mlist">' + shown.map(({ m, idx }) => {
        const nA = typeof m.a === 'number' && typeof titleOf === 'function' ? titleOf(m.a) : String(m.a);
        const nB = typeof m.b === 'number' && typeof titleOf === 'function' ? titleOf(m.b) : String(m.b);
        const isOwn = m.a === s.id || m.b === s.id || nA === mine().name || nB === mine().name;
        const rTxt = typeof m.r === 'number' ? ('Тур ' + m.r) : String(m.r);
        const scTxt = (m.g && m.g.length) ? ' • ' + m.g.slice(0, 3).map(g => g[2] + ' ' + g[1] + '′').join(', ') : '';
        return '<div class="brow ' + (isOwn ? 'playing' : '') + '" style="cursor:pointer" onclick="v30OpenMatchReport(\'' + type + '\',' + JSON.stringify(id) + ',' + idx + ')">' +
          '<div><small>' + escapeText(rTxt) + '</small> <b>' + escapeText(nA) + ' ' + m.x + ' : ' + m.y + ' ' + escapeText(nB) + '</b>' + (m.p ? ' <small class="green">(пен. ' + escapeText(m.p) + ')</small>' : '') +
          '<small style="display:block;opacity:.75">' + escapeText(scTxt.replace(/^ • /, '')) + '</small></div>' +
          '<button class="mini-btn">Протокол</button></div>';
      }).join('') + '</div>';
    }
  } else if (curSub === 'scorers') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'scorers') : v30GetLeagueLeaderboard(lgIdx, 'scorers');
    body = list.length ? tbl(
      isCup ? '#|Игрок|Клуб|Голы|Пасы' : '#|Игрок|Клуб|М|Голы|Г/М|xG',
      rowsHtml(list.map((x, i) => {
        const link = (!isCup && x.uid) ? '<a href="#" onclick="event.preventDefault();playerModal(' + x.clubId + ',' + x.uid + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        if (isCup) return (i + 1) + '|' + link + '|' + escapeText(x.club) + '|<b>' + x.goals + '</b>|' + x.assists;
        const gpm = x.apps ? (x.goals / x.apps).toFixed(2) : '0.00';
        return (i + 1) + '|' + link + '|' + escapeText(x.club) + '|' + x.apps + '|<b>' + x.goals + '</b>|' + gpm + '|' + x.xg.toFixed(2);
      }))
    ) : '<p class="mini">Данных по бомбардирам пока нет.</p>';
  } else if (curSub === 'assists') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'assists') : v30GetLeagueLeaderboard(lgIdx, 'assists');
    body = list.length ? tbl(
      isCup ? '#|Игрок|Клуб|Пасы|Голы' : '#|Игрок|Клуб|М|Пасы|Ключ. пасы',
      rowsHtml(list.map((x, i) => {
        const link = (!isCup && x.uid) ? '<a href="#" onclick="event.preventDefault();playerModal(' + x.clubId + ',' + x.uid + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        return isCup
          ? (i + 1) + '|' + link + '|' + escapeText(x.club) + '|<b>' + x.assists + '</b>|' + x.goals
          : (i + 1) + '|' + link + '|' + escapeText(x.club) + '|' + x.apps + '|<b>' + x.assists + '</b>|' + x.kp;
      }))
    ) : '<p class="mini">Данных по ассистентам пока нет.</p>';
  } else if (curSub === 'ga') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'ga') : v30GetLeagueLeaderboard(lgIdx, 'ga');
    body = list.length ? tbl(
      '#|Игрок|Клуб|Голы|Пасы|Г+П',
      rowsHtml(list.map((x, i) => {
        const link = (!isCup && x.uid) ? '<a href="#" onclick="event.preventDefault();playerModal(' + x.clubId + ',' + x.uid + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        return (i + 1) + '|' + link + '|' + escapeText(x.club) + '|' + x.goals + '|' + x.assists + '|<b>' + x.ga + '</b>';
      }))
    ) : '<p class="mini">Данных по системе «Гол+Пас» пока нет.</p>';
  } else if (curSub === 'gk') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'gk') : v30GetLeagueLeaderboard(lgIdx, 'gk');
    body = list.length ? tbl(
      isCup ? '#|Вратарь|Клуб|Матчи|Сухие|Пропущено' : '#|Вратарь|Клуб|Сухие|Сейвы|Пропущено',
      rowsHtml(list.map((x, i) => {
        const link = (!isCup && x.uid) ? '<a href="#" onclick="event.preventDefault();playerModal(' + x.clubId + ',' + x.uid + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        return isCup
          ? (i + 1) + '|' + link + '|' + escapeText(x.club) + '|' + x.apps + '|<b>' + x.cs + '</b>|' + x.conceded
          : (i + 1) + '|' + link + '|' + escapeText(x.club) + '|<b>' + x.cs + '</b>|' + x.saves + '|' + x.conceded;
      }))
    ) : '<p class="mini">Данных по вратарям пока нет.</p>';
  } else if (curSub === 'cards') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'cards') : v30GetLeagueLeaderboard(lgIdx, 'cards');
    body = list.length ? tbl(
      '#|Игрок|Клуб|🟨 Жёлтые|🟥 Красные',
      rowsHtml(list.map((x, i) => {
        const link = (!isCup && x.uid) ? '<a href="#" onclick="event.preventDefault();playerModal(' + x.clubId + ',' + x.uid + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        return (i + 1) + '|' + link + '|' + escapeText(x.club) + '|' + x.yc + '|<b>' + x.rc + '</b>';
      }))
    ) : '<p class="mini">Данных по карточкам пока нет.</p>';
  } else if (curSub === 'teams') {
    const list = isCup ? v30GetCupLeaderboard(cup, 'teams') : v30GetLeagueLeaderboard(lgIdx, 'teams');
    body = list.length ? tbl(
      isCup ? '#|Команда|И|В-Н-П|Мячи|РМ|Сухие|Форма' : '#|Команда|И|Мячи|РМ|xGF/xGA|Уд/м|Сухие|Форма|Реп.',
      rowsHtml(list.map(x => {
        const nm = (typeof x.id === 'number') ? '<a href="#" onclick="event.preventDefault();clubModal(' + x.id + ')">' + escapeText(x.name) + '</a>' : escapeText(x.name);
        return isCup
          ? x.pos + '|' + nm + '|' + x.played + '|' + x.w + '-' + x.d + '-' + x.l + '|' + x.gf + ':' + x.ga + '|' + (x.gd > 0 ? '+' : '') + x.gd + '|' + x.cs + '|' + _v30FormBadges(x.form)
          : x.pos + '|' + nm + '|' + x.played + '|' + x.gf + ':' + x.ga + '|' + (x.gd > 0 ? '+' : '') + x.gd + '|' + x.xgf + '/' + x.xga + '|' + x.avgShots + '|' + x.cs + '|' + _v30FormBadges(x.form) + '|' + x.rep;
      }))
    ) : '<p class="mini">Командная статистика появится после первых матчей.</p>';
  } else if (curSub === 'archive') {
    const arch = s.tournArchive || [];
    const hof = (s.hallOfFame || []).filter(h => isCup && cup ? h.title === cup.title : true);
    const rows = [];
    for (const a of arch) {
      if (isCup && cup && a.cups?.[cup.id]) {
        rows.push(a.year + '|<b>' + escapeText(a.cups[cup.id].win) + '</b>|' + escapeText(a.cups[cup.id].scorer));
      } else if (!isCup && a.leagues?.[lgIdx]) {
        const l = a.leagues[lgIdx];
        rows.push(a.year + '|<b>' + escapeText(l.champ) + '</b> (' + l.pts + ' оч.)|' + escapeText(l.scorer));
      }
    }
    if (!rows.length && isCup && hof.length) {
      for (const h of hof) rows.push(h.year + '|<b>' + escapeText(h.winner) + '</b>|—');
    }
    if (!rows.length && !isCup && Array.isArray(s.past) && s.past.length && lgIdx === league(s.id)) {
      for (const p of s.past) rows.push(p.year + '|<b>' + escapeText(p.league || '—') + '</b>|' + escapeText(p.awards?.scorer || '—'));
    }
    body = rows.length
      ? tbl('Сезон|Победитель|Лучший бомбардир', rowsHtml(rows))
      : '<p class="mini">Архив победителей этого турнира начнёт заполняться после завершения первого сезона.</p>';
  }

  return subNav + body;
}

function v30StatsExplorerBox() {
  const leagueCount = typeof L !== 'undefined' ? L.length : 29;
  const cupList = Array.isArray(s.cups) ? s.cups : [];
  if (v30TournType === 'cup' && !cupList.some(c => c.id === v30TournSel)) {
    v30TournSel = cupList[0]?.id || 'ucl';
  }
  if (v30TournType === 'league' && (typeof v30TournSel !== 'number' || v30TournSel < 0 || v30TournSel >= leagueCount)) {
    v30TournSel = league(s.id);
  }
  const typeToggle = '<div class="row wrap" style="gap:6px;margin-bottom:8px">' +
    '<button class="mini-btn ' + (v30TournType === 'league' ? 'primary' : '') + '" onclick="v30TournType=\'league\';v30TournSel=league(s.id);v30TournRound=\'all\';render()">Лиги (' + leagueCount + ')</button>' +
    '<button class="mini-btn ' + (v30TournType === 'cup' ? 'primary' : '') + '" onclick="v30TournType=\'cup\';v30TournSel=(s.cups[0]?.id||\'ucl\');v30TournRound=\'all\';render()">Кубки и еврокубки (' + cupList.length + ')</button>' +
    (v30TournType === 'league'
      ? '<select aria-label="Турнир" onchange="v30TournSel=+this.value;v30TournRound=\'all\';render()">' +
        L.map((nm, i) => '<option value="' + i + '"' + (v30TournSel === i ? ' selected' : '') + '>' + escapeText(nm) + (typeof activeLeague === 'function' && !activeLeague(i) ? ' (неакт.)' : '') + '</option>').join('') +
        '</select>'
      : '<select aria-label="Кубок" onchange="v30TournSel=this.value;v30TournRound=\'all\';render()">' +
        cupList.map(c => '<option value="' + escapeText(c.id) + '"' + (v30TournSel === c.id ? ' selected' : '') + '>' + escapeText(c.title) + (c.done && c.win ? ' · 🏆 ' + escapeText(c.win) : '') + '</option>').join('') +
        '</select>') +
    '</div>';

  return box('Полный обозреватель турниров и статистики', typeToggle + v30RenderTournamentExplorer(v30TournType, v30TournSel));
}
