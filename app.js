// ===== 基础词库（仅存内存，不写入 localStorage）=====
const SEED = `abandon|放弃|He abandoned the plan.
abstract|抽象的|an abstract idea
access|通道;获取|access to information
accurate|准确的|accurate data
achieve|达成|achieve a goal
adapt|适应|adapt to change
adequate|足够的|adequate funding
adjust|调整|adjust the settings
advantage|优势|a clear advantage
affect|影响|affect health
aggregate|总计|aggregate demand
allocate|分配|allocate resources
alter|改变|alter the course
analyse|分析|analyse results
annual|每年的|an annual report
apparent|明显的|It is apparent that
approach|方法;接近|a new approach
appropriate|合适的|appropriate action
assess|评估|assess the risk
assume|假设|assume responsibility
attitude|态度|a positive attitude
attribute|归因于|attribute success to
authority|权威;当局|local authorities
available|可得的|available online
benefit|益处|benefit from
bias|偏见|bias in the media
capacity|容量;能力|storage capacity
challenge|挑战|face a challenge
circumstance|情况|under the circumstances
colleague|同事|a colleague at work
commit|承诺;犯|commit a crime
community|社区|local community
compare|比较|compare prices
complex|复杂的|a complex issue
concentrate|专注|concentrate on study
conclude|得出结论|conclude that
conduct|实施|conduct a survey
consequence|后果|serious consequences
considerable|相当大的|considerable effort
consistent|一致的|consistent results
construct|建造|construct a bridge
consume|消耗|consume energy
contrast|对比|in contrast
contribute|贡献|contribute to society
controversial|有争议的|a controversial topic
convince|说服|convince the public
cooperate|合作|cooperate with others
criteria|标准|selection criteria
currency|货币|foreign currency
decline|下降|a sharp decline
define|定义|define the term
demonstrate|证明|demonstrate skill
derive|源自|derive from Latin
distribute|分发|distribute food
diverse|多样的|a diverse culture
dominant|占主导的|the dominant language
economy|经济|a strong economy
efficient|高效的|an efficient system
emerge|出现|new trends emerge
emphasis|强调|place emphasis on
enable|使能够|enable growth
encounter|遇到|encounter problems
enhance|增强|enhance quality
ensure|确保|ensure safety
environment|环境|protect the environment
estimate|估计|estimate the cost
evaluate|评价|evaluate progress
evidence|证据|scientific evidence
factor|因素|a key factor
feature|特征|a main feature
flexible|灵活的|flexible hours
fund|资助|fund research
generate|产生|generate income
globe|地球|around the globe
impact|冲击;影响|a major impact
implement|实施|implement a policy
indicate|表明|studies indicate
individual|个人的|each individual
influence|影响|influence behaviour
innovation|创新|technological innovation
interpret|解释|interpret data
investigate|调查|investigate a case
involve|涉及|involve risk
isolate|隔离|isolate the cause
issue|问题|a social issue
justify|证明合理|justify the decision
maintain|维持|maintain balance
major|主要的|a major city
mature|成熟的|a mature market
mental|精神的|mental health
method|方法|a research method
migrate|迁移|birds migrate
minimum|最小的|the minimum wage
obtain|获得|obtain permission
obvious|明显的|an obvious choice
occur|发生|accidents occur
outcome|结果|the final outcome
participate|参加|participate in class
perceive|察觉|perceive danger
period|时期|a short period
policy|政策|government policy
potential|潜在的|potential risk
predict|预测|predict the weather
principle|原则|basic principles
process|过程|the learning process
promote|促进|promote health
proportion|比例|a large proportion
publish|出版|publish a paper
rapid|快速的|rapid growth
reduce|减少|reduce waste
region|地区|a rural region
relevant|相关的|relevant information
rely|依靠|rely on technology
require|需要|require training
research|研究|medical research
resource|资源|natural resources
respond|回应|respond to questions
restrict|限制|restrict access
reveal|揭示|reveal the truth
role|角色|play a role
significant|重大的|a significant change
similar|相似的|similar results
sufficient|足够的|sufficient evidence
sustain|维持|sustain growth
tend|倾向|tend to forget
theory|理论|a scientific theory
traditional|传统的|traditional methods
transform|转变|transform society
trend|趋势|a growing trend
vary|变化|prices vary
volume|体积;量|the volume of traffic`
  .split("\n")
  .map((l, i) => {
    const [w, m, e] = l.split("|");
    return { id: "s" + i, w, m, e, t: "基础核心词" };
  });

const START = "2026-12-07";
const DEFAULT_EXAM = "2027-09-25";
const KEY = "ielts_v2";
const OLD_KEY = "ielts_v1";

function defaultState() {
  return {
    prog: {},
    log: {},
    xp: 0,
    exam: DEFAULT_EXAM,
    perDay: 0, // 0 表示按计划自动分配（约 29/天）
    autoSpeak: true,
    weekDone: {},
    weekTasks: {},
    quizHistory: [],
    customWords: [],
    sync: { token: "", gistId: "", lastSync: "" },
    updatedAt: Date.now()
  };
}

