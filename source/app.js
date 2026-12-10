/* ============================================================
   光的实验室 · app.js
   模块框架：画布管理、控件、循环渲染、导航、Hero 动画
   ============================================================ */
"use strict";

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- 颜色工具 ---------- */
function wavelengthToRGB(λ) {
  // λ in nm → [r,g,b] 0..255（近似）
  let r = 0, g = 0, b = 0;
  if (λ >= 380 && λ < 440) { r = -(λ - 440) / 60; b = 1; }
  else if (λ < 490) { g = (λ - 440) / 50; b = 1; }
  else if (λ < 510) { g = 1; b = -(λ - 510) / 20; }
  else if (λ < 580) { r = (λ - 510) / 70; g = 1; }
  else if (λ < 645) { r = 1; g = -(λ - 645) / 65; }
  else if (λ <= 780) { r = 1; }
  let f = 1;
  if (λ >= 700) f = 0.3 + 0.7 * (780 - λ) / 80;
  else if (λ < 420) f = 0.3 + 0.7 * (λ - 380) / 40;
  const m = (v) => clamp(Math.round(255 * Math.pow(v * f, 0.8)), 0, 255);
  return [m(r), m(g), m(b)];
}
const css = ([r, g, b], a = 1) => `rgba(${r},${g},${b},${a})`;
const white = (a) => `rgba(255,255,255,${a})`;
const faint = "rgba(255,255,255,.5)";

function setFont(ctx, size, weight, fam) {
  ctx.font = `${weight || 400} ${size}px ${fam || "-apple-system,'PingFang SC','Microsoft YaHei',sans-serif"}`;
}

/* ---------- 画布管理 ---------- */
function setupCanvas(canvas, onResize) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1, pending = 0;
  function fit() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const nw = Math.max(1, Math.round(r.width));
    const nh = Math.max(1, Math.round(r.height));
    // 尺寸没变就不重设 backing store（避免无谓的清屏与 ResizeObserver 回环）
    if (nw === w && nh === h && canvas.width === Math.round(nw * dpr)) return { w, h };
    w = nw; h = nh;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (onResize) onResize(w, h);
    return { w, h };
  }
  // 把尺寸测量推迟到下一帧：避免 ResizeObserver 在回调中改尺寸造成的
  // “ResizeObserver loop completed with undelivered notifications” 警告
  const ro = new ResizeObserver(() => {
    if (pending) return;
    pending = requestAnimationFrame(() => { pending = 0; fit(); });
  });
  ro.observe(canvas);
  fit();
  return { ctx, canvas, ro, get w() { return w; }, get h() { return h; }, fit };
}

/* ---------- 全局状态与模块注册 ---------- */
const Modules = [];
function registerModule(mod) { Modules.push(mod); }

/* ---------- 控件创建 ---------- */
function fmtVal(c, state) {
  const v = state[c.key];
  if (c.fmt) return c.fmt(v);
  if (c.step >= 1) return String(Math.round(v));
  const d = Math.abs(c.step) < 0.001 ? 4 : Math.abs(c.step) < 0.01 ? 3 : Math.abs(c.step) < 0.1 ? 2 : 1;
  return v.toFixed(d);
}

function buildControl(mod, c, block) {
  const wrap = document.createElement("div");
  wrap.className = "ctrl";
  const lab = document.createElement("label");
  lab.innerHTML = `<span>${c.label}</span><b>${fmtVal(c, mod.state)}${c.unit || ""}</b>`;
  wrap.appendChild(lab);
  const input = document.createElement("input");
  input.type = "range";
  input.min = c.min; input.max = c.max; input.step = c.step;
  input.value = mod.state[c.key];
  if (c.spectral || c.key === "lambda") input.classList.add("spectral");
  wrap.appendChild(input);
  const b = lab.querySelector("b");
  input.addEventListener("input", () => {
    mod.state[c.key] = parseFloat(input.value);
    b.textContent = fmtVal(c, mod.state) + (c.unit || "");
    if (c.onChange) c.onChange(mod);
    markDirty(mod);
    updateReadouts(mod);
  });
  block.appendChild(wrap);
}

function buildPresets(mod, block) {
  if (!mod.presets || !mod.presets.length) return;
  const p = document.createElement("div");
  p.className = "presets";
  mod.presets.forEach((pr) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "chip";
    chip.textContent = pr.label;
    // 初始选中态：与当前参数一致的那档
    if (Object.entries(pr.values).every(([k, v]) => mod.state[k] === v)) {
      chip.classList.add("active");
    }
    chip.addEventListener("click", () => {
      Object.assign(mod.state, pr.values);
      applyStateToControls(mod);
      p.querySelectorAll(".chip").forEach((x) => x.classList.remove("active"));
      chip.classList.add("active");
      markDirty(mod);
      updateReadouts(mod);
    });
    p.appendChild(chip);
  });
  block.appendChild(p);
}

