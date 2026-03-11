/* ═══════════════════════════════════════════
   STUDYFORGE — app.js
   ═══════════════════════════════════════════ */

'use strict';

// ─── Storage keys ───
const K = {
  name:     'sf3_name',
  sessions: 'sf3_sessions',
  earnings: 'sf3_earnings',
  pomos:    'sf3_pomos',
  goals:    'sf3_goals',
  note:     'sf3_note_',
  ls:       'sf3_ls',
  decks:    'sf3_decks',
  plans:    'sf3_plans',
};

// ─── App state ───
let S = {
  name:     '',
  sessions: [],
  earnings: 0,
  pomos:    0,
  goals:    [],
  decks:    [],   // [{ id, name, color, cards:[{id,q,a,mastered}] }]
  plans:    [],   // [{ id, subject, topic, date, dur, priority, done }]
};

let todayPomos = 0;
let selMood    = '🙂';

// ─── Timer state ───
let tInt = null, tRunning = false, tMode = 25, tLeft = 25 * 60;

// ─── Flashcard study state ───
let activeDeckId  = null;
let studyQueue    = [];
let studyIdx      = 0;
let studyCorrect  = 0;
let cardFlipped   = false;
let deckColor     = '#F0A500';

// ─── Planner state ───
let selPriority = 'low';

// ─── Ambient state ───
let ambCtx  = null;
let ambNode = null;
let ambSrc  = null;
let ambActive = null;

// ─── Subject metadata ───
const SUB_COLOR = { html:'#22C55E', css:'#F0A500', javascript:'#F59E0B', python:'#00C9A7', react:'#3B82F6', nodejs:'#86EFAC', database:'#A855F7', client:'#10B981', focus:'#F0A500', other:'#7c7c8a' };
const SUB_LABEL = { html:'HTML', css:'CSS', javascript:'JavaScript', python:'Python', react:'React', nodejs:'Node.js', database:'Database', client:'Client Work', focus:'Focus Session', other:'Other' };

const QUOTES = [
  { t:'The expert in anything was once a beginner.', a:'Helen Hayes' },
  { t:'An investment in knowledge pays the best interest.', a:'Benjamin Franklin' },
  { t:'The beautiful thing about learning is that no one can take it away from you.', a:'B.B. King' },
  { t:'Live as if you were to die tomorrow. Learn as if you were to live forever.', a:'Mahatma Gandhi' },
  { t:'Every master was once a disaster.', a:'T. Harv Eker' },
  { t:"Don't let what you cannot do interfere with what you can do.", a:'John Wooden' },
  { t:'Small daily improvements lead to stunning results.', a:'Robin Sharma' },
  { t:'The secret of getting ahead is getting started.', a:'Mark Twain' },
  { t:'Progress is progress, no matter how small.', a:'Unknown' },
  { t:'Consistency is the key to achieving and maintaining momentum.', a:'Darren Hardy' },
  { t:'It does not matter how slowly you go as long as you do not stop.', a:'Confucius' },
  { t:'Success is the sum of small efforts, repeated day in and day out.', a:'Robert Collier' },
];

// ─── Achievements definition ───
const ACHIEVEMENTS = [
  { id:'first_session',   icon:'🌱', name:'First Step',     desc:'Log your first session',          check: ()=> S.sessions.length >= 1 },
  { id:'ten_sessions',    icon:'📚', name:'Bookworm',        desc:'Log 10 sessions',                 check: ()=> S.sessions.length >= 10 },
  { id:'fifty_sessions',  icon:'🎓', name:'Scholar',         desc:'Log 50 sessions',                 check: ()=> S.sessions.length >= 50 },
  { id:'streak_3',        icon:'🔥', name:'On Fire',         desc:'3-day streak',                    check: ()=> calcStreak() >= 3 },
  { id:'streak_7',        icon:'⚡', name:'Week Warrior',    desc:'7-day streak',                    check: ()=> calcStreak() >= 7 },
  { id:'streak_30',       icon:'💎', name:'Diamond Mind',    desc:'30-day streak',                   check: ()=> calcStreak() >= 30 },
  { id:'five_hours',      icon:'⏱️', name:'Five Hours',       desc:'Study 5 hours total',             check: ()=> S.sessions.reduce((a,s)=>a+s.duration,0) >= 300 },
  { id:'twenty_hours',    icon:'🕐', name:'Night Owl',        desc:'Study 20 hours total',            check: ()=> S.sessions.reduce((a,s)=>a+s.duration,0) >= 1200 },
  { id:'hundred_hours',   icon:'🏆', name:'Century Club',    desc:'Study 100 hours total',           check: ()=> S.sessions.reduce((a,s)=>a+s.duration,0) >= 6000 },
  { id:'first_pomo',      icon:'🍅', name:'Pomodoro Start',  desc:'Complete your first focus timer', check: ()=> S.pomos >= 1 },
  { id:'ten_pomos',       icon:'🚀', name:'Focus Machine',   desc:'Complete 10 focus sessions',      check: ()=> S.pomos >= 10 },
  { id:'first_income',    icon:'💰', name:'First Earning',   desc:'Log your first income',           check: ()=> S.earnings > 0 },
  { id:'first_goal',      icon:'🎯', name:'Goal Setter',     desc:'Add your first goal',             check: ()=> S.goals.length >= 1 },
  { id:'goal_done',       icon:'✅', name:'Goal Getter',     desc:'Complete a goal',                 check: ()=> S.goals.some(g=>g.done) },
  { id:'five_subjects',   icon:'🌈', name:'Polymath',        desc:'Study 5 different subjects',      check: ()=> new Set(S.sessions.map(s=>s.subject)).size >= 5 },
  { id:'first_deck',      icon:'🃏', name:'Card Creator',    desc:'Create your first flashcard deck',check: ()=> S.decks.length >= 1 },
  { id:'twenty_cards',    icon:'🧠', name:'Card Shark',      desc:'Add 20 flashcards',               check: ()=> S.decks.reduce((a,d)=>a+d.cards.length,0) >= 20 },
  { id:'first_plan',      icon:'📅', name:'Planner',         desc:'Schedule your first session',     check: ()=> S.plans.length >= 1 },
];

/* ═══════════════════════════════════════════
   INIT
   ═══════════════════════════════════════════ */
function init() {
  S.name = localStorage.getItem(K.name) || '';
  if (!S.name) {
    document.getElementById('setupOverlay').style.display = 'flex';
    return;
  }
  document.getElementById('setupOverlay').style.display = 'none';
  loadData();
  showLoader();
}