function loadState() {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try { return { ...defaultState(), ...JSON.parse(raw) }; } catch (e) {}
  }
  const old = localStorage.getItem(OLD_KEY);
  if (old) {
    try {
      const o = JSON.parse(old);
      const st = defaultState();
      st.prog = o.prog || {};
      st.log = o.log || {};
      st.xp = o.xp || 0;
      st.exam = o.exam || DEFAULT_EXAM;
      st.weekDone = o.weekDone || {};
      return st;
    } catch (e) {}
  }
  return defaultState();
}

let S = loadState();
const save = () => {
  S.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(S));
};

function buildWordBank() {
  const map = new Map();
  const add = (item) => {
    if (!item || !item.w) return;
    const k = item.w.trim().toLowerCase();
    if (!map.has(k)) map.set(k, item);
  };
  SEED.forEach(add);
  (window.EXTRA || []).forEach(add);
  (S.customWords || []).forEach(add);
  return Array.from(map.values());
}
let WORDS = buildWordBank();

// ===== 工具函数 =====
const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const addDays = (dateStr, n) => new Date(+new Date(dateStr + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const days = (a, b) => Math.round((new Date(b + "T00:00:00Z") - new Date(a + "T00:00:00Z")) / 864e5);
const dow = () => { const d = new Date(today() + "T00:00:00").getDay(); return d === 0 ? 7 : d; };
const curWeek = () => Math.max(1, Math.floor(days(START, today()) / 7) + 1);
const todayLog = () => S.log[today()] || (S.log[today()] = { n: 0, r: 0, xp: 0 });
const learned = () => Object.keys(S.prog).length;
const mastered = () => Object.values(S.prog).filter((p) => p.lv >= 4).length;

function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = 0.92;
    speechSynthesis.speak(u);
  } catch (e) {}
}

function getRank(xp) {
  const tiers = [
    [0, "Lv.1 青铜启航"],
    [300, "Lv.2 词汇新秀"],
    [1000, "Lv.3 通勤达人"],
    [2500, "Lv.4 核心突破"],
    [5000, "Lv.5 听说进阶"],
    [9000, "Lv.6 读写高手"],
    [14000, "Lv.7 冲刺战士"],
    [20000, "Lv.8 雅思6.5+大师"]
  ];
  let cur = tiers[0][1];
  for (const [need, name] of tiers) if (xp >= need) cur = name;
  return cur;
}

// ===== 计划与周末强制清理 =====
const VW = 18;
const perWeek = () => Math.ceil(WORDS.length / VW);

function buildPlan() {
  const total = Math.max(12, Math.floor(days(START, S.exam) / 7));
  const buf = 2;
  const vocabW = Math.min(VW, Math.max(8, total - buf - 12));
  const out = [];
  const per = perWeek();
  for (let i = 1; i <= total; i++) {
    let ph, tasks;
    const nc = Math.min(WORDS.length, per * Math.min(i, vocabW));
    if (i <= vocabW) {
      ph = "词汇主攻";
      tasks = [
        `累计新词达 ${nc} 个（本周约 ${per} 词）`,
        "每日待复习清零",
        "周日词汇小测 ≥ 85%"
      ];
      if (i > 6) tasks.push("基础语法每周 2 课（时态/从句/长难句）");
    } else if (i <= vocabW + 10) {
      ph = "听力+阅读";
      tasks = [
        "词汇每日复习保温（不遗忘）",
        "听力精听 3 套 Section 1-2",
        "阅读每天 2 篇精读 + 同义替换整理"
      ];
    } else if (i <= vocabW + 18) {
      ph = "写作+口语";
      tasks = [
        "词汇与错题保温",
        "小作文 2 篇 + 大作文 1 篇",
        "口语 Part 1-3 话题各练 2 个并录音复盘"
      ];
    } else if (i <= total - buf) {
      ph = "真题冲刺";
      tasks = [
        "每周 1 套完整机考模拟（听读写）",
        "口语全真模拟 1 次 + 错题复盘"
      ];
    } else {
      ph = "考前缓冲";
      tasks = [
        "清零错题本与高频作文句型",
        "调整作息与机考心态"
      ];
    }
    out.push({ n: i, start: addDays(START, (i - 1) * 7), ph, tasks, newCum: nc });
  }
  return out;
}

function backlog() {
  const P = buildPlan();
  const p = P[Math.min(curWeek(), P.length) - 1] || P[0];
  return Math.max(0, p.newCum - learned());
}

function dailyBaseTarget() {
  return S.perDay > 0 ? S.perDay : Math.ceil(perWeek() / 7);
}

