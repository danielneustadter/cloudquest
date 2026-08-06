// CloudQuest game engine — hash-routed SPA, progress in localStorage.

const STORE_KEY = "cloudquest-save-v1";

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* corrupted save — start fresh */ }
  return { xp: 0, learned: {}, best: {}, bossBest: 0 };
}
let state = loadState();

function saveState() {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

// ---------- helpers ----------
const $ = (sel) => document.querySelector(sel);
const view = document.getElementById("view");

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}

function levelFor(xp) {
  let lvl = LEVELS[0], next = null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i].xp) { lvl = LEVELS[i]; next = LEVELS[i + 1] || null; }
  }
  return { current: lvl, next };
}

function addXP(amount) {
  const before = levelFor(state.xp).current.title;
  state.xp += amount;
  saveState();
  renderHUD();
  const after = levelFor(state.xp).current.title;
  if (after !== before) toast(`🎉 Level up! You are now a ${after}`);
}

function toast(msg) {
  let t = $(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast";
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), 3200);
}

function renderHUD() {
  const { current, next } = levelFor(state.xp);
  $("#hud-title").textContent = current.title;
  $("#hud-xp").textContent = next
    ? `${state.xp} XP · ${next.xp - state.xp} to ${next.title}`
    : `${state.xp} XP · MAX LEVEL`;
  const pct = next ? ((state.xp - current.xp) / (next.xp - current.xp)) * 100 : 100;
  $("#xp-fill").style.width = `${Math.min(100, pct)}%`;
}

function bestFor(worldId, mode) {
  return (state.best[worldId] && state.best[worldId][mode]) || 0;
}

function recordBest(worldId, mode, pct) {
  if (!state.best[worldId]) state.best[worldId] = {};
  if (pct > (state.best[worldId][mode] || 0)) state.best[worldId][mode] = pct;
  saveState();
}

function worldBadgeEarned(worldId) {
  return ["quiz", "match", "scenario"].every((m) => bestFor(worldId, m) >= PASS_PCT);
}

function worldProgressPct(w) {
  const learned = (state.learned[w.id] || []).length / w.services.length;
  const modes = ["quiz", "match", "scenario"]
    .map((m) => Math.min(bestFor(w.id, m), 100) / 100)
    .reduce((a, b) => a + b, 0) / 3;
  return Math.round(((learned + modes) / 2) * 100);
}

// ---------- views ----------
function renderHome() {
  const totalServices = WORLDS.reduce((n, w) => n + w.services.length, 0);
  const badges = WORLDS.filter((w) => worldBadgeEarned(w.id)).length;
  view.innerHTML = `
    <section class="hero">
      <h1>Master AWS, <span class="accent">one quest at a time</span></h1>
      <p>Every service a developer needs to know — compute, storage, CI/CD, security, and more —
      taught through quizzes, matching battles, and real architecture scenarios. Earn XP. Collect badges. Actually remember it.</p>
      <div class="hero-stats">
        <span class="stat-chip"><b>${WORLDS.length}</b> worlds</span>
        <span class="stat-chip"><b>${totalServices}</b> services</span>
        <span class="stat-chip"><b>${WORLDS.reduce((n, w) => n + w.quiz.length + w.scenarios.length, 0)}</b> challenges</span>
        <span class="stat-chip"><b>${badges}/${WORLDS.length}</b> badges earned</span>
      </div>
    </section>
    <div class="world-grid">
      ${WORLDS.map((w) => `
        <a class="world-card" href="#/world/${w.id}">
          <div class="world-emoji">${w.emoji}</div>
          <h3>${esc(w.name)}</h3>
          <div class="world-tag">${esc(w.tagline)}</div>
          <div class="mini-progress"><div class="fill" style="width:${worldProgressPct(w)}%"></div></div>
          <div class="world-meta">
            <span>${w.services.length} services</span>
            <span>${worldBadgeEarned(w.id) ? '<span class="badge-earned">🏅 Badge earned</span>' : worldProgressPct(w) + "%"}</span>
          </div>
        </a>`).join("")}
      <a class="world-card boss-card" href="#/boss">
        <div class="world-emoji">🐉</div>
        <h3>Boss Battle: The Final Architecture Exam</h3>
        <div class="world-tag">${BOSS_SIZE} random questions from every world. Score ${PASS_PCT}%+ to claim the ultimate badge.
        ${state.bossBest ? `Best so far: <b>${state.bossBest}%</b>` : ""}</div>
      </a>
    </div>`;
}