function loadData() {
  S.sessions = JSON.parse(localStorage.getItem(K.sessions) || '[]');
  S.earnings = parseFloat(localStorage.getItem(K.earnings) || '0');
  S.pomos    = parseInt(localStorage.getItem(K.pomos)    || '0');
  S.goals    = JSON.parse(localStorage.getItem(K.goals)  || '[]');
  S.decks    = JSON.parse(localStorage.getItem(K.decks)  || '[]');
  S.plans    = JSON.parse(localStorage.getItem(K.plans)  || '[]');
  todayPomos = parseInt(localStorage.getItem(K.pomos + '_today_' + today()) || '0');
}

function save() {
  localStorage.setItem(K.sessions, JSON.stringify(S.sessions));
  localStorage.setItem(K.earnings, S.earnings);
  localStorage.setItem(K.pomos,    S.pomos);
  localStorage.setItem(K.goals,    JSON.stringify(S.goals));
  localStorage.setItem(K.decks,    JSON.stringify(S.decks));
  localStorage.setItem(K.plans,    JSON.stringify(S.plans));
}

/* ═══════════════════════════════════════════
   SETUP
   ═══════════════════════════════════════════ */
document.getElementById('setupName').addEventListener('keydown', e => { if (e.key === 'Enter') submitSetup(); });
document.getElementById('setupBtn').addEventListener('click', submitSetup);

function submitSetup() {
  const name = document.getElementById('setupName').value.trim();
  if (!name) { document.getElementById('setupName').focus(); return; }
  localStorage.setItem(K.name, name);
  S.name = name;
  const ov = document.getElementById('setupOverlay');
  ov.style.transition = 'opacity 0.5s';
  ov.style.opacity = '0';
  setTimeout(() => { ov.style.display = 'none'; loadData(); showLoader(); }, 500);
}

/* ═══════════════════════════════════════════
   LOADING
   ═══════════════════════════════════════════ */
function showLoader() {
  const ls = document.getElementById('loadingScreen');
  ls.style.display = 'flex';
  buildLoadCells();
  setTimeout(() => animTitle(),    600);
  setTimeout(() => showWelcome(),  4000);
  setTimeout(() => showBar(),      5300);
  setTimeout(() => doneLoading(),  9600);
}

function buildLoadCells() {
  const c = document.getElementById('loadHeatmap'); c.innerHTML = '';
  for (let i = 27; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const mins = S.sessions.filter(s => s.date === ds).reduce((a, s) => a + s.duration, 0);
    let lv = 0; if (mins > 0) lv = 1; if (mins >= 30) lv = 2; if (mins >= 60) lv = 3; if (mins >= 120) lv = 4;
    const cell = document.createElement('div');
    cell.className = `load-cell lv${lv}`;
    c.appendChild(cell);
    setTimeout(() => cell.classList.add('vis'), (27 - i) * 75 + 100);
  }
}

function animTitle() {
  const el = document.getElementById('loadTitle'); el.innerHTML = '';
  [...'StudyForge'].forEach((ch, i) => {
    const s = document.createElement('span'); s.className = 'load-char'; s.textContent = ch;
    el.appendChild(s);
    setTimeout(() => s.classList.add('in'), i * 110);
  });
}

function showWelcome() {
  const w = document.getElementById('loadWelcome');
  w.textContent = `Welcome back, ${S.name} ✦`;
  w.classList.add('show');
}

function showBar() {
  const wrap = document.getElementById('loadBarWrap');
  const bar  = document.getElementById('loadBar');
  const st   = document.getElementById('loadStatus');
  wrap.classList.add('show'); st.classList.add('show');
  setTimeout(() => bar.classList.add('fill'), 60);
  ['Loading sessions...', 'Building heatmap...', 'Checking achievements...', 'Almost ready ✓']
    .forEach((m, i) => setTimeout(() => { st.textContent = m; }, i * 1100));
}

function doneLoading() {
  const ls = document.getElementById('loadingScreen');
  ls.classList.add('fade-out');
  setTimeout(() => {
    ls.style.display = 'none';
    bootApp();
    document.getElementById('app').classList.add('visible');
  }, 900);
}

/* ═══════════════════════════════════════════
   APP BOOT
   ═══════════════════════════════════════════ */
function bootApp() {
  document.getElementById('lDate').valueAsDate  = new Date();
  document.getElementById('planDate').valueAsDate = new Date();
  document.getElementById('uName').textContent  = S.name;
  document.getElementById('hdrDate').textContent = new Date().toLocaleDateString('en-US', { month:'short', day:'numeric' });
  const note = localStorage.getItem(K.note + today()) || '';
  document.getElementById('dailyNote').value = note;

  setQuote();
  bindEvents();
  renderAll();
  updateTimerDisplay();
  updateTimerBadge();
}

/* ═══════════════════════════════════════════
   EVENT BINDING
   ═══════════════════════════════════════════ */
function bindEvents() {
  // Nav
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => navTo(btn.dataset.page));
  });

  // Top bar
  document.getElementById('btnExport').addEventListener('click', () => openModal('exportModal'));
  document.getElementById('btnReport').addEventListener('click', () => openModal('reportModal'));

  // Modal closes
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-bg').forEach(bg => {
    bg.addEventListener('click', e => { if (e.target === bg) bg.classList.remove('open'); });
  });

  // Export
  document.getElementById('expJSON').addEventListener('click',       exportJSON);
  document.getElementById('expCSV').addEventListener('click',        exportCSV);
  document.getElementById('expImportBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change',  importJSON);
  document.getElementById('expPrint').addEventListener('click',      printReport);

  // Timer modes
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn, parseInt(btn.dataset.mins)));
  });
  document.getElementById('tPlay').addEventListener('click',  toggleTimer);
  document.getElementById('tReset').addEventListener('click', resetTimer);
  document.getElementById('tSkip').addEventListener('click',  skipTimer);

  // Ambient
  document.querySelectorAll('.amb-btn[data-sound]').forEach(btn => {
    btn.addEventListener('click', () => playAmbient(btn.dataset.sound, btn));
  });
  document.getElementById('ambStop').addEventListener('click', stopAmbient);

  // Log session
  document.getElementById('btnLogSession').addEventListener('click', logSession);
  document.querySelectorAll('.mood-b').forEach(btn => {
    btn.addEventListener('click', () => pickMood(btn));
  });

  // Income
  document.getElementById('btnAddIncome').addEventListener('click', addIncome);
  document.getElementById('incomeInp').addEventListener('keydown', e => { if (e.key === 'Enter') addIncome(); });

  // Daily note
  document.getElementById('btnSaveNote').addEventListener('click', saveNote);

  // Flashcards
  document.getElementById('btnNewDeck').addEventListener('click', showNewDeckForm);
  document.getElementById('btnCancelDeck').addEventListener('click', hideNewDeckForm);
  document.getElementById('btnCreateDeck').addEventListener('click', createDeck);
  document.getElementById('deckNameInp').addEventListener('keydown', e => { if (e.key === 'Enter') createDeck(); });
  document.querySelectorAll('.cp-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.cp-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      deckColor = btn.dataset.color;
    });
  });
  document.getElementById('btnExitStudy').addEventListener('click', exitStudy);
  document.getElementById('flipScene').addEventListener('click',   flipCard);
  document.getElementById('rateYes').addEventListener('click',     () => rateCard(true));
  document.getElementById('rateNo').addEventListener('click',      () => rateCard(false));
  document.getElementById('btnAddCard').addEventListener('click',  addCard);
  document.getElementById('btnRestartStudy').addEventListener('click', restartStudy);

  // Planner
  document.getElementById('btnAddPlan').addEventListener('click', addPlan);
  document.querySelectorAll('.pri-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.pri-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selPriority = btn.dataset.pri;
    });
  });

  // Goals
  document.getElementById('btnAddGoal').addEventListener('click', addGoal);
  document.getElementById('goalInp').addEventListener('keydown', e => { if (e.key === 'Enter') addGoal(); });
  document.getElementById('compToggle').addEventListener('click', toggleCompleted);
}