function quotaLeft() {
  const daily = dailyBaseTarget();
  const n = todayLog().n;
  const rem = backlog();
  const d = dow();
  if (d <= 5) return Math.max(0, Math.min(daily - n, rem));
  if (d === 6) return Math.max(0, Math.ceil((rem + n) / 2) - n);
  return rem;
}
const quotaTotal = () => quotaLeft() + todayLog().n;
const overdueWeeks = () => buildPlan().filter((p) => p.n < curWeek() && !S.weekDone[p.n]).map((p) => p.n);

// ===== SRS & 错题本 =====
const GAP = [0, 1, 2, 4, 7, 15, 30];
const due = () => WORDS.filter((w) => S.prog[w.id] && S.prog[w.id].due <= today());
const fresh = () => WORDS.filter((w) => !S.prog[w.id]);
const mistakes = () => WORDS.filter((w) => S.prog[w.id] && S.prog[w.id].wrong > 0);

function grade(w, level) {
  // level: 0 不认识, 1 模糊, 2 认识
  let p = S.prog[w.id] || { lv: 0, wrong: 0 };
  const isNew = !S.prog[w.id];
  if (isNew) todayLog().n++;
  else todayLog().r++;

  if (level === 0) {
    p.lv = 0;
    p.wrong = (p.wrong || 0) + 1;
    p.due = today();
  } else if (level === 1) {
    p.lv = Math.max(1, p.lv);
    p.due = addDays(today(), 1);
  } else {
    p.lv = Math.min(6, p.lv + 1);
    p.due = addDays(today(), GAP[p.lv]);
    if (p.wrong > 0 && p.lv >= 3) p.wrong = Math.max(0, p.wrong - 1);
  }
  S.prog[w.id] = p;
  const gain = level === 2 ? 10 : level === 1 ? 5 : 2;
  S.xp += gain;
  todayLog().xp = (todayLog().xp || 0) + gain;
  save();
}

function streak() {
  let c = 0;
  let d = today();
  while (S.log[d] && (S.log[d].n > 0 || S.log[d].r > 0)) {
    c++;
    d = addDays(d, -1);
  }
  return c;
}

// ===== 视图状态 =====
let V = "home";
let Q = [];
let QMode = "normal"; // normal | extra | mistakes
let cur = null;
let flip = false;
const A = document.getElementById("app");

function setView(v) {
  V = v;
  if (v !== "learn") { Q = []; cur = null; }
  render();
}

function render() {
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("a", b.dataset.v === V));
  ({ home, learn, game, plan, set })[V]();
}

// ===== 1. 首页 =====
function home() {
  const L = todayLog();
  const w = curWeek();
  const P = buildPlan();
  const p = P[Math.min(w, P.length) - 1] || P[0];
  const tgt = p.newCum;
  const have = learned();
  const bl = backlog();
  const od = overdueWeeks();
  const we = dow() >= 6;
  const wkStart = days(START, today()) < 0;
  const dueCnt = due().length;
  const errCnt = mistakes().length;
  const qt = quotaTotal();

  A.innerHTML = `
    <div class="card highlight">
      <div class="between">
        <div>
          <div class="sm">距机考 ${esc(S.exam)}</div>
          <h2 style="margin:2px 0">还剩 ${Math.max(0, days(today(), S.exam))} 天</h2>
        </div>
        <div style="text-align:right">
          <div class="badge" style="background:rgba(255,255,255,.2);color:#fff">${getRank(S.xp)}</div>
          <div class="sm" style="margin-top:4px">🔥 连续 ${streak()} 天 · ⭐ ${S.xp} XP</div>
        </div>
      </div>
      <div class="bar white"><i style="width:${Math.min(100, (have / WORDS.length) * 100)}%"></i></div>
      <div class="between sm"><span>总词库进度 ${have} / ${WORDS.length}</span><span>已掌握(Lv4+) ${mastered()}</span></div>
    </div>

    ${(bl > 0 && we) || od.length ? `
      <div class="card danger">
        <div class="between"><b>⚠ 周末强制清理</b><span class="badge no">必须清零</span></div>
        <p style="margin:8px 0 0;font-size:14px">
          ${bl > 0 ? `• 本周欠新词 <b>${bl}</b> 个（周六分配一半，周日必须清零）<br>` : ""}
          ${od.length ? `• 未达标的往周：第 <b>${od.join("、")}</b> 周，请补完并在「计划」页达标` : ""}
        </p>
      </div>
    ` : (bl > 0 ? `<div class="card"><span class="badge warn">欠账提醒</span> <span class="sm">当前累计欠新词 ${bl} 个，已全部顺延排入本周末清理。</span></div>` : "")}

    <div class="card">
      <div class="between">
        <h3>今日学习任务</h3>
        <span class="badge">${wkStart ? "热身期" : "第 " + w + " 周 · " + p.ph}</span>
      </div>
      <p style="margin:6px 0">新词 <b>${L.n} / ${qt}</b> · 待复习 <b>${dueCnt}</b> · 已复习 <b>${L.r}</b></p>
      <div class="bar"><i style="width:${qt ? Math.min(100, (L.n / qt) * 100) : 100}%"></i></div>
      <div class="row" style="margin-top:12px">
        <button class="grow" onclick="startLearn('normal')">📖 开始背词</button>
        ${errCnt ? `<button class="grow warn" onclick="startLearn('mistakes')">❗ 错题本 (${errCnt})</button>` : ""}
      </div>
    </div>

    <div class="card">
      <div class="between">
        <h3>本周目标清单</h3>
        <span class="sm">新词 ${have}/${tgt}</span>
      </div>
      ${p.tasks.map((t, idx) => {
        const checked = !!(S.weekTasks[w] && S.weekTasks[w][idx]);
        return `<label class="chk"><input type="checkbox" ${checked ? "checked" : ""} onchange="toggleTask(${w},${idx},this.checked)"><span>${esc(t)}</span></label>`;
      }).join("")}
    </div>

    <div class="card">
      <h3>每日作息节奏</h3>
      <div class="sm">
        🚇 <b>早通勤 07:00–09:00</b>（30-40分钟）：清待复习 + 学一半新词（可切静音）<br>
        🚇 <b>晚通勤 17:30–19:00</b>（30-40分钟）：学完新词 + 玩 2 局闯关巩固<br>
        🏠 <b>周末上午</b>（各 2 小时）：清零欠账 + 周日小测 ≥85% + 语法/听说读写专项
      </div>
    </div>
  `;
}