function renderWorld(id) {
  const w = worldById(id);
  if (!w) return renderHome();
  const learned = state.learned[id] || [];
  view.innerHTML = `
    <a class="crumb" href="#/">← All worlds</a>
    <div class="world-header"><span class="world-emoji">${w.emoji}</span><h1>${esc(w.name)}</h1></div>
    <p class="world-sub">${esc(w.intro)}</p>
    <div class="mode-row">
      <a class="mode-card" href="#/quiz/${id}">
        <div class="mode-icon">❓</div><h4>Quiz Battle</h4>
        <p>${w.quiz.length} questions · ${XP_RULES.quiz} XP each</p>
        ${bestFor(id, "quiz") ? `<div class="best">Best: ${bestFor(id, "quiz")}%</div>` : ""}
      </a>
      <a class="mode-card" href="#/match/${id}">
        <div class="mode-icon">🔗</div><h4>Service Match</h4>
        <p>Pair services with their jobs · ${XP_RULES.quiz} XP per pair</p>
        ${bestFor(id, "match") ? `<div class="best">Best: ${bestFor(id, "match")}%</div>` : ""}
      </a>
      <a class="mode-card" href="#/scenario/${id}">
        <div class="mode-icon">🏗️</div><h4>Architect Mode</h4>
        <p>${w.scenarios.length} real-world scenarios · ${XP_RULES.scenario} XP each</p>
        ${bestFor(id, "scenario") ? `<div class="best">Best: ${bestFor(id, "scenario")}%</div>` : ""}
      </a>
    </div>
    <h2 class="section-title">📖 Learn the services <small>${learned.length}/${w.services.length} studied · +${XP_RULES.learn} XP each</small></h2>
    <div class="service-grid">
      ${w.services.map((s, i) => `
        <div class="service-card ${learned.includes(i) ? "learned" : ""}">
          <div class="service-head">
            <h4>${esc(s.name)}</h4>
            ${s.deprecated ? `<span class="deprecated-flag">⚠ ${esc(s.deprecated)}</span>` : `<span class="service-tagline">${esc(s.tagline)}</span>`}
          </div>
          ${s.deprecated ? `<span class="service-tagline">${esc(s.tagline)}</span>` : ""}
          <p class="service-desc">${esc(s.desc)}</p>
          <p class="service-when"><b>Use it when:</b> ${esc(s.useWhen)}</p>
          <div class="service-tip"><b>💡 Pro tip:</b> ${esc(s.tip)}</div>
          <button class="gotit-btn ${learned.includes(i) ? "done" : ""}" data-world="${id}" data-idx="${i}"
            ${learned.includes(i) ? "disabled" : ""}>${learned.includes(i) ? "✓ Studied" : "Got it! +" + XP_RULES.learn + " XP"}</button>
        </div>`).join("")}
    </div>`;

  view.querySelectorAll(".gotit-btn:not(.done)").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wid = btn.dataset.world, idx = Number(btn.dataset.idx);
      if (!state.learned[wid]) state.learned[wid] = [];
      if (!state.learned[wid].includes(idx)) {
        state.learned[wid].push(idx);
        addXP(XP_RULES.learn);
        btn.textContent = "✓ Studied";
        btn.classList.add("done");
        btn.disabled = true;
        btn.closest(".service-card").classList.add("learned");
      }
    });
  });
}