/* ═══════════════════════════════════════════
   NAVIGATION
   ═══════════════════════════════════════════ */
function navTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(pageId).classList.add('active');
  document.querySelector(`.nav-btn[data-page="${pageId}"]`).classList.add('active');
  // Refresh data when visiting pages
  if (pageId === 'pageAchieve') { renderAchievements(); renderGoals(); }
  if (pageId === 'pagePlan')    renderPlans();
  if (pageId === 'pageFlash')   renderDeckList();
}

/* ═══════════════════════════════════════════
   RENDER ALL
   ═══════════════════════════════════════════ */
function renderAll() {
  updateStats();
  renderSessions();
  renderHeatmap();
  renderGoals();
  renderBreakdown();
  updateQuickStats();
  renderAchievements();
  renderDeckList();
  renderPlans();
}

/* ═══════════════════════════════════════════
   STATS
   ═══════════════════════════════════════════ */
function updateStats() {
  const totalMins = S.sessions.reduce((a, s) => a + s.duration, 0);
  countUp('sHours', Math.floor(totalMins / 60));
  const streak = calcStreak();
  countUp('sStreak', streak);
  const wStart = new Date(); wStart.setDate(wStart.getDate() - 7);
  countUp('sWeekly', S.sessions.filter(s => new Date(s.date) >= wStart).length);
  document.getElementById('sIncome').textContent = '$' + S.earnings.toFixed(0);
  const todMins = S.sessions.filter(s => s.date === today()).reduce((a, s) => a + s.duration, 0);
  document.getElementById('todayMin').textContent = `${todMins}m today`;
  document.getElementById('dailyFill').style.width = Math.min((todMins / 120) * 100, 100) + '%';
  document.getElementById('streakPill').textContent = streak + ' day streak';
  const sub = document.getElementById('streakSub');
  sub.textContent = streak === 0 ? 'Start today!' : streak === 1 ? 'day — keep going!' : 'days in a row 🔥';
}

function calcStreak() {
  if (!S.sessions.length) return 0;
  const dates = [...new Set(S.sessions.map(s => s.date))].sort().reverse();
  const t = today(), y = dateOff(-1);
  if (dates[0] !== t && dates[0] !== y) return 0;
  let st = 1;
  for (let i = 1; i < dates.length; i++) {
    const diff = (new Date(dates[i - 1]) - new Date(dates[i])) / 86400000;
    if (Math.round(diff) === 1) st++;
    else break;
  }
  const prev = parseInt(localStorage.getItem(K.ls) || '0');
  if (st > prev) localStorage.setItem(K.ls, st);
  return st;
}

function updateQuickStats() {
  const n = S.sessions.length;
  const totalMins = S.sessions.reduce((a, s) => a + s.duration, 0);
  document.getElementById('qsTotal').textContent = n;
  document.getElementById('qsAvg').textContent   = n ? Math.round(totalMins / n) + 'm' : '—';
  const byDate = {};
  S.sessions.forEach(s => { byDate[s.date] = (byDate[s.date] || 0) + s.duration; });
  const best = Object.entries(byDate).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('qsBest').textContent   = best ? `${best[1]}m` : '—';
  document.getElementById('qsStreak').textContent = (localStorage.getItem(K.ls) || '0') + ' days';
  document.getElementById('qsPomos').textContent  = S.pomos;
}

function countUp(id, target) {
  const el = document.getElementById(id); if (!el) return;
  const start = parseInt(el.textContent) || 0;
  if (start === target) return;
  let count = 0; const step = (target - start) / 20;
  const t = setInterval(() => {
    count++;
    el.textContent = Math.round(start + step * count);
    if (count >= 20) { el.textContent = target; clearInterval(t); }
  }, 28);
}

/* ═══════════════════════════════════════════
   LOG SESSION
   ═══════════════════════════════════════════ */
function logSession() {
  const sub   = document.getElementById('lSubject').value;
  const topic = document.getElementById('lTopic').value.trim();
  const dur   = parseInt(document.getElementById('lDur').value);
  const date  = document.getElementById('lDate').value;
  const notes = document.getElementById('lNotes').value.trim();
  if (!sub)   { toast('Choose a subject', 'Select a subject first', 'a'); return; }
  if (!dur || dur < 1) { toast('Duration missing', 'Enter how many minutes', 'a'); return; }
  if (!date)  { toast('Date missing', 'Pick a date', 'a'); return; }
  const sess = { id: Date.now(), subject: sub, topic: topic || (SUB_LABEL[sub] || 'Study'), duration: dur, date, notes, mood: selMood };
  S.sessions.unshift(sess); save(); renderAll();
  document.getElementById('lSubject').value = '';
  document.getElementById('lTopic').value   = '';
  document.getElementById('lDur').value     = '';
  document.getElementById('lNotes').value   = '';
  document.getElementById('lDate').valueAsDate = new Date();
  pickMood(document.querySelector('.mood-b[data-mood="🙂"]'));
  toast('Session logged! 🎉', `${dur}m of ${topic || SUB_LABEL[sub] || sub}`, 's');
  checkStreakMilestone();
  checkNewAchievements();
}

function renderSessions() {
  const list = document.getElementById('sessList');
  document.getElementById('sessBadge').textContent = S.sessions.length + ' total';
  if (!S.sessions.length) {
    list.innerHTML = '<div class="empty"><div class="empty-i">📖</div><div class="empty-t">No sessions yet. Start tracking!</div></div>';
    return;
  }
  list.innerHTML = S.sessions.slice(0, 12).map(s => {
    const c = SUB_COLOR[s.subject] || 'var(--text2)';
    return `<div class="sess-item">
      <div class="sess-dot" style="background:${c}"></div>
      <div class="sess-body">
        <div class="sess-name">${esc(s.topic)}</div>
        <div class="sess-meta"><span>${fmtDate(s.date)}</span>${s.mood ? `<span>${s.mood}</span>` : ''}</div>
        ${s.notes ? `<div class="sess-note">${esc(s.notes)}</div>` : ''}
      </div>
      <div class="sess-dur">${s.duration}m</div>
    </div>`;
  }).join('');
}