function toggleTask(w, idx, val) {
  if (!S.weekTasks[w]) S.weekTasks[w] = {};
  S.weekTasks[w][idx] = val;
  save();
}

// ===== 2. 背词（支持地铁静音 + 电脑快捷键）=====
function startLearn(mode) {
  QMode = mode || "normal";
  if (QMode === "mistakes") {
    Q = [...mistakes()];
  } else if (QMode === "extra") {
    Q = [...fresh().slice(0, 10)];
  } else {
    Q = [...due(), ...fresh().slice(0, quotaLeft())];
  }
  cur = Q[0] || null;
  flip = false;
  V = "learn";
  render();
}

function learn() {
  if (!cur) {
    if (Q.length) { cur = Q[0]; flip = false; }
    else if (QMode === "normal") {
      const q = [...due(), ...fresh().slice(0, quotaLeft())];
      if (q.length) { Q = q; cur = Q[0]; flip = false; }
    }
  }
  if (!cur) {
    A.innerHTML = `
      <div class="card" style="text-align:center;padding:28px 16px">
        <div style="font-size:48px">🎉</div>
        <h2>${QMode === "mistakes" ? "错题已全部清零！" : "今日背词已完成！"}</h2>
        <p class="sm">今日新词 ${todayLog().n} 个 · 复习 ${todayLog().r} 个 · 今日获得 ${todayLog().xp || 0} XP</p>
        <div class="row" style="margin-top:16px">
          <button class="grow" onclick="setView('game')">🎮 去玩闯关游戏</button>
          <button class="grow g" onclick="startLearn('extra')">➕ 再加练 10 个新词</button>
        </div>
      </div>
    `;
    return;
  }

  const isNew = !S.prog[cur.id];
  const isPhonetic = cur.e && cur.e.startsWith("/");
  const tagText = QMode === "mistakes" ? "❗错题巩固" : isNew ? "🆕 新词" : "🔁 复习";

  A.innerHTML = `
    <div class="card">
      <div class="between">
        <span class="badge ${QMode === "mistakes" ? "no" : isNew ? "" : "ok"}">${tagText} · 剩余 ${Q.length}</span>
        <button class="sm-btn g" onclick="S.autoSpeak=!S.autoSpeak;save();learn()">${S.autoSpeak ? "🔊 自动发音:开" : "🔇 静音模式"}</button>
      </div>
      <div class="big-word" onclick="speak(cur.w)">${esc(cur.w)} <span style="font-size:20px">🔊</span></div>
      ${isPhonetic ? `<div class="phonetic">${esc(cur.e)}</div>` : ""}
      ${cur.t ? `<div class="sm" style="text-align:center">${esc(cur.t)}</div>` : ""}

      ${flip ? `
        <hr style="border:0;border-top:1px solid #f1f5f9;margin:14px 0">
        <div class="meaning">${esc(cur.m)}</div>
        ${!isPhonetic && cur.e ? `<div class="example">${esc(cur.e)}</div>` : ""}
        <div class="row" style="margin-top:16px">
          <button class="grow no" onclick="ans(0)">不认识 <span class="kbd pc-only">1</span></button>
          <button class="grow warn" onclick="ans(1)">模糊 <span class="kbd pc-only">2</span></button>
          <button class="grow ok" onclick="ans(2)">认识 <span class="kbd pc-only">3</span></button>
        </div>
      ` : `
        <button style="width:100%;margin-top:18px;padding:15px" onclick="flipCard()">显示释义 <span class="kbd pc-only">Space</span></button>
      `}
      <div class="sm pc-only" style="text-align:center;margin-top:10px">快捷键：Space 翻面 · 1/2/3 评分 · R 朗读</div>
    </div>
  `;
}

