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
    const rich = (window.SEED_RICH || {})[w] || [];
    return {
      id: "s" + i,
      w,
      m,
      p: rich[0] || "",
      e: e || "",
      col: rich[1] || "",
      syn: rich[2] || "",
      tip: rich[3] || "",
      t: "基础核心词"
    };
  });

const START = "2026-12-07";
const DEFAULT_EXAM = "2027-09-25";
const KEY = "ielts_v2";
const OLD_KEY = "ielts_v1";

function defaultState() {
  return {
    prog: {},
    focus: {}, // 模糊/不会 攻坚池: { [wordId]: { reason, at } }
    wordCache: {}, // 在线词典拉取缓存 + 个人笔记: { [wordLower]: { syn, col, ex, note } }
    log: {}, // { [YYYY-MM-DD]: { n, r, xp, newIds: [], curveRound: 0, lastCurveAt: 0 } }
    xp: 0,
    exam: DEFAULT_EXAM,
    perDay: 0,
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

// 自动兼容迁移：把更新前点过「不会/模糊」(lv<=1) 的词补进攻坚池，并补全今日新词列表
(function migrateLegacyFocusAndToday() {
  let changed = false;
  if (!S.focus) { S.focus = {}; changed = true; }
  for (const [id, p] of Object.entries(S.prog || {})) {
    if (p && p.lv <= 1 && !S.focus[id]) {
      S.focus[id] = { reason: p.lv === 0 ? "不会" : "模糊", at: Date.now() };
      changed = true;
    }
  }
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const L = S.log && S.log[d];
  if (L && L.n > 0 && (!L.newIds || L.newIds.length === 0)) {
    const ids = Object.keys(S.prog || {});
    L.newIds = ids.slice(-L.n);
    changed = true;
  }
  if (changed) save();
})();

function buildWordBank() {
  const map = new Map();
  SEED.forEach((item) => map.set(item.w.toLowerCase(), item));
  (window.EXTRA || []).forEach((item) => {
    if (!item || !item.w) return;
    const k = item.w.trim().toLowerCase();
    const existing = map.get(k);
    if (existing) {
      if (!existing.p && item.e) existing.p = item.e;
    } else {
      map.set(k, {
        id: item.id,
        w: item.w,
        m: item.m,
        p: item.e || "",
        e: "",
        col: "",
        syn: "",
        tip: "",
        t: item.t || "雅思真经"
      });
    }
  });
  (S.customWords || []).forEach((item) => {
    if (!item || !item.w) return;
    const k = item.w.trim().toLowerCase();
    if (!map.has(k)) map.set(k, item);
  });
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
function todayLog() {
  if (!S.log[today()]) S.log[today()] = { n: 0, r: 0, xp: 0, newIds: [], curveRound: 0, lastCurveAt: 0 };
  const L = S.log[today()];
  if (!L.newIds) L.newIds = [];
  if (typeof L.curveRound !== "number") L.curveRound = 0;
  return L;
}
const learned = () => Object.keys(S.prog).length;
const mastered = () => Object.values(S.prog).filter((p) => p.lv >= 4).length;

function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = 0.88;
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
  let curR = tiers[0][1];
  for (const [need, name] of tiers) if (xp >= need) curR = name;
  return curR;
}

// ===== 音标解析与词根词缀助记引擎（100% 离线可用）=====
const IPA_MAP = new Map((window.IPA_LIST || []).map((x) => [x.s, x]));
const IPA_KEYS = (window.IPA_LIST || []).map((x) => x.s).sort((a, b) => b.length - a.length);

function extractIPASymbols(phonetic) {
  if (!phonetic) return [];
  const clean = phonetic.replace(/[\/ˈˌ()\[\]\s]/g, "").replace(/g/g, "ɡ");
  const out = [];
  let i = 0;
  while (i < clean.length) {
    let matched = null;
    for (const k of IPA_KEYS) {
      if (clean.startsWith(k, i)) { matched = k; break; }
    }
    if (matched) {
      if (!out.includes(matched)) out.push(matched);
      i += matched.length;
    } else {
      i++;
    }
  }
  return out;
}

const AFFIX_RULES = [
  [/^un|^in|^im|^il|^ir|^dis/, "否定/相反前缀（不、无、相反）"],
  [/^re/, "前缀 re-：再次、向后、返回"],
  [/^pre|^pro/, "前缀 pre-/pro-：提前 / 向前"],
  [/^sub/, "前缀 sub-：在下面、次级"],
  [/^super|^over/, "前缀 super-/over-：超越、过度"],
  [/^trans/, "前缀 trans-：跨越、转变"],
  [/^inter/, "前缀 inter-：在…之间、相互"],
  [/^con|^com|^col/, "前缀 con-/com-：共同、一起"],
  [/^de/, "前缀 de-：向下、离开、去除"],
  [/^ex|^e(?=[a-z])/, "前缀 ex-/e-：向外、出来"],
  [/^hydro/, "词根 hydro-：水（如氢气、水圈）"],
  [/^geo/, "词根 geo-：地球、土地"],
  [/^bio/, "词根 bio-：生命、生物"],
  [/^eco/, "词根 eco-：生态、环境"],
  [/^chron/, "词根 chron-：时间"],
  [/^therm/, "词根 therm-：热、温度"],
  [/tion$|sion$/, "后缀 -tion/-sion：名词后缀（表示行为或结果）"],
  [/ment$/, "后缀 -ment：名词后缀（表示状态或结果）"],
  [/able$|ible$/, "后缀 -able/-ible：形容词后缀（可…的、能…的）"],
  [/ous$|ful$/, "后缀 -ous/-ful：形容词后缀（充满…的）"],
  [/less$/, "后缀 -less：形容词后缀（没有…的）"],
  [/ize$|ise$|fy$/, "后缀 -ize/-ise/-fy：动词后缀（使…化）"],
  [/ly$/, "后缀 -ly：副词后缀（…地）"],
  [/ology$/, "后缀 -ology：…学（学科名词）"]
];

function splitSyllables(word) {
  return word.toLowerCase().replace(/[^a-z]/g, "").replace(/([bcdfghjklmnpqrstvwxyz])([bcdfghjklmnpqrstvwxyz][aeiouy])/g, "$1-$2").replace(/([aeiouy])([bcdfghjklmnpqrstvwxyz][aeiouy])/g, "$1-$2");
}

function getWordHelper(wObj) {
  const cached = S.wordCache[wObj.w.toLowerCase()] || {};
  const parts = [];
  const lower = wObj.w.toLowerCase();
  for (const [re, desc] of AFFIX_RULES) {
    if (re.test(lower)) parts.push(desc);
    if (parts.length >= 2) break;
  }
  const syl = splitSyllables(wObj.w);
  return {
    phonetic: wObj.p || cached.p || "",
    col: wObj.col || cached.col || "",
    syn: wObj.syn || cached.syn || "",
    ex: wObj.e || cached.ex || "",
    tip: wObj.tip || (parts.length ? `拆词助记（${syl}）：${parts.join("；")}` : `拼读拆解：${syl}（建议结合例句或大声跟读 3 遍记忆）`),
    note: cached.note || ""
  };
}

async function fetchWordOnline(wordStr) {
  const key = wordStr.toLowerCase();
  const btn = document.getElementById("dict-btn");
  if (btn) btn.textContent = "⏳ 查询中...";
  try {
    const res = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(key));
    if (!res.ok) throw new Error("未查到该词条");
    const data = await res.json();
    const entry = data[0] || {};
    const ph = (entry.phonetics || []).find((x) => x.text)?.text || entry.phonetic || "";
    const syns = new Set();
    const exs = [];
    (entry.meanings || []).forEach((m) => {
      (m.synonyms || []).forEach((s) => syns.add(s));
      (m.definitions || []).forEach((d) => {
        (d.synonyms || []).forEach((s) => syns.add(s));
        if (d.example && exs.length < 2) exs.push(d.example);
      });
    });
    const prev = S.wordCache[key] || {};
    S.wordCache[key] = {
      ...prev,
      p: prev.p || ph,
      syn: Array.from(syns).slice(0, 6).join(", "),
      ex: exs.join(" / ")
    };
    save();
    if (V === "learn") learn();
  } catch (e) {
    if (btn) btn.textContent = "❌ 离线或暂无该词条";
  }
}

function saveWordNote(wordStr) {
  const inp = document.getElementById("w-note");
  if (!inp) return;
  const key = wordStr.toLowerCase();
  S.wordCache[key] = { ...(S.wordCache[key] || {}), note: inp.value.trim() };
  save();
  alert("助记笔记已保存");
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
        "当日遗忘曲线复习 + 待复习清零",
        "模糊/不会攻坚池全部点「已学会」",
        "周日词汇小测 ≥ 85%"
      ];
      if (i > 6) tasks.push("基础语法每周 2 课（时态/从句/长难句）");
    } else if (i <= vocabW + 10) {
      ph = "听力+阅读";
      tasks = ["词汇每日复习保温", "听力精听 3 套 Section 1-2", "阅读每天 2 篇精读 + 同义替换"];
    } else if (i <= vocabW + 18) {
      ph = "写作+口语";
      tasks = ["词汇与错题保温", "小作文 2 篇 + 大作文 1 篇", "口语 Part 1-3 话题各练 2 个"];
    } else if (i <= total - buf) {
      ph = "真题冲刺";
      tasks = ["每周 1 套完整机考模拟", "口语全真模拟 1 次 + 错题复盘"];
    } else {
      ph = "考前缓冲";
      tasks = ["清零错题本与高频作文句型", "调整作息与机考心态"];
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

// ===== SRS、攻坚池与今日遗忘曲线 =====
const GAP = [0, 1, 2, 4, 7, 15, 30];
const due = () => WORDS.filter((w) => S.prog[w.id] && S.prog[w.id].due <= today());
const fresh = () => WORDS.filter((w) => !S.prog[w.id]);
const focusList = () => WORDS.filter((w) => S.focus[w.id]);
const mistakes = () => WORDS.filter((w) => (S.prog[w.id] && S.prog[w.id].wrong > 0) || S.focus[w.id]);
const todayCurveWords = () => {
  const ids = new Set(todayLog().newIds || []);
  const list = WORDS.filter((w) => ids.has(w.id));
  // 优先把在攻坚池或错过的词排前面
  return list.sort((a, b) => (S.focus[b.id] ? 1 : 0) - (S.focus[a.id] ? 1 : 0));
};

function grade(w, level) {
  // level: 0 不认识/不会, 1 模糊, 2 认识
  let p = S.prog[w.id] || { lv: 0, wrong: 0 };
  const isNew = !S.prog[w.id];
  const L = todayLog();
  if (isNew) {
    L.n++;
    if (!L.newIds.includes(w.id)) L.newIds.push(w.id);
  } else {
    L.r++;
  }

  if (level === 0) {
    p.lv = 0;
    p.wrong = (p.wrong || 0) + 1;
    p.due = today();
    S.focus[w.id] = { reason: "不会", at: Date.now() };
  } else if (level === 1) {
    p.lv = Math.max(1, p.lv);
    p.due = addDays(today(), 1);
    S.focus[w.id] = { reason: "模糊", at: Date.now() };
  } else {
    p.lv = Math.min(6, p.lv + 1);
    p.due = addDays(today(), GAP[p.lv]);
    if (p.wrong > 0 && p.lv >= 3) p.wrong = Math.max(0, p.wrong - 1);
  }
  S.prog[w.id] = p;
  const gain = level === 2 ? 10 : level === 1 ? 5 : 2;
  S.xp += gain;
  L.xp = (L.xp || 0) + gain;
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
let QMode = "normal"; // normal | extra | focus | curve
let cur = null;
let flip = false;
let showIPAHelp = false;
let activeIPATip = null;
let ipaCat = "全部";
const A = document.getElementById("app");

function setView(v) {
  V = v;
  if (v !== "learn") { Q = []; cur = null; }
  render();
}

function render() {
  document.querySelectorAll("nav button").forEach((b) => b.classList.toggle("a", b.dataset.v === V));
  ({ home, learn, ipa, game, plan, set })[V]();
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
  const focusCnt = focusList().length;
  const qt = quotaTotal();
  const curveReady = L.n > 0 && quotaLeft() === 0;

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
      <p style="margin:6px 0">新词 <b>${L.n} / ${qt}</b> · 待复习 <b>${dueCnt}</b> · 攻坚池 <b>${focusCnt}</b></p>
      <div class="bar"><i style="width:${qt ? Math.min(100, (L.n / qt) * 100) : 100}%"></i></div>
      <div class="row" style="margin-top:12px">
        <button class="grow" onclick="startLearn('normal')">📖 开始背词</button>
        ${focusCnt ? `<button class="grow warn" onclick="startLearn('focus')">🎯 攻克模糊/不会 (${focusCnt})</button>` : ""}
      </div>
      ${curveReady ? `
        <div class="detail-box" style="margin-top:12px;background:#eef2ff;border-color:#c7d2fe">
          <b>📈 今日 ${L.n} 词已学完！开启艾宾浩斯遗忘曲线复习：</b>
          <div style="margin:6px 0">
            <span class="curve-pill ${L.curveRound >= 1 ? "done" : "now"}">第1轮·刚学完</span>
            <span class="curve-pill ${L.curveRound >= 2 ? "done" : L.curveRound === 1 ? "now" : ""}">第2轮·30分钟后</span>
            <span class="curve-pill ${L.curveRound >= 3 ? "done" : L.curveRound === 2 ? "now" : ""}">第3轮·睡前巩固</span>
            <span class="curve-pill">1天→2天→4天→7天→15天→30天</span>
          </div>
          <button class="ok" style="width:100%" onclick="startLearn('curve')">🔄 开始第 ${L.curveRound + 1} 轮遗忘曲线复习 (${L.newIds.length} 词)</button>
        </div>
      ` : ""}
    </div>

    <div class="card">
      <div class="between">
        <h3>🔤 不会音标？先学 48 个国际音标</h3>
        <button class="sm-btn" onclick="setView('ipa')">进入音标课</button>
      </div>
      <p class="sm" style="margin:4px 0 0">每个音标都有口型提示 + 英式发音点读，背词时也能随时拆解当前单词的音标。</p>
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
  `;
}

function toggleTask(w, idx, val) {
  if (!S.weekTasks[w]) S.weekTasks[w] = {};
  S.weekTasks[w][idx] = val;
  save();
}

// ===== 2. 背词（含音标拆解、模糊/不会攻坚池、当天遗忘曲线复习）=====
function startLearn(mode) {
  QMode = mode || "normal";
  if (QMode === "focus") {
    Q = [...focusList()];
  } else if (QMode === "curve") {
    Q = [...todayCurveWords()];
  } else if (QMode === "extra") {
    Q = [...fresh().slice(0, 10)];
  } else {
    Q = [...due(), ...fresh().slice(0, quotaLeft())];
    // 如果今日新词和待复习都已清零，但还有模糊/不会词，直接无缝进入攻坚模式！
    if (Q.length === 0 && focusList().length > 0) {
      QMode = "focus";
      Q = [...focusList()];
    }
  }
  cur = Q[0] || null;
  flip = QMode === "focus"; // 攻坚模式直接展开助记/词组/同义词
  showIPAHelp = false;
  activeIPATip = null;
  V = "learn";
  render();
}

function learn() {
  if (!cur) {
    if (Q.length) { cur = Q[0]; flip = QMode === "focus"; }
    else if (QMode === "normal") {
      const q = [...due(), ...fresh().slice(0, quotaLeft())];
      if (q.length) { Q = q; cur = Q[0]; flip = false; }
      else if (focusList().length > 0) {
        QMode = "focus";
        Q = [...focusList()];
        cur = Q[0];
        flip = true;
      }
    }
  }

  const L = todayLog();
  const focusCnt = focusList().length;

  if (!cur) {
    if (QMode === "curve") {
      L.curveRound++;
      L.lastCurveAt = Date.now();
      S.xp += 15;
      save();
    }
    const title =
      QMode === "focus" ? "🎯 模糊/不会词已全部攻克！" :
      QMode === "curve" ? `📈 第 ${L.curveRound} 轮遗忘曲线复习完成！` :
      "🎉 今日背词已完成！";

    A.innerHTML = `
      <div class="card" style="text-align:center;padding:24px 16px">
        <div style="font-size:46px">${QMode === "focus" ? "🏆" : QMode === "curve" ? "🧠" : "🎉"}</div>
        <h2>${title}</h2>
        <p class="sm">今日新词 ${L.n} 个 · 复习 ${L.r} 个 · 遗忘曲线已复习 ${L.curveRound} 轮 · 今日 ${L.xp || 0} XP</p>

        ${focusCnt > 0 ? `
          <button class="warn" style="width:100%;margin-top:10px" onclick="startLearn('focus')">
            🎯 攻克「模糊 / 不会」生词（还有 ${focusCnt} 个未学会）
          </button>
        ` : ""}

        ${L.newIds.length > 0 && QMode !== "curve" ? `
          <button class="ok" style="width:100%;margin-top:10px" onclick="startLearn('curve')">
            📈 立即进行今日遗忘曲线巩固（第 ${L.curveRound + 1} 轮 · ${L.newIds.length} 词）
          </button>
        ` : ""}

        <div class="row" style="margin-top:10px">
          <button class="grow" onclick="setView('game')">🎮 去玩闯关游戏</button>
          <button class="grow g" onclick="startLearn('extra')">➕ 再加练 10 个新词</button>
        </div>
      </div>
    `;
    return;
  }

  const isNew = !S.prog[cur.id];
  const helper = getWordHelper(cur);
  const ipaSyms = extractIPASymbols(helper.phonetic);
  const focusInfo = S.focus[cur.id];
  const tagText =
    QMode === "focus" ? `🎯 攻坚中（上次:${focusInfo ? focusInfo.reason : "生词"}）` :
    QMode === "curve" ? `📈 遗忘曲线第 ${L.curveRound + 1} 轮` :
    isNew ? "🆕 新词" : "🔁 复习";

  A.innerHTML = `
    <div class="card">
      <div class="between">
        <span class="badge ${QMode === "focus" ? "no" : QMode === "curve" ? "ok" : isNew ? "" : "ok"}">${tagText} · 剩余 ${Q.length}</span>
        <button class="sm-btn g" onclick="S.autoSpeak=!S.autoSpeak;save();learn()">${S.autoSpeak ? "🔊 自动发音:开" : "🔇 静音"}</button>
      </div>

      <div class="big-word" onclick="speak('${esc(cur.w)}')">${esc(cur.w)} <span style="font-size:20px">🔊</span></div>

      <div class="phonetic">
        ${helper.phonetic ? `<span>${esc(helper.phonetic)}</span>` : `<span class="sm">（暂无音标）</span>`}
        ${ipaSyms.length ? ` <button class="sm-btn g" onclick="showIPAHelp=!showIPAHelp;activeIPATip=null;learn()">🔤 ${showIPAHelp ? "收起音标" : "拆解音标"}</button>` : ""}
      </div>

      ${showIPAHelp && ipaSyms.length ? `
        <div class="detail-box" style="text-align:center">
          <div class="sm">点击下面单个音标听示范和看口型：</div>
          <div style="margin:6px 0">
            ${ipaSyms.map((s) => `<span class="ipa-chip" onclick="tapIPAChip('${esc(s)}')">/${esc(s)}/</span>`).join("")}
          </div>
          ${activeIPATip ? `
            <div style="background:#fff;padding:8px;border-radius:8px;text-align:left;font-size:13px">
              <b>/${esc(activeIPATip.s)}/（${esc(activeIPATip.g)}）</b>：${esc(activeIPATip.tip)}<br>
              例词：${activeIPATip.ex.map(([ew, ep]) => `<span style="color:var(--p);cursor:pointer;margin-right:10px" onclick="speak('${esc(ew)}')"><b>${esc(ew)}</b> ${esc(ep)} 🔊</span>`).join("")}
            </div>
          ` : ""}
        </div>
      ` : ""}

      ${cur.t ? `<div class="sm" style="text-align:center">${esc(cur.t)}</div>` : ""}

      ${flip || QMode === "focus" ? `
        <hr style="border:0;border-top:1px solid #f1f5f9;margin:12px 0">
        <div class="meaning">${esc(cur.m)}</div>

        <div class="detail-box">
          ${helper.col ? `<div><b>📌 常见词组：</b>${esc(helper.col)}</div>` : ""}
          ${helper.syn ? `<div><b>🔁 同义词：</b>${esc(helper.syn)}</div>` : ""}
          <div><b>💡 助记方法：</b>${esc(helper.tip)}</div>
          ${helper.ex ? `<div><b>📝 例句：</b><i>${esc(helper.ex)}</i></div>` : ""}
          ${helper.note ? `<div><b>✏️ 我的笔记：</b>${esc(helper.note)}</div>` : ""}
          ${QMode === "focus" ? `
            <div class="row" style="margin-top:8px">
              <button id="dict-btn" class="sm-btn g" onclick="fetchWordOnline('${esc(cur.w)}')">🌐 查更多同义词/例句</button>
              <button class="sm-btn g" onclick="const d=document.getElementById('note-box');d.style.display=d.style.display==='none'?'block':'none'">✏️ 写自己的助记</button>
            </div>
            <div id="note-box" style="display:none;margin-top:8px">
              <input id="w-note" value="${esc(helper.note)}" placeholder="输入你的联想记忆口诀...">
              <button class="sm-btn" style="margin-top:6px" onclick="saveWordNote('${esc(cur.w)}')">保存笔记</button>
            </div>
          ` : ""}
        </div>

        ${QMode === "focus" ? `
          <div class="row" style="margin-top:12px">
            <button class="grow warn" onclick="focusNext(false)">🔄 还没记住，继续留着</button>
            <button class="grow ok" onclick="focusNext(true)">✅ 已学会（移出攻坚池）</button>
          </div>
        ` : QMode === "curve" ? `
          <div class="row" style="margin-top:12px">
            <button class="grow no" onclick="curveNext(false)">忘了（放回攻坚池）</button>
            <button class="grow ok" onclick="curveNext(true)">记得！过下一词</button>
          </div>
        ` : `
          <div class="row" style="margin-top:12px">
            <button class="grow no" onclick="ans(0)">不会 <span class="kbd pc-only">1</span></button>
            <button class="grow warn" onclick="ans(1)">模糊 <span class="kbd pc-only">2</span></button>
            <button class="grow ok" onclick="ans(2)">认识 <span class="kbd pc-only">3</span></button>
          </div>
          <div class="sm" style="text-align:center;margin-top:6px">点「不会 / 模糊」会自动抓进攻坚池反复练</div>
        `}
      ` : `
        <button style="width:100%;margin-top:16px;padding:15px" onclick="flipCard()">显示释义与助记 <span class="kbd pc-only">Space</span></button>
      `}
      <div class="sm pc-only" style="text-align:center;margin-top:8px">快捷键：Space 翻面 · 1/2/3 评分 · R 朗读</div>
    </div>
  `;
}

function tapIPAChip(sym) {
  const info = IPA_MAP.get(sym);
  if (!info) return;
  activeIPATip = info;
  if (info.ex && info.ex[0]) speak(info.ex[0][0]);
  learn();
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
  showIPAHelp = false;
  activeIPATip = null;
  learn();
}

function focusNext(masteredIt) {
  if (!cur) return;
  const w = Q.shift();
  if (masteredIt) {
    delete S.focus[w.id];
    const p = S.prog[w.id] || { lv: 0, wrong: 0 };
    p.lv = Math.max(1, p.lv);
    p.due = addDays(today(), 1);
    S.prog[w.id] = p;
    S.xp += 12;
    save();
  } else {
    Q.push(w);
  }
  cur = Q[0] || null;
  showIPAHelp = false;
  activeIPATip = null;
  learn();
}

function curveNext(remembered) {
  if (!cur) return;
  const w = Q.shift();
  if (remembered) {
    S.xp += 4;
  } else {
    S.focus[w.id] = { reason: "曲线遗忘", at: Date.now() };
    Q.push(w);
  }
  save();
  cur = Q[0] || null;
  flip = false;
  showIPAHelp = false;
  activeIPATip = null;
  learn();
}

// ===== 2.5 音标学习模块（48 个 IPA + 听音辨音小测）=====
let ipaQuiz = null;

function ipa() {
  if (ipaQuiz) return renderIPAQuiz();
  const cats = ["全部", "长元音", "短元音", "双元音", "清辅音", "浊辅音"];
  const list = (window.IPA_LIST || []).filter((x) => ipaCat === "全部" || x.g === ipaCat);

  A.innerHTML = `
    <div class="card">
      <div class="between">
        <h3>🔤 48 个国际音标入门</h3>
        <button class="sm-btn ok" onclick="startIPAQuiz()">🎧 音标辨音测验</button>
      </div>
      <p class="sm">先学会认音标，看到任何生词都能自己拼出来！点例词即可听英式发音。</p>
      <div class="row" style="margin-top:8px">
        ${cats.map((c) => `<button class="sm-btn ${ipaCat === c ? "" : "g"}" onclick="ipaCat='${c}';ipa()">${c}</button>`).join("")}
      </div>
    </div>

    <div class="grid2">
      ${list.map((x) => `
        <div class="card" style="margin-bottom:0">
          <div class="between">
            <span style="font-size:24px;font-weight:800;color:var(--p)">/${esc(x.s)}/</span>
            <span class="badge">${esc(x.g)}</span>
          </div>
          <p class="sm" style="margin:6px 0">${esc(x.tip)}</p>
          <div class="row">
            ${x.ex.map(([ew, ep]) => `
              <button class="sm-btn g grow" onclick="speak('${esc(ew)}')">${esc(ew)} ${esc(ep)} 🔊</button>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;
}

function startIPAQuiz() {
  const pool = window.IPA_LIST || [];
  const items = [];
  for (let i = 0; i < 8; i++) {
    const t = pool[Math.floor(Math.random() * pool.length)];
    const opts = [t];
    while (opts.length < 4) {
      const o = pool[Math.floor(Math.random() * pool.length)];
      if (!opts.includes(o)) opts.push(o);
    }
    opts.sort(() => Math.random() - 0.5);
    items.push({ t, opts });
  }
  ipaQuiz = { items, idx: 0, score: 0, answered: false };
  speak(items[0].t.ex[0][0]);
  renderIPAQuiz();
}

function renderIPAQuiz() {
  if (ipaQuiz.idx >= ipaQuiz.items.length) {
    const sc = ipaQuiz.score;
    ipaQuiz = null;
    A.innerHTML = `
      <div class="card" style="text-align:center;padding:24px">
        <div style="font-size:44px">🎧</div>
        <h2>音标测验完成：${sc} / 8</h2>
        <div class="row" style="margin-top:14px">
          <button class="grow" onclick="startIPAQuiz()">再测一次</button>
          <button class="grow g" onclick="ipa()">返回音标表</button>
        </div>
      </div>
    `;
    return;
  }
  const q = ipaQuiz.items[ipaQuiz.idx];
  const exWord = q.t.ex[0][0];
  A.innerHTML = `
    <div class="card">
      <div class="between">
        <span class="badge">音标测验 ${ipaQuiz.idx + 1} / 8</span>
        <button class="sm-btn g" onclick="ipaQuiz=null;ipa()">退出</button>
      </div>
      <div style="text-align:center;margin:18px 0">
        <button style="font-size:18px;padding:14px 24px" onclick="speak('${esc(exWord)}')">🔊 听词选音标（${esc(exWord)}）</button>
      </div>
      ${q.opts.map((o) => `
        <button class="opt" onclick="pickIPA('${esc(o.s)}',this)">/${esc(o.s)}/ — ${esc(o.g)}（${esc(o.tip.slice(0, 18))}…）</button>
      `).join("")}
    </div>
  `;
}

function pickIPA(sym, btn) {
  if (ipaQuiz.answered) return;
  ipaQuiz.answered = true;
  const q = ipaQuiz.items[ipaQuiz.idx];
  if (sym === q.t.s) {
    btn.classList.add("right");
    ipaQuiz.score++;
    S.xp += 5;
    save();
  } else {
    btn.classList.add("wrong");
  }
  setTimeout(() => {
    ipaQuiz.idx++;
    ipaQuiz.answered = false;
    if (ipaQuiz.idx < ipaQuiz.items.length) speak(ipaQuiz.items[ipaQuiz.idx].t.ex[0][0]);
    renderIPAQuiz();
  }, 550);
}

// ===== 3. 游戏 & 周日小测 =====
let GS = null;

function game() {
  if (GS) return renderGame();
  const lastQuiz = S.quizHistory.slice(-1)[0];
  A.innerHTML = `
    <div class="card">
      <div class="between"><h3>🎮 趣味闯关</h3><span class="badge">⭐ ${S.xp} XP</span></div>
      <p class="sm">优先抽取你已学过或本周范围的单词，答对连击翻倍加分，答错自动抓进攻坚池。</p>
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
  while (items.length < total && pool.length) items.push(pool[items.length % pool.length]);
  GS = { mode, items, idx: 0, score: 0, combo: 0, lives: mode === "combo" ? 3 : 99, xpEarned: 0, wrongs: [], answered: false, opts: null };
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
        S.weekTasks[w][3] = true;
      }
      save();
    }
    A.innerHTML = `
      <div class="card" style="text-align:center;padding:24px 16px">
        <div style="font-size:44px">${GS.lives <= 0 ? "💔" : pass ? "🏆" : "💪"}</div>
        <h2>${GS.mode === "quiz" ? (pass ? "周日小测通过！" : "未达 85%，请再来一次") : "本局结束"}</h2>
        <p>答对 <b>${GS.score} / ${total}</b>（${rate}%） · 获得 <b>+${GS.xpEarned} XP</b></p>
        ${GS.wrongs.length ? `<div style="text-align:left;margin-top:12px"><b>错题已加入攻坚池：</b>${GS.wrongs.map((x) => `<div class="sm">• <b>${esc(x.w)}</b> ${esc(x.p)}：${esc(x.m)}</div>`).join("")}</div>` : ""}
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
        <div class="phonetic">提示：${esc(hint)}（${item.w.length} 字母） ${esc(item.p)} <button class="sm-btn g" onclick="speak('${esc(item.w)}')">🔊</button></div>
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
        ${item.p ? `<div class="phonetic">${esc(item.p)}</div>` : ""}
      `}
      ${GS.opts.map((o) => `
        <button class="opt" onclick="pickGame('${o.id}',this)">
          ${GS.mode === "listen" ? `<b>${esc(o.w)}</b> ${esc(o.p)} · ${esc(o.m)}` : esc(o.m)}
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
  S.focus[item.id] = { reason: "闯关出错", at: Date.now() };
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
  const fList = focusList();
  A.innerHTML = `
    <div class="card">
      <h3>☁️ 多设备云同步（GitHub 免费账号）</h3>
      <p class="sm">手机、iPad、电脑填入同一个 GitHub Token，即可把学习进度、攻坚池与助记笔记同步到私有 Gist。</p>
      <details style="margin-bottom:10px">
        <summary class="sm" style="cursor:pointer;color:var(--p)">点我看 3 步获取 GitHub Token</summary>
        <ol class="sm" style="padding-left:18px">
          <li>登录 GitHub → 右上角头像 → Settings → 左侧最底 Developer settings</li>
          <li>选 Personal access tokens → Tokens (classic) → Generate new token (classic)</li>
          <li>只勾选 <b>gist</b> 一项，生成后复制粘贴到下方即可</li>
        </ol>
      </details>
      <input type="password" id="gtok" value="${esc(S.sync.token || "")}" placeholder="粘贴 ghp_... Token">
      <div class="row" style="margin-top:10px">
        <button class="grow" onclick="syncUp()">⬆ 上传到云端</button>
        <button class="grow ok" onclick="syncDown()">⬇ 从云端拉取</button>
      </div>
      <div id="sync-msg" class="sm" style="margin-top:8px">${S.sync.lastSync ? "上次同步：" + esc(S.sync.lastSync) : "当前本地：已学 " + learned() + " 词 · " + S.xp + " XP"}</div>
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
      <h3>🎯 模糊 / 不会攻坚池（${fList.length} 词）</h3>
      ${fList.length ? `
        <div class="sm" style="max-height:140px;overflow:auto;margin-bottom:8px">
          ${fList.slice(0, 40).map((w) => `• <b>${esc(w.w)}</b> ${esc(w.p)}：${esc(w.m)}`).join("<br>")}
          ${fList.length > 40 ? "<br>...其余请在「背词 → 攻克模糊/不会」查看" : ""}
        </div>
        <button class="sm-btn warn" onclick="startLearn('focus')">立即攻克生词</button>
      ` : `<p class="sm">攻坚池已清空，太棒了！</p>`}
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
    <div class="sm" style="text-align:center;margin:8px 0">当前版本：v5</div>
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
      S.customWords.push({ id: "u" + Date.now() + "_" + n++, w, m, p: "", e: e || "", col: "", syn: "", tip: "", t: "自定义词表" });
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
  return { ...S, sync: { gistId: S.sync.gistId, lastSync: S.sync.lastSync } };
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
    for (const [id, p] of Object.entries(S.prog || {})) {
      if (p && p.lv <= 1 && !S.focus[id]) S.focus[id] = { reason: p.lv === 0 ? "不会" : "模糊", at: Date.now() };
    }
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
  if (QMode === "normal" || QMode === "extra") {
    if (e.code === "Space" && !flip) { e.preventDefault(); flipCard(); }
    else if (flip && e.key === "1") ans(0);
    else if (flip && e.key === "2") ans(1);
    else if (flip && e.key === "3") ans(2);
  }
  if (e.key === "r" || e.key === "R") speak(cur.w);
});

render();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