/* ═══════════════════════════════════════════
   HEATMAP
   ═══════════════════════════════════════════ */
function renderHeatmap() {
  const g = document.getElementById('hmGrid'); g.innerHTML = '';
  for (let i = 27; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const mins = S.sessions.filter(s => s.date === ds).reduce((a, s) => a + s.duration, 0);
    let lv = 0; if (mins > 0) lv = 1; if (mins >= 30) lv = 2; if (mins >= 60) lv = 3; if (mins >= 120) lv = 4;
    const c = document.createElement('div');
    c.className = `hm-cell h${lv}`;
    c.title = `${ds}: ${mins ? mins + ' min' : 'No activity'}`;
    g.appendChild(c);
  }
}

/* ═══════════════════════════════════════════
   BREAKDOWN
   ═══════════════════════════════════════════ */
function renderBreakdown() {
  const el = document.getElementById('breakdown');
  if (!S.sessions.length) { el.innerHTML = '<div class="empty"><div class="empty-t">Log sessions to see breakdown.</div></div>'; return; }
  const map = {}, total = S.sessions.reduce((a, s) => a + s.duration, 0);
  S.sessions.forEach(s => { map[s.subject] = (map[s.subject] || 0) + s.duration; });
  el.innerHTML = Object.entries(map).sort((a, b) => b[1] - a[1]).map(([sub, mins]) => {
    const pct = Math.round(mins / total * 100), c = SUB_COLOR[sub] || '#888';
    const h = Math.floor(mins / 60), m2 = mins % 60;
    return `<div class="bkdn-row">
      <div class="bkdn-hdr"><span class="bkdn-name">${SUB_LABEL[sub] || sub}</span><span class="bkdn-val" style="color:${c}">${h ? h + 'h ' : ''}${m2}m</span></div>
      <div class="bkdn-bar"><div class="bkdn-fill" style="width:${pct}%;background:${c}"></div></div>
    </div>`;
  }).join('');
}

/* ═══════════════════════════════════════════
   GOALS
   ═══════════════════════════════════════════ */
function addGoal() {
  const inp  = document.getElementById('goalInp');
  const text = inp.value.trim();
  if (!text) { inp.focus(); return; }
  S.goals.push({ id: Date.now(), text, done: false, added: today(), doneDate: null });
  save(); renderGoals(); inp.value = '';
  toast('Goal added!', text, 'i');
  checkNewAchievements();
}

function toggleGoal(id) {
  const g = S.goals.find(x => x.id === id); if (!g) return;
  g.done = !g.done; g.doneDate = g.done ? today() : null;
  save();
  if (g.done) { toast('Goal done! 🎉', g.text, 's'); fireConfetti(); checkNewAchievements(); }
  renderGoals();
}

function delGoal(id) {
  S.goals = S.goals.filter(x => x.id !== id); save(); renderGoals();
}

function renderGoals() {
  const active = S.goals.filter(g => !g.done);
  const done   = S.goals.filter(g =>  g.done);
  document.getElementById('goalBadge').textContent  = `${done.length}/${S.goals.length}`;
  document.getElementById('compBadge').textContent  = done.length;
  const aEl = document.getElementById('activeGoals');
  if (!active.length) {
    aEl.innerHTML = '<div class="empty" style="padding:0.75rem;"><div class="empty-i">✅</div><div class="empty-t">All done! Add new goals.</div></div>';
  } else {
    aEl.innerHTML = active.map(g => `
      <div class="goal-item" onclick="toggleGoal(${g.id})">
        <div class="gcheck"></div>
        <span class="gtxt">${esc(g.text)}</span>
        <button class="gdel" onclick="event.stopPropagation();delGoal(${g.id})">✕</button>
      </div>`).join('');
  }
  const cToggle = document.getElementById('compToggle');
  cToggle.style.display = done.length ? 'flex' : 'none';
  document.getElementById('completedGoals').innerHTML = done.map(g => `
    <div class="goal-item gdone" onclick="toggleGoal(${g.id})">
      <div class="gcheck">✓</div>
      <span class="gtxt">${esc(g.text)}</span>
      <button class="gdel" onclick="event.stopPropagation();delGoal(${g.id})">✕</button>
    </div>`).join('');
}

let compOpen = false;
function toggleCompleted() {
  compOpen = !compOpen;
  document.getElementById('completedSection').style.display = compOpen ? 'block' : 'none';
  document.getElementById('compToggleText').textContent = (compOpen ? '▴' : '▾') + ' Completed Goals';
}

/* ═══════════════════════════════════════════
   MOOD
   ═══════════════════════════════════════════ */
function pickMood(btn) {
  document.querySelectorAll('.mood-b').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selMood = btn.dataset.mood;
}

/* ═══════════════════════════════════════════
   TIMER
   ═══════════════════════════════════════════ */
function setMode(btn, mins) {
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  tMode = mins; tLeft = mins * 60;
  if (tRunning) pauseTimer();
  updateTimerDisplay();
}

function updateTimerDisplay() {
  const m = Math.floor(tLeft / 60), s = tLeft % 60;
  document.getElementById('tClock').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function toggleTimer() { tRunning ? pauseTimer() : startTimer(); }

function startTimer() {
  tRunning = true;
  const btn = document.getElementById('tPlay');
  btn.textContent = '⏸'; btn.classList.add('running');
  document.getElementById('tClock').classList.add('running');
  document.getElementById('tSub').textContent = '— focusing... —';
  tInt = setInterval(() => { tLeft--; updateTimerDisplay(); if (tLeft <= 0) completeTimer(); }, 1000);
}

function pauseTimer() {
  clearInterval(tInt); tRunning = false;
  const btn = document.getElementById('tPlay');
  btn.textContent = '▶'; btn.classList.remove('running');
  document.getElementById('tClock').classList.remove('running');
  document.getElementById('tSub').textContent = '— paused —';
}

function resetTimer() { pauseTimer(); tLeft = tMode * 60; updateTimerDisplay(); document.getElementById('tSub').textContent = '— ready to focus —'; }
function skipTimer()  { tRunning ? completeTimer() : resetTimer(); }

function completeTimer() {
  pauseTimer();
  S.pomos++; todayPomos++;
  localStorage.setItem(K.pomos, S.pomos);
  localStorage.setItem(K.pomos + '_today_' + today(), todayPomos);
  updateTimerBadge();
  playChime();
  const sess = { id: Date.now(), subject: 'focus', topic: `Focus Session (${tMode}min)`, duration: tMode, date: today(), notes: 'Completed via timer', mood: '🚀' };
  S.sessions.unshift(sess); save(); renderAll();
  resetTimer();
  toast('Focus complete! 🚀', `${tMode}min done · ${S.pomos} total`, 's');
  checkNewAchievements();
  if (S.pomos % 5 === 0) setTimeout(() => { fireConfetti(); toast(`${S.pomos} focus sessions! 🏆`, "Incredible focus", 'a'); }, 600);
}

function updateTimerBadge() {
  document.getElementById('pomoBadge').textContent = `${todayPomos} today`;
  document.getElementById('tToday').textContent    = todayPomos;
  document.getElementById('tTotal').textContent    = S.pomos;
  document.getElementById('qsPomos').textContent   = S.pomos;
}

function playChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [523, 659, 784, 1047].forEach((freq, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.1, ctx.currentTime + i * 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.45);
      o.start(ctx.currentTime + i * 0.15);
      o.stop(ctx.currentTime + i * 0.15 + 0.5);
    });
  } catch (e) {}
}