function flipCard() {
  flip = true;
  if (S.autoSpeak && cur) speak(cur.w);
  learn();
}

function ans(lv) {
  if (!cur) return;
  grade(cur, lv);
  const w = Q.shift();
  if (lv === 0) Q.push(w);
  cur = Q[0] || null;
  flip = false;
  learn();
}

// ===== 3. 游戏 & 周日小测 =====
let GS = null;

function game() {
  if (GS) return renderGame();
  const lastQuiz = S.quizHistory.slice(-1)[0];
  A.innerHTML = `
    <div class="card">
      <div class="between"><h3>🎮 趣味闯关</h3><span class="badge">⭐ ${S.xp} XP</span></div>
      <p class="sm">优先抽取你已学过或本周范围的单词，答对连击翻倍加分，答错自动记入错题本。</p>
    </div>
    <div class="grid2">
      <div class="card">
        <h3>⚡ 极速连击</h3>
        <p class="sm">10 题选词挑战，3 颗心生命值，连击越高 XP 越高。</p>
        <button style="width:100%" onclick="startGame('combo')">开始挑战</button>
      </div>
      <div class="card">
        <h3>🎧 听音辨词</h3>
        <p class="sm">戴耳机通勤最合适！听英式发音选出对应单词和中文。</p>
        <button style="width:100%" onclick="startGame('listen')">开始听音</button>
      </div>
      <div class="card">
        <h3>⌨️ 机考拼写</h3>
        <p class="sm">看中文与首字母提示拼写单词，专治机考拼写丢分。</p>
        <button style="width:100%" onclick="startGame('spell')">开始拼写</button>
      </div>
      <div class="card">
        <h3>📝 周日小测（必过）</h3>
        <p class="sm">20 题测试，正确率 ≥ 85%（17/20）即判定本周词汇过关。</p>
        ${lastQuiz ? `<p class="sm">上次：${lastQuiz.date} · ${lastQuiz.score}/${lastQuiz.total} ${lastQuiz.pass ? "✅通过" : "❌未过"}</p>` : ""}
        <button class="ok" style="width:100%" onclick="startGame('quiz')">开始周日小测</button>
      </div>
    </div>
  `;
}

function getGamePool() {
  const learnedList = WORDS.filter((w) => S.prog[w.id]);
  if (learnedList.length >= 20) return learnedList;
  const w = curWeek();
  const upto = Math.min(WORDS.length, Math.max(40, perWeek() * w));
  return WORDS.slice(0, upto);
}

function makeChoices(target) {
  const opts = [target];
  while (opts.length < 4) {
    const x = WORDS[Math.floor(Math.random() * WORDS.length)];
    if (!opts.some((o) => o.id === x.id)) opts.push(x);
  }
  return opts.sort(() => Math.random() - 0.5);
}

function startGame(mode) {
  const pool = getGamePool().slice().sort(() => Math.random() - 0.5);
  const total = mode === "quiz" ? 20 : 10;
  const items = [];
  while (items.length < total && pool.length) {
    items.push(pool[items.length % pool.length]);
  }
  GS = {
    mode,
    items,
    idx: 0,
    score: 0,
    combo: 0,
    lives: mode === "combo" ? 3 : 99,
    xpEarned: 0,
    wrongs: [],
    answered: false,
    opts: null
  };
  GS.opts = makeChoices(GS.items[0]);
  if (mode === "listen") speak(GS.items[0].w);
  renderGame();
}

