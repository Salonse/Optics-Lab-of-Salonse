/* ============================================================
   光的实验室 · modules.js
   十个现象模块的物理内核与渲染
   ============================================================ */
"use strict";

const BG = "#070b14";
const AXIS = "rgba(255,255,255,.28)";
const GRID = "rgba(255,255,255,.07)";

/* ---------- 通用绘图 ---------- */
function frame(ctx, w, h) {
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, w, h);
}
function axes(ctx, R, X, Y, opts = {}) {
  const [x0, x1] = X, [y0, y1] = Y;
  const sx = R.w / (x1 - x0), sy = R.h / (y1 - y0);
  const px = (x) => R.x + (x - x0) * sx;
  const py = (y) => R.y + R.h - (y - y0) * sy;
  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  const yt = opts.yticks || 4;
  for (let i = 0; i <= yt; i++) {
    const y = y0 + (y1 - y0) * i / yt;
    ctx.beginPath(); ctx.moveTo(px(x0), py(y)); ctx.lineTo(px(x1), py(y)); ctx.stroke();
  }
  // x 网格：支持自定义刻度位置
  const xpos = opts.xtickVals || (() => {
    const n = opts.xticks || 6, arr = [];
    for (let i = 0; i <= n; i++) arr.push(x0 + (x1 - x0) * i / n);
    return arr;
  })();
  for (const x of xpos) {
    ctx.beginPath(); ctx.moveTo(px(x), py(y0)); ctx.lineTo(px(x), py(y1)); ctx.stroke();
  }
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  const yax = (0 <= y1 && 0 >= y0) ? 0 : y0;
  ctx.moveTo(px(x0), py(yax));
  ctx.lineTo(px(x1), py(yax));
  ctx.stroke();
  if (opts.xlabel) {
    setFont(ctx, 12, 500);
    ctx.fillStyle = faint;
    ctx.textAlign = "center";
    ctx.fillText(opts.xlabel, R.x + R.w / 2, R.y + R.h + (opts.xtickLabels ? 42 : 20));
  }
  if (opts.ylabel) {
    setFont(ctx, 11, 500);
    ctx.fillStyle = faint;
    ctx.textAlign = "left";
    ctx.fillText(opts.ylabel, R.x + 8, R.y + 16);
  }
  // 数值刻度（x 轴）
  if (opts.xtickVals && opts.xtickLabels) {
    setFont(ctx, 11, 500);
    ctx.fillStyle = faint;
    ctx.textAlign = "center";
    opts.xtickVals.forEach((x, i) => {
      ctx.fillText(opts.xtickLabels[i], px(x), py(y0) + 18);
    });
  }
  return { px, py, sx, sy };
}
function curve(ctx, R, X, Y, xs, ys, color, lw = 2, fill = false, map = null) {
  const { px, py } = map || axes(ctx, R, X, Y);
  ctx.beginPath();
  for (let i = 0; i < xs.length; i++) {
    const x = px(xs[i]), y = py(ys[i]);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  if (fill) { ctx.lineTo(px(xs[xs.length - 1]), py(0)); ctx.lineTo(px(xs[0]), py(0)); ctx.closePath(); ctx.fill(); }
  else { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); }
}

/* ---------- 物理小工具 ---------- */
function besselJ1(x) {
  // 级数（|x|≤15）与渐近（|x|>15）混合
  const ax = Math.abs(x);
  if (ax <= 15) {
    const z = x * x / 4;
    let term = x / 2, sum = term, k = 1;
    for (; k < 60; k++) {
      term *= -z / (k * (k + 1));
      sum += term;
      if (Math.abs(term) < 1e-12 * Math.abs(sum)) break;
    }
    return sum;
  }
  return Math.sqrt(2 / (Math.PI * ax)) * Math.cos(ax - 3 * Math.PI / 4) * (x < 0 ? -1 : 1);
}
function airyI(x) {
  if (Math.abs(x) < 1e-6) return 1;
  const v = 2 * besselJ1(x) / x;
  return v * v;
}