/* ═══════════════════════════════════════════
   AMBIENT SOUNDS  (Web Audio API — no files)
   ═══════════════════════════════════════════ */
function getAudioCtx() {
  if (!ambCtx || ambCtx.state === 'closed') {
    ambCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ambCtx.state === 'suspended') ambCtx.resume();
  return ambCtx;
}

function stopAmbient() {
  if (ambNode) { try { ambNode.stop(); } catch(e) {} ambNode = null; }
  if (ambSrc)  { try { ambSrc.stop();  } catch(e) {} ambSrc  = null; }
  ambActive = null;
  document.querySelectorAll('.amb-btn').forEach(b => b.classList.remove('amb-active'));
}

function playAmbient(type, btn) {
  stopAmbient();
  if (ambActive === type) return; // toggle off
  ambActive = type;
  document.querySelectorAll('.amb-btn').forEach(b => b.classList.remove('amb-active'));
  btn.classList.add('amb-active');

  const ctx = getAudioCtx();
  const master = ctx.createGain();
  master.gain.value = 0.18;
  master.connect(ctx.destination);

  const bufLen = ctx.sampleRate * 3;
  const buf    = ctx.createBuffer(2, bufLen, ctx.sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < bufLen; i++) {
      d[i] = (Math.random() * 2 - 1);
    }
  }

  // Filter shaping per sound
  const filters = {
    rain:  [{ type:'bandpass', freq:800,  Q:0.5 }, { type:'highpass', freq:400, Q:0.3 }],
    cafe:  [{ type:'bandpass', freq:600,  Q:0.8 }, { type:'lowpass',  freq:1200, Q:0.5 }],
    fire:  [{ type:'lowpass',  freq:300,  Q:0.4 }],
    ocean: [{ type:'lowpass',  freq:500,  Q:0.3 }, { type:'bandpass', freq:200,  Q:0.4 }],
    white: [{ type:'allpass',  freq:1000, Q:0.1 }],
  };

  const chain = filters[type] || filters.white;
  let last = master;
  const filterNodes = chain.map(f => {
    const node = ctx.createBiquadFilter();
    node.type = f.type;
    node.frequency.value = f.freq;
    node.Q.value = f.Q || 1;
    node.connect(last); last = node; return node;
  });

  // LFO for movement (ocean / rain feel)
  if (type === 'ocean' || type === 'rain') {
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = type === 'ocean' ? 0.08 : 0.3;
    lfoGain.gain.value  = type === 'ocean' ? 120  : 40;
    lfo.connect(lfoGain);
    lfoGain.connect(filterNodes[0].frequency);
    lfo.start();
  }

  // Volume LFO for cafe chatter variation
  if (type === 'cafe') {
    const vLfo = ctx.createOscillator();
    const vGain = ctx.createGain();
    vLfo.frequency.value = 0.15;
    vGain.gain.value = 0.06;
    vLfo.connect(vGain);
    vGain.connect(master.gain);
    vLfo.start();
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.connect(filterNodes[filterNodes.length - 1]);
  src.start();
  ambSrc = src;
  ambNode = master; // keep ref for stop
}

/* ═══════════════════════════════════════════
   INCOME
   ═══════════════════════════════════════════ */
function addIncome() {
  const inp = document.getElementById('incomeInp');
  const amt = parseFloat(inp.value);
  if (!amt || amt <= 0) { inp.focus(); return; }
  S.earnings += amt; save();
  document.getElementById('sIncome').textContent = '$' + S.earnings.toFixed(0);
  inp.value = '';
  toast('Income logged! 💰', `$${amt.toFixed(2)} — total: $${S.earnings.toFixed(0)}`, 's');
  checkNewAchievements();
}

/* ═══════════════════════════════════════════
   DAILY NOTE
   ═══════════════════════════════════════════ */
function saveNote() {
  localStorage.setItem(K.note + today(), document.getElementById('dailyNote').value);
  toast('Reflection saved!', 'Recorded for ' + fmtDate(today()), 'i');
}

/* ═══════════════════════════════════════════
   QUOTE
   ═══════════════════════════════════════════ */
function setQuote() {
  const q = QUOTES[new Date().getDate() % QUOTES.length];
  document.getElementById('quoteText').textContent   = `"${q.t}"`;
  document.getElementById('quoteAuthor').textContent = `— ${q.a}`;
}

/* ═══════════════════════════════════════════
   MILESTONES
   ═══════════════════════════════════════════ */
function checkStreakMilestone() {
  const s = calcStreak();
  if ([3, 7, 14, 21, 30, 60, 100].includes(s)) {
    setTimeout(() => { fireConfetti(); toast(`${s}-Day Streak! 🔥`, "You're unstoppable!", 'a'); }, 400);
  }
}

/* ═══════════════════════════════════════════
   FLASHCARDS
   ═══════════════════════════════════════════ */
function showNewDeckForm()  { document.getElementById('newDeckForm').style.display = 'block'; document.getElementById('deckListView').style.display = 'none'; }
function hideNewDeckForm()  { document.getElementById('newDeckForm').style.display = 'none';  document.getElementById('deckListView').style.display = 'block'; }

function createDeck() {
  const name = document.getElementById('deckNameInp').value.trim();
  if (!name) { document.getElementById('deckNameInp').focus(); return; }
  const deck = { id: Date.now(), name, color: deckColor, cards: [] };
  S.decks.push(deck); save();
  document.getElementById('deckNameInp').value = '';
  hideNewDeckForm();
  openDeck(deck.id);
  checkNewAchievements();
  toast('Deck created!', name, 's');
}