// ---------- question runner (quiz / scenario / boss) ----------
function runQuestions({ title, backHref, questions, xpEach, mode, worldId, labelFn }) {
  let idx = 0, correct = 0;

  function showQuestion() {
    const q = questions[idx];
    const prompt = q.q || q.scenario;
    view.innerHTML = `
      <div class="game-shell">
        <a class="crumb" href="${backHref}">← Back</a>
        <div class="game-progress">
          <span>${esc(title)}</span>
          <span>Question ${idx + 1} / ${questions.length} · ${correct} correct</span>
        </div>
        <div class="question-card">
          <div class="q-label">${labelFn ? labelFn(q) : (q.scenario ? "🏗️ Pick the right architecture" : "❓ Quiz")}</div>
          <h2>${esc(prompt)}</h2>
          <div class="choices">
            ${q.choices.map((c, i) => `<button class="choice-btn" data-i="${i}">${esc(c)}</button>`).join("")}
          </div>
          <div class="answer-area"></div>
        </div>
      </div>`;

    view.querySelectorAll(".choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const picked = Number(btn.dataset.i);
        const isRight = picked === q.answer;
        if (isRight) { correct++; addXP(xpEach); }
        view.querySelectorAll(".choice-btn").forEach((b, i) => {
          b.disabled = true;
          if (i === q.answer) b.classList.add("correct");
          else if (i === picked) b.classList.add("wrong");
        });
        const area = view.querySelector(".answer-area");
        area.innerHTML = `
          <div class="explain-box"><b>${isRight ? "✅ Correct!" : "❌ Not quite."}</b> ${esc(q.explain)}</div>
          <button class="next-btn">${idx + 1 < questions.length ? "Next question →" : "See results"}</button>`;
        area.querySelector(".next-btn").addEventListener("click", () => {
          idx++;
          idx < questions.length ? showQuestion() : showResults();
        });
        area.querySelector(".next-btn").focus();
      });
    });
  }

  function showResults() {
    const pct = Math.round((correct / questions.length) * 100);
    const perfect = correct === questions.length;
    if (perfect) addXP(XP_RULES.perfectBonus);
    let badgeMsg = "";
    if (mode === "boss") {
      if (pct > state.bossBest) { state.bossBest = pct; saveState(); }
      if (pct >= PASS_PCT) badgeMsg = `<div class="badge-unlock">🐉 Boss defeated — “Certified CloudQuest Hero” badge earned!</div>`;
    } else if (worldId) {
      const had = worldBadgeEarned(worldId);
      recordBest(worldId, mode, pct);
      if (!had && worldBadgeEarned(worldId)) {
        const w = worldById(worldId);
        badgeMsg = `<div class="badge-unlock">🏅 World badge unlocked: ${esc(w.name)} Master!</div>`;
        toast(`🏅 Badge earned: ${w.name} Master`);
      }
    }
    view.innerHTML = `
      <div class="game-shell">
        <div class="result-card">
          <div class="result-emoji">${pct >= PASS_PCT ? (perfect ? "🏆" : "🎉") : "📚"}</div>
          <h2>${pct >= PASS_PCT ? (perfect ? "Flawless victory!" : "Challenge passed!") : "Keep training!"}</h2>
          <div class="result-score">${pct}%</div>
          <p>${correct} of ${questions.length} correct${pct < PASS_PCT ? ` — you need ${PASS_PCT}% to pass` : ""}</p>
          <div class="xp-gain">+${correct * xpEach + (perfect ? XP_RULES.perfectBonus : 0)} XP${perfect ? ` (includes +${XP_RULES.perfectBonus} perfect bonus)` : ""}</div>
          ${badgeMsg}
          <div>
            <button class="primary-btn" id="retry-btn">Play again</button>
            <a href="${backHref}"><button class="ghost-btn">Back</button></a>
          </div>
        </div>
      </div>`;
    $("#retry-btn").addEventListener("click", () => { idx = 0; correct = 0; showQuestion(); });
  }

  showQuestion();
}

function renderQuiz(id) {
  const w = worldById(id);
  if (!w) return renderHome();
  runQuestions({
    title: `${w.emoji} ${w.name} — Quiz Battle`,
    backHref: `#/world/${id}`,
    questions: shuffle(w.quiz),
    xpEach: XP_RULES.quiz,
    mode: "quiz",
    worldId: id,
  });
}

function renderScenario(id) {
  const w = worldById(id);
  if (!w) return renderHome();
  runQuestions({
    title: `${w.emoji} ${w.name} — Architect Mode`,
    backHref: `#/world/${id}`,
    questions: shuffle(w.scenarios),
    xpEach: XP_RULES.scenario,
    mode: "scenario",
    worldId: id,
  });
}

function renderBoss() {
  const pool = [];
  WORLDS.forEach((w) => {
    w.quiz.forEach((q) => pool.push({ ...q, _from: w }));
    w.scenarios.forEach((q) => pool.push({ ...q, _from: w }));
  });
  runQuestions({
    title: "🐉 Boss Battle — Final Architecture Exam",
    backHref: "#/",
    questions: shuffle(pool).slice(0, BOSS_SIZE),
    xpEach: XP_RULES.boss,
    mode: "boss",
    labelFn: (q) => `${q._from.emoji} From ${q._from.name}`,
  });
}