function renderGame() {
  if (GS.idx >= GS.items.length || GS.lives <= 0) {
    const total = GS.items.length;
    const rate = Math.round((GS.score / total) * 100);
    const pass = rate >= 85;
    if (GS.mode === "quiz") {
      const w = curWeek();
      S.quizHistory.push({ date: today(), week: w, score: GS.score, total, pass });
      if (pass) {
        if (!S.weekTasks[w]) S.weekTasks[w] = {};
        S.weekTasks[w][2] = true; // 自动勾选周日小测
      }
      save();
    }
    A.innerHTML = `
      <div class="card" style="text-align:center;padding:24px 16px">
        <div style="font-size:44px">${GS.lives <= 0 ? "💔" : pass ? "🏆" : "💪"}</div>
        <h2>${GS.mode === "quiz" ? (pass ? "周日小测通过！" : "未达 85%，请再来一次") : "本局结束"}</h2>
        <p>答对 <b>${GS.score} / ${total}</b>（${rate}%） · 获得 <b>+${GS.xpEarned} XP</b></p>
        ${GS.wrongs.length ? `<div style="text-align:left;margin-top:12px"><b>错题回顾（已加入错题本）：</b>${GS.wrongs.map((x) => `<div class="sm">• <b>${esc(x.w)}</b>：${esc(x.m)}</div>`).join("")}</div>` : ""}
        <div class="row" style="margin-top:16px">
          <button class="grow" onclick="startGame('${GS.mode}')">再来一局</button>
          <button class="grow g" onclick="GS=null;game()">返回大厅</button>
        </div>
      </div>
    `;
    return;
  }

  const item = GS.items[GS.idx];
  const header = `
    <div class="between" style="margin-bottom:10px">
      <span class="badge">第 ${GS.idx + 1} / ${GS.items.length} 题</span>
      <span>${GS.mode === "combo" ? "❤️".repeat(GS.lives) + " · 🔥" + GS.combo + "连击" : "得分 " + GS.score}</span>
      <button class="sm-btn g" onclick="GS=null;game()">退出</button>
    </div>
  `;

  if (GS.mode === "spell") {
    const hint = item.w[0] + " " + "_ ".repeat(Math.max(1, item.w.length - 2)) + (item.w.length > 1 ? item.w.slice(-1) : "");
    A.innerHTML = `
      <div class="card">
        ${header}
        <div class="meaning">${esc(item.m)}</div>
        <div class="phonetic">提示：${esc(hint)}（${item.w.length} 字母） <button class="sm-btn g" onclick="speak('${esc(item.w)}')">🔊</button></div>
        <input id="sp-in" placeholder="输入英文单词后回车" autocomplete="off" autocapitalize="none" spellcheck="false">
        <button style="width:100%;margin-top:10px" onclick="checkSpell()">提交</button>
        <div id="sp-fb" style="margin-top:10px;text-align:center"></div>
      </div>
    `;
    const inp = document.getElementById("sp-in");
    inp.focus();
    inp.onkeydown = (e) => { if (e.key === "Enter") checkSpell(); };
    return;
  }

  A.innerHTML = `
    <div class="card">
      ${header}
      ${GS.mode === "listen" ? `
        <div style="text-align:center;margin:20px 0">
          <button style="font-size:20px;padding:16px 28px" onclick="speak('${esc(item.w)}')">🔊 再听一遍</button>
        </div>
      ` : `
        <div class="big-word" onclick="speak('${esc(item.w)}')">${esc(item.w)} <span style="font-size:18px">🔊</span></div>
      `}
      ${GS.opts.map((o) => `
        <button class="opt" onclick="pickGame('${o.id}',this)">
          ${GS.mode === "listen" ? `<b>${esc(o.w)}</b> · ${esc(o.m)}` : esc(o.m)}
        </button>
      `).join("")}
    </div>
  `;
}

function recordWrong(item) {
  GS.wrongs.push(item);
  const p = S.prog[item.id] || { lv: 0, due: today(), wrong: 0 };
  p.wrong = (p.wrong || 0) + 1;
  p.due = today();
  S.prog[item.id] = p;
  save();
}

function pickGame(id, btn) {
  if (GS.answered) return;
  GS.answered = true;
  const item = GS.items[GS.idx];
  if (id === item.id) {
    btn.classList.add("right");
    GS.score++;
    GS.combo++;
    const bonus = GS.mode === "combo" ? Math.min(20, 5 + GS.combo * 2) : 6;
    GS.xpEarned += bonus;
    S.xp += bonus;
    save();
  } else {
    btn.classList.add("wrong");
    GS.combo = 0;
    if (GS.mode === "combo") GS.lives--;
    recordWrong(item);
  }
  setTimeout(() => {
    GS.idx++;
    GS.answered = false;
    if (GS.idx < GS.items.length) {
      GS.opts = makeChoices(GS.items[GS.idx]);
      if (GS.mode === "listen") speak(GS.items[GS.idx].w);
    }
    renderGame();
  }, 550);
}

function checkSpell() {
  if (GS.answered) return;
  const inp = document.getElementById("sp-in");
  const val = (inp.value || "").trim().toLowerCase();
  const item = GS.items[GS.idx];
  const fb = document.getElementById("sp-fb");
  GS.answered = true;
  if (val === item.w.toLowerCase()) {
    GS.score++;
    GS.xpEarned += 12;
    S.xp += 12;
    save();
    fb.innerHTML = `<span class="badge ok">✅ 正确！+12 XP</span>`;
  } else {
    recordWrong(item);
    fb.innerHTML = `<span class="badge no">❌ 正确答案：${esc(item.w)}</span>`;
  }
  setTimeout(() => {
    GS.idx++;
    GS.answered = false;
    renderGame();
  }, 850);
}