function renderDeckList() {
  const el = document.getElementById('deckList');
  if (!S.decks.length) {
    el.innerHTML = '<div class="empty"><div class="empty-i">🃏</div><div class="empty-t">No decks yet. Create one!</div></div>';
    return;
  }
  el.innerHTML = S.decks.map(d => {
    const mastered = d.cards.filter(c => c.mastered).length;
    return `<div class="deck-item" onclick="openDeck(${d.id})">
      <div class="deck-dot" style="background:${d.color}"></div>
      <div class="deck-body">
        <div class="deck-name">${esc(d.name)}</div>
        <div class="deck-meta">${d.cards.length} cards · ${mastered} mastered</div>
      </div>
      <button class="deck-del" onclick="event.stopPropagation();deleteDeck(${d.id})" title="Delete deck">🗑️</button>
      <span class="deck-arrow">›</span>
    </div>`;
  }).join('');
}

function deleteDeck(id) {
  if (!confirm('Delete this deck and all its cards?')) return;
  S.decks = S.decks.filter(d => d.id !== id);
  save(); renderDeckList();
  toast('Deck deleted', '', 'a');
}

function openDeck(id) {
  activeDeckId = id;
  const deck = S.decks.find(d => d.id === id);
  if (!deck) return;
  document.getElementById('deckListView').style.display = 'none';
  document.getElementById('newDeckForm').style.display  = 'none';
  document.getElementById('studyView').style.display    = 'block';
  document.getElementById('studyDeckName').textContent  = deck.name;
  renderCardList();
  startStudy();
}

function exitStudy() {
  activeDeckId = null;
  document.getElementById('studyView').style.display    = 'none';
  document.getElementById('deckListView').style.display = 'block';
  renderDeckList();
}

function addCard() {
  const q = document.getElementById('cardQInp').value.trim();
  const a = document.getElementById('cardAInp').value.trim();
  if (!q || !a) { toast('Fill both fields', 'Question and answer required', 'a'); return; }
  const deck = S.decks.find(d => d.id === activeDeckId); if (!deck) return;
  deck.cards.push({ id: Date.now(), q, a, mastered: false });
  save();
  document.getElementById('cardQInp').value = '';
  document.getElementById('cardAInp').value = '';
  renderCardList();
  startStudy(); // refresh queue
  toast('Card added!', q.substring(0, 40), 's');
  checkNewAchievements();
}

function deleteCard(cardId) {
  const deck = S.decks.find(d => d.id === activeDeckId); if (!deck) return;
  deck.cards = deck.cards.filter(c => c.id !== cardId);
  save(); renderCardList(); startStudy();
}

function renderCardList() {
  const deck = S.decks.find(d => d.id === activeDeckId);
  const el   = document.getElementById('cardListEl');
  document.getElementById('cardCountBadge').textContent = (deck ? deck.cards.length : 0) + ' cards';
  if (!deck || !deck.cards.length) {
    el.innerHTML = '<div class="empty"><div class="empty-t">No cards yet.</div></div>'; return;
  }
  el.innerHTML = deck.cards.map(c => `
    <div class="card-list-item">
      <div class="cli-body">
        <div class="cli-q">${esc(c.q)}</div>
        <div class="cli-a">→ ${esc(c.a)}</div>
      </div>
      <button class="cli-del" onclick="deleteCard(${c.id})" title="Delete">✕</button>
    </div>`).join('');
}

/* ── Study session ── */
function startStudy() {
  const deck = S.decks.find(d => d.id === activeDeckId);
  if (!deck || !deck.cards.length) {
    document.getElementById('flipScene').style.display   = 'none';
    document.getElementById('ratingBtns').style.display = 'none';
    document.getElementById('studyResult').style.display = 'none';
    document.getElementById('spFill').style.width = '0%';
    document.getElementById('spLbl').textContent = '0 / 0';
    return;
  }
  studyQueue   = [...deck.cards].sort(() => Math.random() - 0.5);
  studyIdx     = 0;
  studyCorrect = 0;
  cardFlipped  = false;
  document.getElementById('studyResult').style.display = 'none';
  document.getElementById('flipScene').style.display   = 'block';
  document.getElementById('ratingBtns').style.display  = 'none';
  showCard();
}

function showCard() {
  if (studyIdx >= studyQueue.length) { showStudyResult(); return; }
  const card = studyQueue[studyIdx];
  cardFlipped = false;
  document.getElementById('flipCard').classList.remove('flipped');
  document.getElementById('cardQ').textContent = card.q;
  document.getElementById('cardA').textContent = card.a;
  document.getElementById('ratingBtns').style.display = 'none';
  updateStudyProgress();
}

function flipCard() {
  if (studyIdx >= studyQueue.length) return;
  cardFlipped = !cardFlipped;
  document.getElementById('flipCard').classList.toggle('flipped', cardFlipped);
  if (cardFlipped) {
    document.getElementById('ratingBtns').style.display = 'flex';
  }
}

function rateCard(correct) {
  const deck = S.decks.find(d => d.id === activeDeckId);
  if (deck) {
    const card = deck.cards.find(c => c.id === studyQueue[studyIdx].id);
    if (card && correct) card.mastered = true;
    save();
  }
  if (correct) studyCorrect++;
  studyIdx++;
  showCard();
}

function updateStudyProgress() {
  const total = studyQueue.length;
  const pct   = total ? Math.round((studyIdx / total) * 100) : 0;
  document.getElementById('spFill').style.width  = pct + '%';
  document.getElementById('spLbl').textContent   = `${studyIdx} / ${total}`;
}

function showStudyResult() {
  document.getElementById('flipScene').style.display   = 'none';
  document.getElementById('ratingBtns').style.display  = 'none';
  document.getElementById('studyResult').style.display = 'block';
  const total = studyQueue.length;
  document.getElementById('resultStats').textContent = `${studyCorrect} / ${total} correct (${total ? Math.round(studyCorrect/total*100) : 0}%)`;
  if (studyCorrect === total && total > 0) fireConfetti();
}

function restartStudy() {
  document.getElementById('studyResult').style.display = 'none';
  startStudy();
}

/* ═══════════════════════════════════════════
   STUDY PLANNER
   ═══════════════════════════════════════════ */
function addPlan() {
  const sub   = document.getElementById('planSubject').value;
  const topic = document.getElementById('planTopic').value.trim();
  const date  = document.getElementById('planDate').value;
  const dur   = parseInt(document.getElementById('planDur').value);
  if (!sub)  { toast('Choose a subject', '', 'a'); return; }
  if (!date) { toast('Pick a date', '', 'a'); return; }
  if (!dur)  { toast('Enter target minutes', '', 'a'); return; }
  const plan = { id: Date.now(), subject: sub, topic: topic || SUB_LABEL[sub] || 'Study', date, dur, priority: selPriority, done: false };
  S.plans.push(plan); save(); renderPlans();
  document.getElementById('planSubject').value = '';
  document.getElementById('planTopic').value   = '';
  document.getElementById('planDate').valueAsDate = new Date();
  document.getElementById('planDur').value = '';
  toast('Session scheduled!', `${fmtDate(date)} · ${topic || SUB_LABEL[sub]}`, 's');
  checkNewAchievements();
}