function applyStateToControls(mod) {
  const panel = mod.panel;
  $$(".ctrl input", panel).forEach((input) => {
    const c = mod.controls[$$(".ctrl input", panel).indexOf(input)];
    if (c) input.value = mod.state[c.key];
  });
  $$(".ctrl label b", panel).forEach((b, i) => {
    const c = mod.controls[i];
    if (c) b.textContent = fmtVal(c, mod.state) + (c.unit || "");
  });
}

/* ---------- 渲染循环 ---------- */
const dirtySet = new Set();
function markDirty(mod) { dirtySet.add(mod); }

function updateReadouts(mod) {
  if (!mod.readouts) return;
  const rows = mod.readouts(mod.state);
  const html = rows.map((r) => `<span class="ro">${r.label} <b>${r.value}</b></span>`).join("");
  // 内容没变就不动 DOM：避免逐帧重建导致的重排与 ResizeObserver 回环
  if (html === mod._roHTML) return;
  mod._roHTML = html;
  mod.readoutEl.innerHTML = html;
}

/* ---------- 错误提示（去噪 + 自动隐藏） ---------- */
let errShown = 0, errTimer = 0;
function showError(msg) {
  // 浏览器这类“良性警告”不是页面故障，直接忽略（仅计数，供诊断模式查看）
  if (/ResizeObserver loop|ResizeObserver.*undelivered/i.test(msg)) {
    window.__roLoop = (window.__roLoop || 0) + 1;
    return;
  }
  if (errShown >= 3) return;
  errShown++;
  const b = document.getElementById("errbox");
  if (!b) return;
  b.style.display = "block";
  b.textContent += msg + "\n";
  clearTimeout(errTimer);
  errTimer = setTimeout(() => { b.style.display = "none"; b.textContent = ""; errShown = 0; }, 6000);
}

/* ---------- 构建模块 DOM ---------- */
function buildModule(mod) {
  const sec = document.createElement("section");
  sec.className = "module reveal";
  sec.id = mod.id;

  const head = document.createElement("div");
  head.className = "module-head";
  head.innerHTML = `
    <span class="module-num">${mod.num}</span>
    <h3 class="module-title">${mod.title}</h3>
    <span class="module-sub">${mod.sub}</span>`;
  sec.appendChild(head);

  const formula = document.createElement("div");
  formula.className = "module-formula";
  formula.textContent = mod.formula;
  sec.appendChild(formula);

  const body = document.createElement("div");
  body.className = "module-body";

  // 画布区
  const stage = document.createElement("div");
  stage.className = "stage";
  const tools = document.createElement("div");
  tools.className = "stage-tools";
  // 每个模块都带「导出图片」
  const exp = document.createElement("button");
  exp.type = "button";
  exp.className = "tool";
  exp.textContent = "⤓ 导出图片";
  exp.addEventListener("click", () => exportCanvas(mod));
  tools.appendChild(exp);
  if (mod.tools) {
    mod.tools.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "tool" + (t.default ? " active" : "");
      b.textContent = t.label;
      b.addEventListener("click", () => {
        b._on = !b._on;
        b.classList.toggle("active", !!b._on);
        t.action(mod, b._on);
        markDirty(mod);
      });
      tools.appendChild(b);
    });
  }
  stage.appendChild(tools);
  const canvas = document.createElement("canvas");
  canvas.className = "stage-canvas";
  stage.appendChild(canvas);
  const readoutEl = document.createElement("div");
  readoutEl.className = "stage-readouts";
  stage.appendChild(readoutEl);
  body.appendChild(stage);

  // 控制区
  const panel = document.createElement("div");
  panel.className = "panel";
  if (mod.controls && mod.controls.length) {
    const block = document.createElement("div");
    block.className = "panel-block";
    block.innerHTML = "<h4>参数调节</h4>";
    mod.controls.forEach((c) => buildControl(mod, c, block));
    panel.appendChild(block);
  }
  if (mod.presets && mod.presets.length) {
    const block = document.createElement("div");
    block.className = "panel-block";
    block.innerHTML = "<h4>预设</h4>";
    buildPresets(mod, block);
    panel.appendChild(block);
  }
  if (mod.explain) {
    const block = document.createElement("div");
    block.className = "panel-block";
    block.innerHTML = "<h4>一点物理</h4>";
    const ex = document.createElement("div");
    ex.className = "explain";
    ex.textContent = mod.explain;
    block.appendChild(ex);
    panel.appendChild(block);
  }
  body.appendChild(panel);
  sec.appendChild(body);

  mod.sec = sec;
  mod.canvas = canvas;
  mod.panel = panel;
  mod.readoutEl = readoutEl;

  // 画布交互
  if (mod.onDrag || mod.onDown) {
    let dragging = false, lx = 0, ly = 0;
    canvas.addEventListener("pointerdown", (e) => {
      dragging = true; lx = e.clientX; ly = e.clientY;
      canvas.classList.add("dragging");
      canvas.setPointerCapture(e.pointerId);
      if (mod.onDown) mod.onDown(mod);
      markDirty(mod);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!dragging || !mod.onDrag) return;
      mod.onDrag(mod, e.clientX - lx, e.clientY - ly);
      lx = e.clientX; ly = e.clientY;
      markDirty(mod);
      updateReadouts(mod);
    });
    const up = () => { dragging = false; canvas.classList.remove("dragging"); if (mod.onUp) mod.onUp(mod); };
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
  }

  return sec;
}