// ===== 4. 全程计划 =====
function plan() {
  const P = buildPlan();
  const w = curWeek();
  const curP = P[Math.min(w, P.length) - 1] || P[0];
  const bl = backlog();

  A.innerHTML = `
    <div class="card">
      <div class="between"><h3>📅 备考全程路线</h3><span class="badge">共 ${P.length} 周 · 含 2 周缓冲</span></div>
      <p class="sm">第 ${w} 周（${esc(curP.ph)}）：工作日按日额度学，未完成的全部堆到周六/周日强制清零。完成后点击下方达标按钮。</p>
      <div class="row">
        <button class="grow ok" onclick="markWeek(${w})">✅ 标记第 ${w} 周达标</button>
        ${overdueWeeks().length ? `<button class="grow warn" onclick="markWeek(${overdueWeeks()[0]})">补完第 ${overdueWeeks()[0]} 周</button>` : ""}
      </div>
      ${bl > 0 ? `<p class="sm" style="color:var(--no);margin-top:8px">⚠ 提示：本周词汇尚欠 ${bl} 个，请先在「背词」清零。</p>` : ""}
    </div>

    <div class="card">
      <table>
        <tr><th>周</th><th>起始</th><th>阶段</th><th>核心目标</th></tr>
        ${P.map((p) => {
          const done = !!S.weekDone[p.n];
          const late = p.n < w && !done;
          return `<tr class="${p.n === w ? "cur" : late ? "late" : ""}">
            <td>${p.n}${done ? "✅" : late ? "⚠" : ""}</td>
            <td>${p.start.slice(5)}</td>
            <td>${esc(p.ph)}</td>
            <td>${p.tasks.map(esc).join("；")}</td>
          </tr>`;
        }).join("")}
      </table>
    </div>
  `;
}

function markWeek(wk) {
  S.weekDone[wk] = true;
  save();
  plan();
}

// ===== 5. 设置 & GitHub Gist 云同步 =====
function set() {
  const errs = mistakes();
  A.innerHTML = `
    <div class="card">
      <h3>☁️ 多设备云同步（GitHub 免费账号）</h3>
      <p class="sm">手机、iPad、电脑填入同一个 GitHub Token，即可把学习进度同步到你的私有 Gist。</p>
      <details style="margin-bottom:10px">
        <summary class="sm" style="cursor:pointer;color:var(--p)">点我看 3 步获取 GitHub Token</summary>
        <ol class="sm" style="padding-left:18px">
          <li>登录 GitHub → 右上角头像 → Settings → 左侧最底 Developer settings</li>
          <li>选 Personal access tokens → Tokens (classic) → Generate new token (classic)</li>
          <li>只勾选 <b>gist</b> 一项，生成后复制粘贴到下方即可（建议保存好 Token）</li>
        </ol>
      </details>
      <input type="password" id="gtok" value="${esc(S.sync.token || "")}" placeholder="粘贴 ghp_... Token">
      <div class="row" style="margin-top:10px">
        <button class="grow" onclick="syncUp()">⬆ 上传到云端</button>
        <button class="grow ok" onclick="syncDown()">⬇ 从云端拉取</button>
      </div>
      <div id="sync-msg" class="sm" style="margin-top:8px">${S.sync.lastSync ? "上次同步：" + esc(S.sync.lastSync) : "尚未同步"}</div>
    </div>

    <div class="card">
      <h3>⚙️ 学习设置</h3>
      <div class="row">
        <div class="grow"><div class="sm">目标考试日期</div><input type="date" id="ex" value="${esc(S.exam)}"></div>
        <div class="grow"><div class="sm">工作日每日新词（0=自动 ${Math.ceil(perWeek() / 7)}）</div><input type="number" id="pd" value="${S.perDay}"></div>
      </div>
      <button style="margin-top:10px" onclick="saveCfg()">保存设置</button>
    </div>

    <div class="card">
      <h3>❗ 错题本管理（${errs.length} 词）</h3>
      ${errs.length ? `
        <div class="sm" style="max-height:140px;overflow:auto;margin-bottom:8px">
          ${errs.slice(0, 40).map((w) => `• <b>${esc(w.w)}</b>：${esc(w.m)}`).join("<br>")}
          ${errs.length > 40 ? "<br>...其余请在「背词 → 错题本」查看" : ""}
        </div>
        <button class="sm-btn warn" onclick="startLearn('mistakes')">立即复习错题</button>
      ` : `<p class="sm">暂无错题，继续保持！</p>`}
    </div>

    <div class="card">
      <h3>📥 追加自定义词表</h3>
      <p class="sm">每行格式：<code>单词|中文释义|例句</code>（例句可省略）。当前总词库 ${WORDS.length} 词。</p>
      <textarea id="imp" placeholder="resilient|有韧性的|She is resilient."></textarea>
      <button style="margin-top:8px" onclick="importWords()">导入词表</button>
    </div>

    <div class="card">
      <h3>💾 本地备份 / 迁移</h3>
      <div class="row" style="margin-bottom:8px">
        <button class="grow g" onclick="exportJson()">导出 JSON</button>
        <button class="grow g" onclick="importJson()">导入 JSON</button>
      </div>
      <textarea id="io" placeholder="点导出生成备份文本，或粘贴备份文本后点导入"></textarea>
    </div>
  `;
}