function completePlan(id) {
  const p = S.plans.find(x => x.id === id); if (!p) return;
  p.done = true; save(); renderPlans();
  toast('Plan completed! ✅', p.topic, 's'); fireConfetti();
}

function deletePlan(id) {
  S.plans = S.plans.filter(x => x.id !== id); save(); renderPlans();
}

function renderPlans() {
  const upcoming = S.plans.filter(p => !p.done).sort((a, b) => new Date(a.date) - new Date(b.date));
  const done     = S.plans.filter(p =>  p.done);
  document.getElementById('planBadge').textContent     = upcoming.length + ' planned';
  document.getElementById('planDoneBadge').textContent = done.length + ' done';

  const upEl = document.getElementById('planList');
  if (!upcoming.length) {
    upEl.innerHTML = '<div class="empty"><div class="empty-i">📅</div><div class="empty-t">Nothing scheduled!</div></div>';
  } else {
    upEl.innerHTML = upcoming.map(p => {
      const c = SUB_COLOR[p.subject] || '#888';
      const overdue = new Date(p.date) < new Date(today()) && !p.done;
      return `<div class="plan-item ${overdue ? 'plan-overdue' : ''}">
        <div class="plan-dot" style="background:${c}"></div>
        <div class="plan-body">
          <div class="plan-name">${esc(p.topic)}</div>
          <div class="plan-meta">
            <span>${fmtDate(p.date)}</span>
            <span>${p.dur}min target</span>
            <span class="plan-pri pri-${p.priority}">${p.priority}</span>
            ${overdue ? '<span style="color:var(--red);font-size:0.65rem;">⚠ overdue</span>' : ''}
          </div>
        </div>
        <div class="plan-actions">
          <button class="plan-btn done-btn" onclick="completePlan(${p.id})">✓ Done</button>
          <button class="plan-btn del-btn"  onclick="deletePlan(${p.id})">✕</button>
        </div>
      </div>`;
    }).join('');
  }

  const doneEl = document.getElementById('planDoneList');
  if (!done.length) {
    doneEl.innerHTML = '<div class="empty"><div class="empty-t">No completed plans yet.</div></div>';
  } else {
    doneEl.innerHTML = done.slice(0, 10).map(p => {
      const c = SUB_COLOR[p.subject] || '#888';
      return `<div class="plan-item plan-done">
        <div class="plan-dot" style="background:${c}"></div>
        <div class="plan-body">
          <div class="plan-name">${esc(p.topic)}</div>
          <div class="plan-meta"><span>${fmtDate(p.date)}</span><span>${p.dur}min</span></div>
        </div>
        <button class="plan-btn del-btn" onclick="deletePlan(${p.id})">✕</button>
      </div>`;
    }).join('');
  }
}

/* ═══════════════════════════════════════════
   ACHIEVEMENTS
   ═══════════════════════════════════════════ */
function getUnlocked() {
  return JSON.parse(localStorage.getItem('sf3_achievements') || '[]');
}

function saveUnlocked(arr) {
  localStorage.setItem('sf3_achievements', JSON.stringify(arr));
}

function checkNewAchievements() {
  const unlocked = getUnlocked();
  let newOnes = [];
  ACHIEVEMENTS.forEach(a => {
    if (!unlocked.includes(a.id) && a.check()) {
      unlocked.push(a.id);
      newOnes.push(a);
    }
  });
  if (newOnes.length) {
    saveUnlocked(unlocked);
    newOnes.forEach((a, i) => {
      setTimeout(() => {
        toast(`${a.icon} Achievement Unlocked!`, a.name + ' — ' + a.desc, 'a');
        fireConfetti();
      }, i * 700);
    });
    document.getElementById('navAchieveNotif').style.display = 'block';
    renderAchievements();
  }
}

function renderAchievements() {
  const unlocked = getUnlocked();
  const total    = ACHIEVEMENTS.length;
  const count    = unlocked.length;
  document.getElementById('achieveBadge').textContent    = `${count} / ${total}`;
  document.getElementById('achieveProgFill').style.width = `${Math.round(count / total * 100)}%`;
  const grid = document.getElementById('achieveGrid');
  grid.innerHTML = ACHIEVEMENTS.map(a => {
    const done = unlocked.includes(a.id);
    return `<div class="ach-item ${done ? 'unlocked' : ''}">
      <div class="ach-icon">${a.icon}</div>
      <div class="ach-name">${a.name}</div>
      <div class="ach-desc">${a.desc}</div>
    </div>`;
  }).join('');
  // Hide notif dot once user visits
  document.getElementById('navAchieveNotif').style.display = 'none';
}

/* ═══════════════════════════════════════════
   EXPORT / IMPORT / REPORT
   ═══════════════════════════════════════════ */
function exportJSON() {
  const data = { name: S.name, sessions: S.sessions, earnings: S.earnings, pomos: S.pomos, goals: S.goals, decks: S.decks, plans: S.plans, achievements: getUnlocked(), exportDate: new Date().toISOString(), version: '3.0' };
  dlFile(JSON.stringify(data, null, 2), `studyforge-backup-${today()}.json`, 'application/json');
  closeModal('exportModal');
  toast('Backup saved!', 'All data exported as JSON', 's');
}

function exportCSV() {
  const hdr  = ['Date', 'Subject', 'Topic', 'Duration (min)', 'Mood', 'Notes'];
  const rows = S.sessions.map(s => [s.date, s.subject, `"${(s.topic || '').replace(/"/g, '""')}"`, s.duration, s.mood || '', `"${(s.notes || '').replace(/"/g, '""')}"`]);
  dlFile([hdr.join(','), ...rows.map(r => r.join(','))].join('\n'), `studyforge-sessions-${today()}.csv`, 'text/csv');
  closeModal('exportModal');
  toast('CSV exported!', `${S.sessions.length} sessions`, 's');
}

function importJSON(event) {
  const file = event.target.files[0]; if (!file) return;
  const r = new FileReader();
  r.onload = e => {
    try {
      const d = JSON.parse(e.target.result);
      if (d.sessions)  S.sessions  = d.sessions;
      if (typeof d.earnings === 'number') S.earnings = d.earnings;
      if (typeof d.pomos    === 'number') S.pomos    = d.pomos;
      if (d.goals)   S.goals   = d.goals;
      if (d.decks)   S.decks   = d.decks;
      if (d.plans)   S.plans   = d.plans;
      if (d.achievements) saveUnlocked(d.achievements);
      save(); renderAll(); updateTimerBadge();
      toast('Import successful! 🎉', `${S.sessions.length} sessions restored`, 's');
    } catch (err) { toast('Import failed', 'Invalid JSON file', 'a'); }
  };
  r.readAsText(file);
  event.target.value = '';
  closeModal('exportModal');
}