// ---------- match game ----------
function renderMatch(id) {
  const w = worldById(id);
  if (!w) return renderHome();
  const pairs = shuffle(w.services).slice(0, 6);
  const left = pairs.map((s, i) => ({ i, label: s.name }));
  const right = shuffle(pairs.map((s, i) => ({ i, label: s.tagline + " — " + s.useWhen })));
  let selLeft = null, matched = 0, mistakes = 0;
  const firstTryClean = new Set(pairs.map((_, i) => i));

  view.innerHTML = `
    <div class="game-shell">
      <a class="crumb" href="#/world/${id}">← Back</a>
      <div class="game-progress"><span>${w.emoji} ${esc(w.name)} — Service Match</span><span id="match-count">0 / ${pairs.length} matched</span></div>
      <div class="match-board">
        <div class="match-col"><h4>Service</h4>
          ${left.map((x) => `<button class="match-item" data-side="L" data-i="${x.i}">${esc(x.label)}</button>`).join("")}
        </div>
        <div class="match-col"><h4>What it does</h4>
          ${right.map((x) => `<button class="match-item" data-side="R" data-i="${x.i}">${esc(x.label)}</button>`).join("")}
        </div>
      </div>
      <div class="match-status">Click a service, then click its matching description. First-try matches earn +${XP_RULES.quiz} XP.</div>
    </div>`;

  view.querySelectorAll(".match-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("matched")) return;
      if (btn.dataset.side === "L") {
        view.querySelectorAll('[data-side="L"]').forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        selLeft = btn;
        return;
      }
      if (!selLeft) return;
      if (btn.dataset.i === selLeft.dataset.i) {
        const i = Number(btn.dataset.i);
        btn.classList.add("matched");
        selLeft.classList.add("matched");
        selLeft.classList.remove("selected");
        if (firstTryClean.has(i)) addXP(XP_RULES.quiz);
        selLeft = null;
        matched++;
        $("#match-count").textContent = `${matched} / ${pairs.length} matched`;
        if (matched === pairs.length) finishMatch();
      } else {
        mistakes++;
        firstTryClean.delete(Number(selLeft.dataset.i));
        btn.classList.add("shake");
        setTimeout(() => btn.classList.remove("shake"), 350);
      }
    });
  });

  function finishMatch() {
    const pct = Math.round((firstTryClean.size / pairs.length) * 100);
    const had = worldBadgeEarned(id);
    recordBest(id, "match", pct);
    let badgeMsg = "";
    if (!had && worldBadgeEarned(id)) {
      badgeMsg = `<div class="badge-unlock">🏅 World badge unlocked: ${esc(w.name)} Master!</div>`;
      toast(`🏅 Badge earned: ${w.name} Master`);
    }
    setTimeout(() => {
      view.innerHTML = `
        <div class="game-shell">
          <div class="result-card">
            <div class="result-emoji">${pct >= PASS_PCT ? "🎉" : "📚"}</div>
            <h2>${pct >= PASS_PCT ? "All matched!" : "Matched — with some misses"}</h2>
            <div class="result-score">${pct}%</div>
            <p>${firstTryClean.size} of ${pairs.length} pairs on the first try · ${mistakes} mistake${mistakes === 1 ? "" : "s"}</p>
            ${badgeMsg}
            <div>
              <button class="primary-btn" id="retry-btn">Play again</button>
              <a href="#/world/${id}"><button class="ghost-btn">Back</button></a>
            </div>
          </div>
        </div>`;
      $("#retry-btn").addEventListener("click", () => renderMatch(id));
    }, 500);
  }
}

// ---------- progress page ----------
function renderProgress() {
  const { current } = levelFor(state.xp);
  const bossEarned = state.bossBest >= PASS_PCT;
  view.innerHTML = `
    <a class="crumb" href="#/">← All worlds</a>
    <h1>🏆 Your Progress</h1>
    <h2 class="section-title">Badges</h2>
    <div class="badge-grid">
      ${WORLDS.map((w) => {
        const earned = worldBadgeEarned(w.id);
        return `<div class="badge-card ${earned ? "" : "locked"}">
          <div class="badge-emoji">${earned ? "🏅" : "🔒"}</div>
          <h4>${w.emoji} ${esc(w.name)} Master</h4>
          <p>${earned ? "Earned! Quiz, Match & Architect all passed." : `Score ${PASS_PCT}%+ in Quiz, Match, and Architect mode.`}</p>
        </div>`;
      }).join("")}
      <div class="badge-card ${bossEarned ? "" : "locked"}">
        <div class="badge-emoji">${bossEarned ? "🐉" : "🔒"}</div>
        <h4>Certified CloudQuest Hero</h4>
        <p>${bossEarned ? `Boss defeated with ${state.bossBest}%!` : `Beat the Boss Battle with ${PASS_PCT}%+.`}</p>
      </div>
    </div>
    <h2 class="section-title">Levels</h2>
    <table class="level-table">
      <tr><th>Title</th><th>XP required</th></tr>
      ${LEVELS.map((l) => `<tr class="${l.title === current.title ? "current" : ""}"><td>${esc(l.title)}</td><td>${l.xp} XP</td></tr>`).join("")}
    </table>
    <div class="danger-zone">
      <button class="danger-btn" id="reset-btn">Reset all progress</button>
    </div>`;
  $("#reset-btn").addEventListener("click", () => {
    if (confirm("Wipe all XP, badges, and progress?")) {
      state = { xp: 0, learned: {}, best: {}, bossBest: 0 };
      saveState();
      renderHUD();
      renderProgress();
    }
  });
}

// ---------- router ----------
function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [page, arg] = hash.split("/");
  window.scrollTo(0, 0);
  switch (page) {
    case "": case undefined: renderHome(); break;
    case "world": renderWorld(arg); break;
    case "quiz": renderQuiz(arg); break;
    case "match": renderMatch(arg); break;
    case "scenario": renderScenario(arg); break;
    case "boss": renderBoss(); break;
    case "progress": renderProgress(); break;
    default: renderHome();
  }
}

window.addEventListener("hashchange", route);
renderHUD();
route();