/* ---------- 主循环 ---------- */
let mods = [];
function startLoop() {
  const list = document.getElementById("moduleList");
  mods = Modules.map((m) => {
    const st = {};
    m.state = st;
    st._m = m;
    (m.controls || []).forEach((c) => { st[c.key] = c.value; });
    if (m.initState) Object.assign(st, m.initState);
    const sec = buildModule(m);
    list.appendChild(sec);
    const sc = setupCanvas(m.canvas, () => markDirty(m));
    m.stage = sc;
    m._init ? m._init(m, sc.ctx) : null;
    if (m.readouts) updateReadouts(m);
    dirtySet.add(m);
    return m;
  });

  // 截图模式：只渲染静态帧，加快无头浏览器截图；
  // 若同时带 ?animate=1，则保留「波前传播」模块的动画（用于时序测试）
  if (document.body.classList.contains("shot")) {
    const keepWave = new URLSearchParams(location.search).has("animate");
    mods.forEach((m) => { m.animated = keepWave && m.id === "wave"; });
  }

  // URL 参数：?set=prism.theta=20,wave.speed=2 —— 便于分享某个具体参数下的画面
  try {
    const spec = new URLSearchParams(location.search).get("set");
    if (spec) {
      spec.split(",").forEach((pair) => {
        const eq = pair.indexOf("=");
        if (eq < 0) return;
        const path = pair.slice(0, eq).trim(), val = parseFloat(pair.slice(eq + 1));
        const dot = path.lastIndexOf(".");
        if (dot < 0 || !Number.isFinite(val)) return;
        const m = mods.find((x) => x.id === path.slice(0, dot));
        const k = path.slice(dot + 1);
        if (m && k in m.state) m.state[k] = val;
      });
      mods.forEach((m) => { applyStateToControls(m); markDirty(m); if (m.readouts) updateReadouts(m); });
    }
  } catch (e) { /* 参数解析失败不影响正常使用 */ }

  // 可视性：离屏动画模块暂停
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const m = mods.find((x) => x.sec === en.target);
      if (m) m.visible = en.isIntersecting;
    });
  }, { rootMargin: "120px" });
  mods.forEach((m) => io.observe(m.sec));

  const t0 = performance.now();
  let last = performance.now();
  const failCount = new Map();
  function frame(t) {
    const dt = Math.min((t - last) / 1000, 0.05);
    last = t;
    for (const m of mods) {
      if (!m.visible) continue;
      const need = dirtySet.has(m);
      if (m.animated || need) {
        dirtySet.delete(m);
        const { ctx, w, h } = m.stage;
        try {
          // 注意：不要在渲染前 clearRect —— 每个模块的 render 都会用 frame()
          // 重新铺满背景；若中途抛异常，上一帧的完整画面得以保留，
          // 不会出现「空白帧 ↔ 完整帧」交替的闪烁。
          m.render(ctx, w, h, m.state, dt, (t - t0) / 1000);
        } catch (err) {
          // 单个模块出错不得中断主循环，否则整页交互会全部冻结
          const n = (failCount.get(m) || 0) + 1;
          failCount.set(m, n);
          if (n <= 2) showError("模块「" + m.title + "」绘制出错：" + (err.message || err));
        }
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  initReveal(); // 必须在模块 DOM 创建之后

  // 诊断模式：?diag=1 —— 输出布局尺寸，便于排查横向溢出
  if (new URLSearchParams(location.search).has("diag")) {
    setTimeout(() => {
      const de = document.documentElement;
      const b = document.getElementById("errbox");
      if (b) {
        b.style.display = "block";
        b.style.whiteSpace = "pre-wrap";
        b.textContent = "DIAG\n"
          + "viewport = " + window.innerWidth + " × " + window.innerHeight + "\n"
          + "document.scrollWidth = " + de.scrollWidth + "（> viewport 即横向溢出）\n"
          + "body.scrollWidth = " + document.body.scrollWidth + "\n"
          + "canvas 数 = " + document.querySelectorAll("canvas").length + "\n"
          + "模块数 = " + mods.length + "\n"
          + "ResizeObserver 警告次数 = " + (window.__roLoop || 0) + "\n";
      }
    }, 1500);
  }

  // 自检模式：?sweep=1 —— 把每个滑块扫过全量程，捕获任何异常（用于回归测试）
  if (new URLSearchParams(location.search).has("sweep")) {
    setTimeout(() => {
      const log = [];
      let bad = 0;
      mods.forEach((m) => {
        (m.controls || []).forEach((c) => {
          const orig = m.state[c.key];
          for (let i = 0; i <= 24; i++) {
            m.state[c.key] = c.min + (c.max - c.min) * i / 24;
            try {
              const { ctx, w, h } = m.stage;
              ctx.clearRect(0, 0, w, h);
              m.render(ctx, w, h, m.state, 0.016, 1);
              if (m.readouts) m.readouts(m.state);
            } catch (e) {
              bad++;
              if (log.length < 8) log.push(m.id + "." + c.key + " = " + m.state[c.key].toFixed(3) + " → " + (e.message || e));
            }
          }
          m.state[c.key] = orig;
        });
      });
      const b = document.getElementById("errbox");
      if (b) {
        b.style.display = "block";
        b.textContent = bad ? "SWEEP FAIL (" + bad + ")\n" + log.join("\n") : "SWEEP OK";
      }
    }, 1200);
  }
}

/* ---------- 导航 / 滚动 ---------- */
function initChrome() {
  // 顶部导航高亮
  const links = $$(".nav-links a");
  const spy = new IntersectionObserver((es) => {
    es.forEach((en) => {
      if (!en.isIntersecting) return;
      const id = en.target.id;
      links.forEach((l) => l.classList.toggle("active", l.getAttribute("href") === "#" + id));
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  ["about", "modules", "ai", "footer"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}

function initReveal() {
  // 模块建好之后才注册观察器，否则永远收不到回调
  const els = $$(".reveal");
  if (!("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("in"));
    return;
  }
  const ro = new IntersectionObserver((es) => {
    es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); } });
  }, { threshold: 0.06 });
  els.forEach((el) => ro.observe(el));
}

/* ---------- Hero 背景：慢速干涉场 ---------- */
function initHero() {
  const canvas = document.getElementById("heroCanvas");
  const ctx = canvas.getContext("2d");
  let img = null, t = 0;
  function seed() {
    const gx = 240, gy = 140;
    img = ctx.createImageData(gx, gy);
    const data = img.data, d = 12;
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) {
        const x = (i / gx) * 2 - 1, y = (j / gy) * 2 - 1;
        const r1 = Math.hypot(x + d / 24, y), r2 = Math.hypot(x - d / 24, y);
        const e = Math.cos(2 * Math.PI * 4.5 * r1) / Math.sqrt(r1 + .25)
                + Math.cos(2 * Math.PI * 4.5 * r2) / Math.sqrt(r2 + .25);
        const v = clamp((e * 0.75 + 0.5) * 255, 0, 255);
        const k = (i + j * gx) * 4;
        data[k] = v * 0.4; data[k + 1] = v * 0.62; data[k + 2] = v; data[k + 3] = 255;
      }
    }
  }
  const buf = document.createElement("canvas");
  let lastW = 0, lastH = 0, shotMode = document.body.classList.contains("shot");
  (function frame() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    if (w !== lastW || h !== lastH) {
      lastW = w; lastH = h;
      canvas.width = w; canvas.height = h;
      if (!img) seed();
    }
    buf.width = 240; buf.height = 140;
    buf.getContext("2d").putImageData(img, 0, 0);
    t += 0.004;
    ctx.globalAlpha = 0.5 + 0.08 * Math.sin(t * 0.6);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(buf, 0, 0, w, h);
    ctx.globalAlpha = 1;
    if (!shotMode) requestAnimationFrame(frame); // 截图模式只画一帧
  })();
}

/* ---------- 导出图片 ---------- */
function exportCanvas(mod) {
  const c = mod.canvas;
  const a = document.createElement("a");
  a.download = `光实验室_${mod.id}.png`;
  a.href = c.toDataURL("image/png");
  a.click();
}

document.addEventListener("DOMContentLoaded", () => {
  initChrome();
  initHero();
  startLoop();
  document.getElementById("statModules").textContent = String(Modules.length);
});

window.addEventListener("error", (e) => {
  showError(e.message || String(e));
});