function saveCfg() {
  S.exam = document.getElementById("ex").value || DEFAULT_EXAM;
  S.perDay = Math.max(0, parseInt(document.getElementById("pd").value || "0", 10));
  save();
  alert("设置已保存");
}

function importWords() {
  const txt = document.getElementById("imp").value;
  const ex = new Set(WORDS.map((w) => w.w.toLowerCase()));
  let n = 0;
  txt.split("\n").forEach((line) => {
    const [w, m, e] = line.split("|").map((s) => s && s.trim());
    if (w && m && !ex.has(w.toLowerCase())) {
      S.customWords.push({ id: "u" + Date.now() + "_" + n++, w, m, e: e || "", t: "自定义词表" });
      ex.add(w.toLowerCase());
    }
  });
  WORDS = buildWordBank();
  save();
  alert("成功导入 " + n + " 个新词");
  set();
}

function exportJson() {
  document.getElementById("io").value = JSON.stringify(S);
}

function importJson() {
  try {
    const parsed = JSON.parse(document.getElementById("io").value);
    S = { ...defaultState(), ...parsed };
    WORDS = buildWordBank();
    save();
    alert("进度恢复成功");
    set();
  } catch (e) {
    alert("JSON 格式有误");
  }
}

async function findOrCreateGist(token) {
  if (S.sync.gistId) return S.sync.gistId;
  const res = await fetch("https://api.github.com/gists?per_page=50", {
    cache: "no-store",
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
  });
  if (!res.ok) throw new Error("Token 无效或网络失败 (" + res.status + ")");
  const list = await res.json();
  const found = list.find((g) => g.files && g.files["ielts-app-progress.json"]);
  if (found) return found.id;
  const create = await fetch("https://api.github.com/gists", {
    method: "POST",
    cache: "no-store",
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    body: JSON.stringify({
      description: "IELTS 6.5 闯关学习进度",
      public: false,
      files: { "ielts-app-progress.json": { content: JSON.stringify(exportSyncPayload()) } }
    })
  });
  if (!create.ok) throw new Error("创建 Gist 失败 (" + create.status + ")");
  const created = await create.json();
  return created.id;
}

function exportSyncPayload() {
  const copy = { ...S, sync: { gistId: S.sync.gistId, lastSync: S.sync.lastSync } }; // 不同步 token 本身
  return copy;
}

async function syncUp() {
  const token = (document.getElementById("gtok").value || "").trim();
  const msg = document.getElementById("sync-msg");
  if (!token) return alert("请先填写 GitHub Token");
  S.sync.token = token;
  msg.textContent = "正在上传...";
  try {
    const gid = await findOrCreateGist(token);
    S.sync.gistId = gid;
    S.sync.lastSync = new Date().toLocaleString() + `（已学 ${learned()} 词 · ${S.xp} XP）`;
    save();
    const res = await fetch("https://api.github.com/gists/" + gid, {
      method: "PATCH",
      cache: "no-store",
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
      body: JSON.stringify({ files: { "ielts-app-progress.json": { content: JSON.stringify(exportSyncPayload()) } } })
    });
    if (!res.ok) throw new Error("上传失败 (" + res.status + ")");
    msg.textContent = "✅ 上传成功：" + S.sync.lastSync;
  } catch (e) {
    msg.textContent = "❌ " + e.message;
  }
}

async function syncDown() {
  const token = (document.getElementById("gtok").value || "").trim();
  const msg = document.getElementById("sync-msg");
  if (!token) return alert("请先填写 GitHub Token");
  S.sync.token = token;
  msg.textContent = "正在拉取...";
  try {
    const gid = await findOrCreateGist(token);
    const res = await fetch("https://api.github.com/gists/" + gid, {
      cache: "no-store",
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" }
    });
    if (!res.ok) throw new Error("拉取失败 (" + res.status + ")");
    const data = await res.json();
    const file = data.files && data.files["ielts-app-progress.json"];
    if (!file || !file.content) throw new Error("云端暂无进度文件");
    const remote = JSON.parse(file.content);
    S = { ...defaultState(), ...remote, sync: { token, gistId: gid, lastSync: "" } };
    S.sync.lastSync = new Date().toLocaleString() + `（已学 ${learned()} 词 · ${S.xp} XP）`;
    WORDS = buildWordBank();
    save();
    set();
  } catch (e) {
    msg.textContent = "❌ " + e.message;
  }
}

// ===== 导航与电脑键盘快捷键 =====
document.querySelectorAll("nav button").forEach((b) => (b.onclick = () => setView(b.dataset.v)));
document.addEventListener("keydown", (e) => {
  if (V !== "learn" || !cur) return;
  if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
  if (e.code === "Space" && !flip) { e.preventDefault(); flipCard(); }
  else if (flip && e.key === "1") ans(0);
  else if (flip && e.key === "2") ans(1);
  else if (flip && e.key === "3") ans(2);
  else if (e.key === "r" || e.key === "R") speak(cur.w);
});

render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