function printReport() {
  const totalMins = S.sessions.reduce((a, s) => a + s.duration, 0);
  const streak    = calcStreak();
  const map = {};
  S.sessions.forEach(s => { map[s.subject] = (map[s.subject] || 0) + s.duration; });
  const subRows  = Object.entries(map).sort((a, b) => b[1] - a[1]).map(([sub, mins]) =>
    `<tr><td>${SUB_LABEL[sub] || sub}</td><td>${(mins / 60).toFixed(1)}h</td><td>${Math.round(mins / Math.max(S.sessions.filter(s => s.subject === sub).length, 1))}m</td></tr>`).join('');
  const sessRows = S.sessions.slice(0, 20).map(s =>
    `<tr><td>${s.date}</td><td>${esc(s.topic)}</td><td>${s.duration}m</td><td>${s.mood || '—'}</td><td>${esc(s.notes || '—')}</td></tr>`).join('');
  const goalRows = S.goals.map(g =>
    `<li style="color:${g.done ? '#22c55e' : '#374151'};margin-bottom:4px;">${g.done ? '✓' : '○'} ${g.text}</li>`).join('');
  const unlocked = getUnlocked();
  const achRows  = ACHIEVEMENTS.filter(a => unlocked.includes(a.id)).map(a => `<li>${a.icon} ${a.name}</li>`).join('');

  const win = window.open('', '_blank');
  win.document.write(`<!DOCTYPE html><html><head><title>StudyForge Report — ${S.name}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700&display=swap');
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:'Outfit',sans-serif;max-width:860px;margin:2rem auto;color:#111;line-height:1.6;padding:0 1.5rem 4rem;}
    .top{background:linear-gradient(135deg,#1a1a2e,#16213e);color:#fff;padding:2.5rem;border-radius:16px;margin-bottom:2rem;}
    .brand{font-size:1rem;color:#F0A500;font-weight:700;text-transform:uppercase;margin-bottom:0.5rem;}
    .rpt-name{font-size:2rem;font-weight:700;margin-bottom:0.25rem;}
    .rpt-date{color:#9ca3af;font-size:0.875rem;}
    .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:1rem;margin:2rem 0;}
    .sc{background:#f9fafb;border:1px solid #e5e7eb;border-radius:10px;padding:1.25rem;text-align:center;}
    .sv{font-size:2rem;font-weight:700;color:#F0A500;}
    .sl{font-size:0.68rem;color:#6b7280;text-transform:uppercase;margin-top:0.2rem;}
    h2{font-size:1rem;font-weight:700;margin:2rem 0 0.75rem;border-bottom:2px solid #f3f4f6;padding-bottom:0.35rem;}
    table{width:100%;border-collapse:collapse;font-size:0.85rem;}
    th{background:#f3f4f6;padding:0.5rem 0.7rem;text-align:left;font-weight:600;}
    td{padding:0.45rem 0.7rem;border-bottom:1px solid #f9fafb;}
    ul{list-style:none;columns:2;padding:0;}
    .footer{margin-top:2rem;color:#9ca3af;font-size:0.75rem;text-align:center;border-top:1px solid #f3f4f6;padding-top:1rem;}
    .print-btn{display:block;margin:1.5rem auto 0;padding:0.75rem 2rem;background:#F0A500;border:none;border-radius:10px;font-size:1rem;font-weight:700;cursor:pointer;}
    @media print{.print-btn{display:none;}}
  </style></head><body>
  <div class="top">
    <div class="brand">StudyForge Progress Report</div>
    <div class="rpt-name">${S.name}</div>
    <div class="rpt-date">Generated ${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div>
  </div>
  <div class="stats">
    <div class="sc"><div class="sv">${(totalMins / 60).toFixed(1)}</div><div class="sl">Total Hours</div></div>
    <div class="sc"><div class="sv">${S.sessions.length}</div><div class="sl">Sessions</div></div>
    <div class="sc"><div class="sv">${streak}</div><div class="sl">Day Streak</div></div>
    <div class="sc"><div class="sv">$${S.earnings.toFixed(0)}</div><div class="sl">Income</div></div>
  </div>
  <h2>Subject Breakdown</h2>
  <table><thead><tr><th>Subject</th><th>Hours</th><th>Avg Session</th></tr></thead><tbody>${subRows}</tbody></table>
  <h2>Achievements Unlocked (${unlocked.length}/${ACHIEVEMENTS.length})</h2>
  <ul>${achRows || '<li style="color:#9ca3af">None yet</li>'}</ul>
  <h2>Goals</h2><ul>${goalRows || '<li style="color:#9ca3af">No goals recorded</li>'}</ul>
  <h2>Recent Sessions (Last 20)</h2>
  <table><thead><tr><th>Date</th><th>Topic</th><th>Duration</th><th>Mood</th><th>Notes</th></tr></thead><tbody>${sessRows}</tbody></table>
  <div class="footer">StudyForge v3 · Your Learning Command Center</div>
  <button class="print-btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
  </body></html>`);
  win.document.close();
  closeModal('reportModal');
}

function dlFile(content, name, type) {
  const blob = new Blob([content], { type }), url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

/* ═══════════════════════════════════════════
   TOAST
   ═══════════════════════════════════════════ */
function toast(title, msg, type = 's') {
  const wrap  = document.getElementById('toastWrap');
  const icons = { s: '✓', a: '★', i: 'ℹ' };
  const el = document.createElement('div');
  el.className = `toast t${type}`;
  el.innerHTML = `<div class="t-ico">${icons[type] || '✓'}</div><div><div class="t-title">${esc(title)}</div><div class="t-msg">${esc(msg)}</div></div>`;
  wrap.appendChild(el);
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 3500);
}

/* ═══════════════════════════════════════════
   MODAL
   ═══════════════════════════════════════════ */
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

/* ═══════════════════════════════════════════
   CONFETTI
   ═══════════════════════════════════════════ */
function fireConfetti() {
  if (typeof confetti !== 'undefined') {
    confetti({ particleCount: 70, spread: 70, colors: ['#F0A500', '#00C9A7', '#A855F7', '#22C55E'], origin: { y: 0.6 } });
  }
}

/* ═══════════════════════════════════════════
   UTILS
   ═══════════════════════════════════════════ */
function today()       { return new Date().toISOString().split('T')[0]; }
function dateOff(d)    { const dt = new Date(); dt.setDate(dt.getDate() + d); return dt.toISOString().split('T')[0]; }
function fmtDate(ds) {
  if (ds === today())       return 'Today';
  if (ds === dateOff(-1))   return 'Yesterday';
  if (ds === dateOff(1))    return 'Tomorrow';
  return new Date(ds + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
function esc(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ═══════════════════════════════════════════
   START
   ═══════════════════════════════════════════ */
init();