/* 光谱上色（把 0..1 强度映射为「光的颜色 × 强度」的发光效果） */
function glowColor(lam, I) {
  const [r, g, b] = wavelengthToRGB(lam);
  return `rgba(${r},${g},${b},${clamp(I, 0, 1)})`;
}

/* ============================================================
   01 双缝干涉
   ============================================================ */
registerModule({
  id: "doubleslit", num: "01",
  title: "双缝干涉", sub: "杨氏实验 · 一维曲线 + 二维条纹",
  formula: "I = 4I₀ cos²(π d sinθ / λ)",
  animated: false,
  controls: [
    { key: "lambda", label: "波长 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
    { key: "d", label: "缝间距 d", min: 0.05, max: 0.5, step: 0.005, value: 0.25, unit: "mm", fmt: (v) => v.toFixed(2) },
    { key: "z", label: "缝屏距离 z", min: 0.5, max: 2, step: 0.05, value: 1, unit: "m", fmt: (v) => v.toFixed(2) },
  ],
  presets: [
    { label: "He-Ne 红光", values: { lambda: 633, d: 0.25, z: 1 } },
    { label: "绿光 532nm", values: { lambda: 532, d: 0.25, z: 1 } },
    { label: "窄缝距", values: { lambda: 633, d: 0.1, z: 1.5 } },
  ],
  readouts: (st) => {
    const dx = st.lambda * 1e-9 * st.z / (st.d * 1e-3) * 1e3; // mm
    return [
      { label: "条纹间距 Δx", value: dx.toFixed(3) + " mm" },
      { label: "±6 mm 内明纹", value: Math.round(12 / dx) + " 条" },
      { label: "明纹峰值", value: "4I₀" },
    ];
  },
  explain: "两列相干光叠加：光程差 δ = d·sinθ ≈ d·x/z，相位差 Δφ = 2πδ/λ。波长越长、屏越远、缝间距越小，条纹间距越大——这也是白光照明时两侧出现彩边的原因。",
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const lineC = `rgb(${r},${g},${b})`;
    const dx = st.lambda * 1e-9 * st.z / (st.d * 1e-3) * 1e3; // mm

    // 上下两层共用同一横向坐标：上为屏上条纹，下为光强曲线
    const bandH = Math.round(h * 0.33);
    const pR = { x: 44, y: 48, w: w - 88, h: bandH };
    const cR = { x: 44, y: 48 + bandH + 48, w: w - 88, h: h - 48 - bandH - 48 - 54 };

    // —— 上：屏上条纹（沿 x 的余弦平方，与下方曲线共用 x 轴） ——
    ctx.save();
    ctx.beginPath(); ctx.rect(pR.x, pR.y, pR.w, pR.h); ctx.clip();
    const grad = ctx.createLinearGradient(pR.x, 0, pR.x + pR.w, 0);
    const N = 200;
    for (let i = 0; i <= N; i++) {
      const x = -6 + 12 * i / N;
      const I = Math.pow(Math.cos(Math.PI * st.d * 1e-3 * x * 1e-3 / (st.lambda * 1e-9 * st.z)), 2);
      const a = clamp(Math.pow(I, 0.8), 0, 1);
      grad.addColorStop(i / N, `rgba(${r},${g},${b},${a.toFixed(3)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(pR.x, pR.y, pR.w, pR.h);
    ctx.restore();
    ctx.strokeStyle = AXIS;
    ctx.strokeRect(pR.x + .5, pR.y + .5, pR.w, pR.h);
    setFont(ctx, 12, 500);
    ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("屏上干涉条纹（沿 x 明暗交替，沿 y 不变）", pR.x, pR.y - 14);

    // —— 下：光强曲线（与条纹带同尺度，可上下对照） ——
    const n = 240;
    const xs = [], ys = [];
    for (let i = 0; i <= n; i++) {
      const x = -6 + 12 * i / n;
      xs.push(x);
      ys.push(Math.pow(Math.cos(Math.PI * st.d * 1e-3 * x * 1e-3 / (st.lambda * 1e-9 * st.z)), 2));
    }
    const A = axes(ctx, cR, [-6, 6], [0, 1.15], { xlabel: "屏上坐标 x / mm（上图为同坐标的条纹）", ylabel: "I / 4I₀" });
    curve(ctx, cR, [-6, 6], [0, 1.15], xs, ys, lineC, 2, false, A);
    // 条纹间距标注
    ctx.strokeStyle = faint;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(A.px(0), A.py(1.05)); ctx.lineTo(A.px(dx), A.py(1.05));
    ctx.stroke(); ctx.setLineDash([]);
    setFont(ctx, 12, 600);
    ctx.fillStyle = white(.8); ctx.textAlign = "center";
    ctx.fillText("Δx = " + dx.toFixed(2) + " mm", A.px(dx / 2), A.py(1.05) - 6);
  },
});

/* ============================================================
   02 牛顿环
   ============================================================ */
registerModule({
  id: "newton", num: "02",
  title: "牛顿环", sub: "等厚干涉 · 环纹 + 三维曲面",
  formula: "I = I₀ sin²( πr² / λR )，rₖ = √(kλR)",
  animated: false,
  initState: { view3d: false, rx: -0.6, rz: 0.5 },
  controls: [
    { key: "lambda", label: "波长 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
    { key: "R", label: "曲率半径 R", min: 0.3, max: 3, step: 0.05, value: 1.5, unit: "m", fmt: (v) => v.toFixed(2) },
  ],
  tools: [{ label: "3D 曲面", default: false, action: (m, on) => { m.state.view3d = on; } }],
  presets: [
    { label: "R = 1.5 m · He-Ne", values: { R: 1.5, lambda: 633 } },
    { label: "R = 3 m · 绿光", values: { R: 3, lambda: 532 } },
    { label: "R = 0.5 m", values: { R: 0.5, lambda: 633 } },
  ],
  readouts: (st) => {
    const k = Math.floor(12.25e-6 / (st.lambda * 1e-9 * st.R));
    const r10 = Math.sqrt(10 * st.lambda * 1e-9 * st.R) * 1e3;
    return [
      { label: "第 10 暗环半径", value: r10.toFixed(3) + " mm" },
      { label: "±3.5 mm 内暗环", value: k + " 个" },
      { label: "中心", value: "暗斑（半波损失）" },
    ];
  },
  explain: "平凸透镜压在平板玻璃上，空气膜厚 e = r²/2R。下表面反射有半波损失，故中心是暗斑；暗环半径与 √k 成正比，环越向外越密。测量环半径即可反推透镜曲率半径。",
  onDrag(m, dx, dy) {
    if (m.state.view3d) { m.state.rz += dx * 0.01; m.state.rx = clamp(m.state.rx - dy * 0.01, -1.2, 1.2); }
  },
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const side = Math.min(h - 110, w * 0.42, 380);
    const cx = 36 + side / 2, cy = h / 2 - 6;
    const rmax = 3.5; // mm

    if (!st.view3d) {
      // —— 二维环纹（ImageData） ——
      const N = 420;
      const img = ctx.createImageData(N, N);
      const data = img.data;
      const kp = Math.PI / (st.lambda * 1e-9 * st.R * 1e6); // π/(λR) in 1/mm²
      for (let j = 0; j < N; j++) {
        const y = (j / N * 2 - 1) * rmax;
        for (let i = 0; i < N; i++) {
          const x = (i / N * 2 - 1) * rmax;
          const I = Math.pow(Math.sin(kp * (x * x + y * y)), 2);
          const k4 = (i + j * N) * 4;
          data[k4] = r * I; data[k4 + 1] = g * I; data[k4 + 2] = b * I; data[k4 + 3] = 255;
        }
      }
      const tmp = document.createElement("canvas");
      tmp.width = N; tmp.height = N;
      tmp.getContext("2d").putImageData(img, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(tmp, cx - side / 2, cy - side / 2, side, side);
      ctx.strokeStyle = AXIS;
      ctx.strokeRect(cx - side / 2 + .5, cy - side / 2 + .5, side, side);
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
      ctx.fillText("牛顿环（灰度 ∝ 光强）", cx - side / 2, cy + side / 2 + 20);

      // —— 径向光强曲线 ——
      const cR = { x: cx + side / 2 + 44, y: 46, w: w - cx - side / 2 - 70, h: h - 96 };
      const n = 800, xs = [], ys = [];
      const lamR = st.lambda * 1e-9 * st.R * 1e6; // λR in mm²（与环图同口径）
      for (let i = 0; i <= n; i++) {
        const rr = rmax * i / n;
        xs.push(rr);
        ys.push(Math.pow(Math.sin(Math.PI * rr * rr / lamR), 2));
      }
      const A = axes(ctx, cR, [0, rmax], [0, 1.05], { xlabel: "径向坐标 r / mm", ylabel: "I / I₀" });
      ctx.fillStyle = `rgba(${r},${g},${b},.10)`;
      curve(ctx, cR, [0, rmax], [0, 1.05], xs, ys, `rgb(${r},${g},${b})`, 1, true, A);
      curve(ctx, cR, [0, rmax], [0, 1.05], xs, ys, `rgb(${r},${g},${b})`, 1, false, A);
    } else {
      // —— 三维曲面（简单网格投影） ——
      const m = 90;
      const verts = [];
      const kp = Math.PI / (st.lambda * 1e-9 * st.R * 1e6);
      for (let j = 0; j <= m; j++) {
        const y = (j / m * 2 - 1) * rmax;
        for (let i = 0; i <= m; i++) {
          const x = (i / m * 2 - 1) * rmax;
          const z = Math.pow(Math.sin(kp * (x * x + y * y)), 2);
          verts.push([x, y, z]);
        }
      }
      const s = Math.min(side * 1.6, w - 60) / (rmax * 2);
      const cxp = w / 2, cyp = h / 2 + 30;
      const cr = Math.cos(st.rz), sr = Math.sin(st.rz);
      const cxr = Math.cos(st.rx), sxr = Math.sin(st.rx);
      const proj = ([x, y, z]) => {
        const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
        const y2 = y1 * cxr - z * sxr, z2 = y1 * sxr + z * cxr;
        return [cxp + x1 * s, cyp - y2 * s - z2 * s * 0.5, z2];
      };
      // 预投影 + 画家算法（按深度排序）
      const P = verts.map(proj);
      const cells = [];
      for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
        const d = (P[j * (m + 1) + i][2] + P[j * (m + 1) + i + 1][2]
                 + P[(j + 1) * (m + 1) + i + 1][2] + P[(j + 1) * (m + 1) + i][2]) / 4;
        cells.push({ i, j, d });
      }
      cells.sort((a, b) => a.d - b.d);
      for (const c of cells) {
        const { i, j } = c;
        const p1 = P[j * (m + 1) + i];
        const p2 = P[j * (m + 1) + i + 1];
        const p3 = P[(j + 1) * (m + 1) + i + 1];
        const p4 = P[(j + 1) * (m + 1) + i];
        const I = verts[j * (m + 1) + i][2];
        ctx.fillStyle = `rgba(${r},${g},${b},${clamp(I * 0.9 + 0.05, 0, 1).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
        ctx.closePath(); ctx.fill();
      }
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText("牛顿环光强曲面 · 拖动旋转视角", w / 2, h - 24);
    }
  },
});
