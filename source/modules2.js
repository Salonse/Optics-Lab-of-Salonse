/* ============================================================
   光的实验室 · modules2.js —— 单缝 / 圆孔 / 光栅
   ============================================================ */
"use strict";

/* ============================================================
   03 单缝衍射
   ============================================================ */
registerModule({
  id: "singleslit", num: "03",
  title: "单缝衍射", sub: "夫琅禾费衍射 · sinc² 分布 + 3D 曲面",
  formula: "I = I₀ (sin α / α)²，α = πa sinθ / λ",
  animated: false,
  initState: { view3d: false, rx: -0.9, rz: 0.6 },
  controls: [
    { key: "lambda", label: "波长 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
    { key: "a", label: "缝宽 a", min: 0.02, max: 0.5, step: 0.005, value: 0.1, unit: "mm", fmt: (v) => v.toFixed(2) },
    { key: "z", label: "屏距 z", min: 0.5, max: 2, step: 0.05, value: 1, unit: "m", fmt: (v) => v.toFixed(2) },
  ],
  tools: [{ label: "3D 曲面", default: false, action: (m, on) => { m.state.view3d = on; } }],
  presets: [
    { label: "窄缝 a = 0.05 mm", values: { a: 0.05, lambda: 633 } },
    { label: "宽缝 a = 0.3 mm", values: { a: 0.3, lambda: 633 } },
  ],
  readouts: (st) => {
    const w0 = 2 * st.lambda * 1e-9 * st.z / (st.a * 1e-3) * 1e3;
    const x1 = st.lambda * 1e-9 * st.z / (st.a * 1e-3) * 1e3;
    return [
      { label: "中央明纹宽度", value: w0.toFixed(2) + " mm" },
      { label: "一级暗纹位置", value: "±" + x1.toFixed(2) + " mm" },
      { label: "次极大", value: "4.7% I₀" },
    ];
  },
  explain: "单缝衍射由 sinc 函数刻画：中央明纹宽度 2λz/a，两侧暗纹等距 λz/a。缝越窄，中央明纹越宽——衍射越显著；当 a≫λ 时图样收缩为一条亮线，回到几何光学。",
  onDrag(m, dx, dy) {
    if (m.state.view3d) { m.state.rz += dx * 0.01; m.state.rx = clamp(m.state.rx - dy * 0.01, -1.2, 1.2); }
  },
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const lineC = `rgb(${r},${g},${b})`;
    const xm = 12; // ±12mm 视场
    if (!st.view3d) {
      const gap = 20, pw = (w - gap * 3) * 0.5, ph = h - 126;
      const pR = { x: 26, y: 58, w: pw, h: ph };
      const cR = { x: 26 + pw + gap, y: 58, w: w - 26 - pw - gap - 26, h: ph };
      ctx.save();
      ctx.beginPath(); ctx.rect(pR.x, pR.y, pR.w, pR.h); ctx.clip();
      const grad = ctx.createLinearGradient(pR.x, 0, pR.x + pR.w, 0);
      const N = 240;
      for (let i = 0; i <= N; i++) {
        const x = -xm + 2 * xm * i / N;
        const al = Math.PI * st.a * 1e-3 * x * 1e-3 / (st.lambda * 1e-9 * st.z);
        const I = al === 0 ? 1 : Math.pow(Math.sin(al) / al, 2);
        grad.addColorStop(i / N, `rgba(${r},${g},${b},${clamp(Math.pow(I, 0.55) * 0.85, 0, 1).toFixed(3)})`);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(pR.x, pR.y, pR.w, pR.h);
      ctx.restore();
      ctx.strokeStyle = AXIS;
      ctx.strokeRect(pR.x + .5, pR.y + .5, pR.w, pR.h);
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
      ctx.fillText("衍射图样：中央明纹 + 两侧次极大（对比度增强显示）", pR.x, pR.y + pR.h + 20);

      const n = 320, xs = [], ys = [];
      const xm2 = xm * 1.04; // 曲线视窗略宽，避免端点被边框裁切
      for (let i = 0; i <= n; i++) {
        const x = -xm + 2 * xm * i / n;
        const al = Math.PI * st.a * 1e-3 * x * 1e-3 / (st.lambda * 1e-9 * st.z);
        xs.push(x);
        ys.push(al === 0 ? 1 : Math.pow(Math.sin(al) / al, 2));
      }
      const A2x = axes(ctx, cR, [-xm2, xm2], [0, 1.1], { xlabel: "屏上坐标 x / mm", ylabel: "I / I₀" });
      curve(ctx, cR, [-xm2, xm2], [0, 1.1], xs, ys, lineC, 2, false, A2x);
    } else {
      const m = 110;
      const verts = [], ym = 8;
      for (let j = 0; j <= m; j++) {
        const y = -ym + 2 * ym * j / m;
        for (let i = 0; i <= m; i++) {
          const x = -xm + 2 * xm * i / m;
          const al = Math.PI * st.a * 1e-3 * x * 1e-3 / (st.lambda * 1e-9 * st.z);
          const z = al === 0 ? 1 : Math.pow(Math.sin(al) / al, 2);
          verts.push([x, y, z]);
        }
      }
      const s = Math.min((w - 60) / (2 * xm), (h - 80) / (2 * ym + 2));
      const cxp = w / 2, cyp = h / 2 + 34;
      const cr = Math.cos(st.rz), sr = Math.sin(st.rz);
      const cxr = Math.cos(st.rx), sxr = Math.sin(st.rx);
      const proj = ([x, y, z]) => {
        const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
        const y2 = y1 * cxr - z * sxr, z2 = y1 * sxr + z * cxr;
        return [cxp + x1 * s, cyp - y2 * s - z2 * s * 0.9, z2];
      };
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
        const p1 = P[j * (m + 1) + i], p2 = P[j * (m + 1) + i + 1];
        const p3 = P[(j + 1) * (m + 1) + i + 1], p4 = P[(j + 1) * (m + 1) + i];
        const I = verts[j * (m + 1) + i][2];
        ctx.fillStyle = `rgba(${r},${g},${b},${clamp(I * 0.9 + 0.04, 0, 1).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
        ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
        ctx.closePath(); ctx.fill();
      }
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText("单缝衍射光强曲面 · 拖动旋转视角", w / 2, h - 22);
    }
  },
});

/* ============================================================
   04 圆孔衍射 · 艾里斑
   ============================================================ */
registerModule({
  id: "airy", num: "04",
  title: "圆孔衍射", sub: "艾里斑 · 一阶贝塞尔函数",
  formula: "I = I₀ [2J₁(x)/x]²，r₀ = 1.22λz/D",
  animated: false,
  controls: [
    { key: "lambda", label: "波长 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
    { key: "D", label: "圆孔直径 D", min: 0.05, max: 0.4, step: 0.005, value: 0.2, unit: "mm", fmt: (v) => v.toFixed(2) },
    { key: "z", label: "屏距 z", min: 0.5, max: 2, step: 0.05, value: 1, unit: "m", fmt: (v) => v.toFixed(2) },
  ],
  presets: [
    { label: "小孔 D = 0.1 mm", values: { D: 0.1, lambda: 633 } },
    { label: "大孔 D = 0.3 mm", values: { D: 0.3, lambda: 633 } },
  ],
  readouts: (st) => {
    const r0 = 1.22 * st.lambda * 1e-9 * st.z / (st.D * 1e-3) * 1e3;
    const th = 1.22 * st.lambda / (st.D * 1e-3) * 206265; // 角秒
    return [
      { label: "艾里斑半径 r₀", value: r0.toFixed(3) + " mm" },
      { label: "第一亮环强度", value: "1.7% I₀" },
      { label: "分辨角 θmin", value: (th < 100 ? th.toFixed(1) : th.toFixed(0)) + "″" },
    ];
  },
  explain: "圆孔的夫琅禾费衍射给出艾里斑：中央亮斑占 84% 能量，半径 1.22λz/D，第一亮环只有中央的 1.7%。瑞利判据（两像斑中心距 ≥ r₀ 可分辨）正是显微镜与望远镜分辨本领的来源。",
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const side = Math.min(h - 100, w * 0.42);
    const cx = 36 + side / 2, cy = (h - 60) / 2 + 10;
    const rmax = 10; // mm 视场
    // k 的单位取 1/mm：k = π·D[mm] / (λ[mm]·z[mm])
    const k = Math.PI * st.D / (st.lambda * 1e-6 * st.z * 1e3);

    const N = 400;
    const img = ctx.createImageData(N, N);
    const data = img.data;
    const gamma = 0.3; // 对比度增强
    for (let j = 0; j < N; j++) {
      const y = (j / N * 2 - 1) * rmax;
      for (let i = 0; i < N; i++) {
        const x = (i / N * 2 - 1) * rmax;
        const rho = Math.hypot(x, y);
        const I = Math.pow(airyI(k * rho), gamma);
        const k4 = (i + j * N) * 4;
        data[k4] = r * I; data[k4 + 1] = g * I; data[k4 + 2] = b * I; data[k4 + 3] = 255;
      }
    }
    // 经离屏画布缩放到 side×side 框内（防止位图尺寸与外框不一致）
    const tmp = document.createElement("canvas");
    tmp.width = N; tmp.height = N;
    tmp.getContext("2d").putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tmp, cx - side / 2, cy - side / 2, side, side);
    // 艾里斑半径圈
    const r0mm = 1.22 * st.lambda * 1e-9 * st.z / (st.D * 1e-3) * 1e3;
    ctx.strokeStyle = "rgba(255,255,255,.6)";
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(cx, cy, r0mm / rmax * side / 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 11, 600); ctx.fillStyle = white(.9); ctx.textAlign = "left";
    ctx.fillText("r₀", cx + r0mm / rmax * side / 2 + 5, cy - 5);
    ctx.strokeStyle = AXIS;
    ctx.strokeRect(cx - side / 2 + .5, cy - side / 2 + .5, side, side);
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
    ctx.fillText("艾里斑（按 I^0.3 增强显示次级环）", cx, cy + side / 2 + 22);

    // 径向截面 + 与等宽单缝对比（两者都画线性强度，纵轴同尺度）
    const cR = { x: cx + side / 2 + 34, y: 64, w: w - cx - side / 2 - 66, h: h - 124 };
    const n = 260, xs = [], y1 = [], y2 = [];
    for (let i = 0; i <= n; i++) {
      const rr = rmax * i / n;
      xs.push(rr);
      y1.push(airyI(k * rr));
      const al = Math.PI * st.D * 1e-3 * rr * 1e-3 / (st.lambda * 1e-9 * st.z);
      y2.push(Math.pow(al === 0 ? 1 : Math.sin(al) / al, 2));
    }
    const A4 = axes(ctx, cR, [0, rmax], [0, 1.05], { xlabel: "径向坐标 r / mm", ylabel: "I / I₀" });
    curve(ctx, cR, [0, rmax], [0, 1.05], xs, y1, `rgb(${r},${g},${b})`, 2, false, A4);
    ctx.setLineDash([5, 4]);
    curve(ctx, cR, [0, rmax], [0, 1.05], xs, y2, "rgba(255,255,255,.5)", 1.2, false, A4);
    ctx.setLineDash([]);
    // 图例（右上角，避开 y 轴标签）
    setFont(ctx, 11, 500);
    ctx.fillStyle = `rgb(${r},${g},${b})`; ctx.textAlign = "right";
    ctx.fillText("— 圆孔（艾里斑）", cR.x + cR.w - 8, cR.y + 18);
    ctx.fillStyle = white(.5);
    ctx.fillText("- - 等宽单缝", cR.x + cR.w - 8, cR.y + 36);
  },
});

/* ============================================================
   05 光栅衍射
   ============================================================ */
registerModule({
  id: "grating", num: "05",
  title: "多缝光栅", sub: "主极大锐化 · 缺级现象",
  formula: "I = I₀ (sinα/α)² · [sin(Nβ)/(N·sinβ)]²",
  animated: false,
  controls: [
    { key: "N", label: "缝数 N", min: 2, max: 60, step: 1, value: 8, unit: "", fmt: (v) => Math.round(v) },
    { key: "ratio", label: "d/a 比值", min: 2, max: 5, step: 1, value: 2, unit: "", fmt: (v) => Math.round(v) },
    { key: "lambda", label: "波长 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
  ],
  presets: [
    { label: "N = 4", values: { N: 4, ratio: 2 } },
    { label: "N = 16", values: { N: 16, ratio: 2 } },
    { label: "N = 40", values: { N: 40, ratio: 3 } },
  ],
  readouts: (st) => {
    const missing = [];
    for (let k = 1; k <= 5; k++) if (k % st.ratio === 0) missing.push(k);
    const vis = [];
    for (let k = 1; k <= 5; k++) if (k % st.ratio !== 0) vis.push(k);
    return [
      { label: "可见主极大", value: "k = 0, ±" + vis.join(", ±") },
      { label: "缺级级次", value: "k = " + missing.join(", ") },
      { label: "主极大半宽", value: "≈ λ/(Nd)" },
    ];
  },
  explain: "光强 = 单缝衍射因子 × 多缝干涉因子。缝数越多，主极大越尖锐（宽度 ≈ 1/N），光谱分辨率越高；当 d/a = m 为整数时，第 m 级主极大恰好落在单缝因子的零点上——「缺级」。",
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const cR = { x: 70, y: 46, w: w - 140, h: h - 128 };
    const kmax = 4.5; // 视窗略宽，让 k=±4 的缺级线完整可见
    const n = 1400, xs = [], ys = [];
    const I = (k) => {
      const al = Math.PI * k / st.ratio;
      const Fs = Math.abs(al) < 1e-6 ? 1 : Math.pow(Math.sin(al) / al, 2);
      const be = Math.PI * k;
      const Fn = Math.abs(Math.sin(be)) < 1e-6 ? 1 : Math.pow(Math.sin(st.N * be) / (st.N * Math.sin(be)), 2);
      return Fs * Fn;
    };
    for (let i = 0; i <= n; i++) {
      const k = -kmax + 2 * kmax * i / n;
      xs.push(k); ys.push(I(k));
    }
    const ticks = [], labels = [];
    for (let k = -4; k <= 4; k++) { ticks.push(k); labels.push(k === 0 ? "0" : (k > 0 ? "+" : "−") + Math.abs(k)); }
    axes(ctx, cR, [-kmax, kmax], [0, 1.12], {
      xlabel: "衍射级次 k = d sinθ / λ", ylabel: "I / I₀",
      xtickVals: ticks, xtickLabels: labels,
    });
    const A = axes(ctx, cR, [-kmax, kmax], [0, 1.12], {
      xlabel: "衍射级次 k = d sinθ / λ", ylabel: "I / I₀",
      xtickVals: ticks, xtickLabels: labels,
    });
    // 缺级位置虚线
    for (let k = -4; k <= 4; k++) {
      if (k !== 0 && k % st.ratio === 0) {
        ctx.strokeStyle = "rgba(255,255,255,.5)";
        ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(A.px(k), A.py(0)); ctx.lineTo(A.px(k), A.py(1.06)); ctx.stroke();
        ctx.setLineDash([]);
        setFont(ctx, 11, 600);
        ctx.fillStyle = white(.85); ctx.textAlign = "center";
        ctx.fillText("缺级", A.px(k), A.py(1.09) - 10);
      }
    }
    curve(ctx, cR, [-kmax, kmax], [0, 1.12], xs, ys, `rgb(${r},${g},${b})`, 2, false, A);
    // 注意：级次刻度已由坐标轴标注（−4…+4），缺级用虚线标出
  },
});
