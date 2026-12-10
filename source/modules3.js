/* ============================================================
   光的实验室 · modules3.js —— 偏振 / 波前 / 薄膜 / 棱镜
   ============================================================ */
"use strict";

/* ============================================================
   06 偏振与马吕斯定律
   ============================================================ */
registerModule({
  id: "malus", num: "06",
  title: "马吕斯定律", sub: "起偏器与检偏器 · cos²θ",
  formula: "I = I₁ cos²θ，I₁ = I₀/2",
  animated: true,
  initState: { theta: 45, auto: false },
  controls: [
    { key: "theta", label: "检偏角 θ", min: 0, max: 180, step: 1, value: 45, unit: "°", fmt: (v) => Math.round(v) },
    { key: "lambda", label: "光色 λ", min: 380, max: 700, step: 2, value: 590, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
  ],
  tools: [{ label: "自动旋转", default: false, action: (m, on) => { m.state.auto = on; } }],
  readouts: (st) => {
    const I = 0.5 * Math.pow(Math.cos(st.theta * Math.PI / 180), 2);
    return [
      { label: "透射光强", value: I.toFixed(3) + " I₀" },
      { label: "cos²θ", value: Math.pow(Math.cos(st.theta * Math.PI / 180), 2).toFixed(3) },
      { label: "状态", value: Math.abs(Math.cos(st.theta * Math.PI / 180)) < 0.02 ? "消光" : "透光" },
    ];
  },
  explain: "自然光经起偏器后光强减半；再经检偏器，透射分量正比于 cosθ，光强按 cos²θ 衰减。正交时完全消光——这是判断「线偏振」最直接的实验方法。",
  onDrag(m, dx) { m.state.theta = clamp(m.state.theta + dx * 0.4, 0, 180); },
  render(ctx, w, h, st, dt) {
    frame(ctx, w, h);
    if (st.auto) { st.theta = (st.theta + dt * 60) % 180; syncControl(st._m, "theta"); }
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const th = st.theta * Math.PI / 180;
    const I1 = 0.5, I2 = I1 * Math.cos(th) * Math.cos(th);

    // —— 左：光路示意 ——
    const cx0 = 90, cy = h / 2 + 10;
    const src = { x: 34, y: cy };
    // 光源光晕
    const grd = ctx.createRadialGradient(src.x, src.y, 2, src.x, src.y, 70);
    grd.addColorStop(0, white(.85));
    grd.addColorStop(.3, `rgba(${r},${g},${b},.35)`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, cy - 80, 170, 160);

    function polarizer(x, angle, label, theta0) {
      const rad = 56;
      ctx.save();
      ctx.translate(x, cy);
      // 盘体
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,255,255,.04)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5;
      ctx.stroke();
      // 透振方向网格线（裁剪在盘内）
      ctx.save();
      ctx.beginPath(); ctx.arc(0, 0, rad - 2, 0, Math.PI * 2); ctx.clip();
      ctx.rotate(angle);
      ctx.strokeStyle = "rgba(255,255,255,.55)";
      ctx.lineWidth = 1.2;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 9, -rad + 6); ctx.lineTo(i * 9, rad - 6);
        ctx.stroke();
      }
      // 透振轴
      ctx.strokeStyle = "rgba(255,210,122,.9)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -rad + 4); ctx.lineTo(0, rad - 4); ctx.stroke();
      ctx.restore();
      ctx.restore();
      setFont(ctx, 12, 500);
      ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText(label, x, cy + rad + 22);
    }

    // 光束（亮度随 I2）
    const beam = (x1, x2, I) => {
      const c = `rgba(${r},${g},${b},${clamp(I * 2.2, 0.08, 1)})`;
      ctx.strokeStyle = c; ctx.lineWidth = 10 + I * 8;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke();
    };
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("自然光", 8, cy - 62);
    beam(16, cx0 - 56, I1);
    polarizer(cx0, 0, "起偏器 P₁", 0);
    const cx1 = cx0 + 190;
    const sx = cx1 + 90;
    beam(cx0 + 58, cx1 - 58, I1);
    polarizer(cx1, th, "检偏器 P₂", 0);
    beam(cx1 + 60, sx - 8, I2);
    // θ 角弧（带竖直参考线）
    ctx.save();
    ctx.translate(cx1, cy);
    ctx.strokeStyle = "rgba(255,255,255,.3)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(0, -74); ctx.lineTo(0, -40); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,210,122,.8)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(0, 0, 74, -Math.PI / 2, -Math.PI / 2 + th); ctx.stroke();
    setFont(ctx, 12, 500); ctx.fillStyle = "rgba(255,210,122,.9)"; ctx.textAlign = "left";
    ctx.fillText("θ=" + Math.round(st.theta) + "°", cx1 + 84, cy + 4);
    ctx.restore();
    // 屏：光束落点形成光斑
    ctx.fillStyle = "rgba(255,255,255,.06)";
    ctx.fillRect(sx, cy - 66, 12, 132);
    const sI = clamp(I2 * 2.4, 0, 1);
    const spot = ctx.createRadialGradient(sx + 6, cy, 1, sx + 6, cy, 34);
    spot.addColorStop(0, `rgba(${r},${g},${b},${sI})`);
    spot.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = spot;
    ctx.fillRect(sx - 30, cy - 34, 72, 68);
    setFont(ctx, 12, 500);
    ctx.fillStyle = faint; ctx.textAlign = "center";
    ctx.fillText("观察屏", sx + 6, cy + 62);

    // —— 右：I–θ 曲线 ——
    const cR = { x: w * 0.5 + 40, y: 46, w: w * 0.5 - 90, h: h - 110 };
    const n = 240, xs = [], ys = [];
    for (let i = 0; i <= n; i++) {
      const a = i / n * 180;
      xs.push(a);
      ys.push(0.5 * Math.pow(Math.cos(a * Math.PI / 180), 2));
    }
    const A = axes(ctx, cR, [-2, 182], [0, 0.6], {
      xlabel: "检偏角 θ / °", ylabel: "I / I₀",
      xtickVals: [0, 45, 90, 135, 180],
      xtickLabels: ["0°", "45°", "90°", "135°", "180°"],
    });
    curve(ctx, cR, [-2, 182], [0, 0.6], xs, ys, `rgb(${r},${g},${b})`, 2, false, A);
    ctx.fillStyle = white(.95);
    ctx.beginPath(); ctx.arc(A.px(st.theta), A.py(I2), 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = faint;
    setFont(ctx, 11, 500); ctx.textAlign = "center";
    ctx.fillText("I₁ = I₀/2", A.px(150), A.py(0.56));
  },
});

/* ============================================================
   07 偏振光的合成 · 三维螺旋
   ============================================================ */
registerModule({
  id: "pol3d", num: "07",
  title: "偏振态的三维螺旋", sub: "两正交分量合成 · 线 / 椭圆 / 圆偏振",
  formula: "Ex=A₁cos(kz−ωt), Ey=A₂cos(kz−ωt+δ)",
  animated: true,
  initState: { delta: 90, A2: 1, animate: false, rx: 0.9, rz: 0.6, phase: 0.6 },
  controls: [
    { key: "delta", label: "相位差 δ", min: 0, max: 360, step: 2, value: 90, unit: "°", fmt: (v) => Math.round(v) },
    { key: "A2", label: "振幅比 A₂/A₁", min: 0.2, max: 1, step: 0.02, value: 1, unit: "", fmt: (v) => v.toFixed(2) },
    { key: "lambda", label: "光色 λ", min: 380, max: 700, step: 2, value: 560, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
  ],
  tools: [{ label: "播放动画", default: true, action: (m, on) => { m.state.animate = on; } }],
  presets: [
    { label: "线偏振 δ=0", values: { delta: 0, A2: 1 } },
    { label: "椭圆偏振 δ=45°", values: { delta: 45, A2: 1 } },
    { label: "圆偏振 δ=90°", values: { delta: 90, A2: 1 } },
  ],
  readouts: (st) => {
    const d = st.delta % 360, isLine = Math.abs(Math.sin(d * Math.PI / 180)) < 0.02;
    const isCirc = Math.abs(d - 90) < 3 || Math.abs(d - 270) < 3;
    const circ = isCirc && Math.abs(st.A2 - 1) < 0.03;
    let type = isLine ? "线偏振" : circ ? "圆偏振" : "椭圆偏振";
    let hand = "";
    if (!isLine) hand = Math.sin(d * Math.PI / 180) > 0 ? "左旋" : "右旋";
    return [
      { label: "偏振态", value: type + (hand ? " · " + hand : "") },
      { label: "δ", value: Math.round(st.delta) + "°" },
      { label: "A₂/A₁", value: st.A2.toFixed(2) },
    ];
  },
  explain: "沿 z 传播的光由两个正交分量合成。δ=0 或 180° 时轨迹是直线（线偏振）；δ=±90° 且 A₁=A₂ 时是圆；其余为椭圆。拖动画面可以旋转视角，播放动画可看到 δ 连续扫描时偏振态的周期演化。",
  onDrag(m, dx, dy) {
    m.state.rz += dx * 0.01;
    m.state.rx = clamp(m.state.rx + dy * 0.01, -1.4, 1.4);
  },
  render(ctx, w, h, st, dt) {
    frame(ctx, w, h);
    if (st.animate) { st.delta = (st.delta + dt * 90) % 360; st.phase += dt * 4; syncControl(st._m, "delta"); }
    const [r, g, b] = wavelengthToRGB(st.lambda);
    const A1 = 1, A2 = st.A2;
    const del = st.delta * Math.PI / 180;
    const cx = w * 0.46, cy = h / 2 - 26, s = Math.min((h - 120) / 3.6, w * 0.17);
    const cr = Math.cos(st.rz), sr = Math.sin(st.rz);
    const cxr = Math.cos(st.rx), sxr = Math.sin(st.rx);
    const proj = (x, y, z) => {
      const x1 = x * cr - y * sr, y1 = x * sr + y * cr;
      const zz = z * 0.7; // z 轴压缩：拉开圈距，保证螺旋层次
      const y2 = y1 * cxr - zz * sxr, z2 = y1 * sxr + zz * cxr;
      return [cx + x1 * s, cy - y2 * s, z2];
    };
    // 坐标轴（过原点的三条细轴线，末端标轴名）
    const ax1 = proj(-1.4, 0, 0), ax2 = proj(1.4, 0, 0);
    const ay1 = proj(0, -1.4, 0), ay2 = proj(0, 1.4, 0);
    const az0 = proj(0, 0, -0.12), az2 = proj(0, 0, 3.5);
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax1[0], ax1[1]); ctx.lineTo(ax2[0], ax2[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ay1[0], ay1[1]); ctx.lineTo(ay2[0], ay2[1]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(az0[0], az0[1]); ctx.lineTo(az2[0], az2[1]); ctx.stroke();
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("E_x", ax2[0] + 6, ax2[1] + 4);
    ctx.fillText("E_y", ay2[0] - 16, ay2[1] - 6);
    ctx.fillText("z", az2[0] + 4, az2[1] - 8);
    // 螺旋（恒定描边，避免与白色虚线椭圆混淆）
    const N = 300;
    for (let i = 0; i < N; i++) {
      const u = 3 * i / N, u2 = 3 * (i + 1) / N;
      const p1 = proj(A1 * Math.cos(2 * Math.PI * u - st.phase), A2 * Math.cos(2 * Math.PI * u - st.phase + del), u);
      const p2 = proj(A1 * Math.cos(2 * Math.PI * u2 - st.phase), A2 * Math.cos(2 * Math.PI * u2 - st.phase + del), u2);
      ctx.strokeStyle = `rgba(${r},${g},${b},${(0.55 + 0.45 * i / N).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
    }
    // z=0 处的瞬时电矢量（白点 + 从原点出发的箭头）
    const tip = proj(A1 * Math.cos(-st.phase), A2 * Math.cos(-st.phase + del), 0);
    const o0 = proj(0, 0, 0);
    ctx.strokeStyle = "rgba(255,255,255,.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(o0[0], o0[1]); ctx.lineTo(tip[0], tip[1]); ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(tip[0], tip[1], 4.5, 0, Math.PI * 2); ctx.fill();
    setFont(ctx, 11, 500); ctx.fillStyle = white(.6); ctx.textAlign = "left";
    ctx.fillText("白点：z = 0 处瞬时电矢量（轨迹见右侧俯视）", 40, 28);

    // —— 右侧：俯视偏振椭圆 ——
    const px0 = cx + s * 1.72 + 52, py0 = h / 2 + 16, s2 = Math.min(h * 0.42, w - px0 - 50) * 0.9;
    ctx.strokeStyle = "rgba(255,255,255,.2)";
    ctx.beginPath(); ctx.moveTo(px0 - s2 * 1.15, py0); ctx.lineTo(px0 + s2 * 1.15, py0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px0, py0 - s2 * 1.15); ctx.lineTo(px0, py0 + s2 * 1.15); ctx.stroke();
    ctx.strokeStyle = `rgb(${r},${g},${b})`; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const tt = 2 * Math.PI * i / 140;
      const x = px0 + A1 * Math.cos(tt - st.phase) * s2;
      const y = py0 - A2 * Math.cos(tt - st.phase + del) * s2;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    // 端点 + 从圆心出发的电矢量 + 旋向箭头（沿椭圆切线）
    const tpx = px0 + A1 * Math.cos(-st.phase) * s2;
    const tpy = py0 - A2 * Math.cos(-st.phase + del) * s2;
    ctx.strokeStyle = "rgba(255,255,255,.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(tpx, tpy); ctx.stroke();
    const tx = -A1 * Math.sin(-st.phase), ty = A2 * Math.sin(-st.phase + del);
    const tn = Math.hypot(tx, ty) || 1;
    const ux = tx / tn, uy = ty / tn;
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(tpx + ux * 10, tpy + uy * 10);
    ctx.lineTo(tpx + ux * 26, tpy + uy * 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(tpx + ux * 26, tpy + uy * 26);
    ctx.lineTo(tpx + ux * 12 + uy * 7, tpy + uy * 12 - ux * 7);
    ctx.lineTo(tpx + ux * 12 - uy * 7, tpy + uy * 12 + ux * 7);
    ctx.closePath(); ctx.fillStyle = "#fff"; ctx.fill();
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
    ctx.fillText("俯视（沿 z 看）", px0, py0 + s2 * 1.15 + 22);
    ctx.fillText("Eₓ", px0 + s2 * 1.15 + 12, py0 + 4);
    ctx.fillText("E_y", px0, py0 - s2 * 1.15 - 8);
  },
});

/* ============================================================
   08 双缝波前传播
   ============================================================ */
registerModule({
  id: "wave", num: "08",
  title: "波前传播", sub: "两列球面波的实时叠加",
  formula: "E = Σ Aᵢ cos(krᵢ − ωt) / rᵢ",
  animated: true,
  initState: { d: 12, speed: 1, animate: true, phase: 0, cache: null, mode: "avg" },
  controls: [
    { key: "d", label: "缝间距 d", min: 6, max: 40, step: 1, value: 12, unit: "λ", fmt: (v) => Math.round(v) },
    { key: "lambda", label: "光色 λ", min: 380, max: 700, step: 2, value: 633, unit: "nm", fmt: (v) => Math.round(v), spectral: true },
    { key: "speed", label: "动画速度", min: 0.2, max: 3, step: 0.1, value: 1, unit: "×", fmt: (v) => v.toFixed(1) },
  ],
  tools: [
    { label: "瞬时波动画", default: false, action: (m, on) => { m.state.mode = on ? "wave" : "avg"; } },
    { label: "暂停 / 播放", default: false, action: (m, on) => { m.state.animate = !on; } },
  ],
  readouts: (st) => {
    const z = 34, dx = z / st.d;
    return [
      { label: "远场条纹间距", value: dx.toFixed(2) + " λ" },
      { label: "屏距", value: "34 λ" },
      { label: "视场 ±13λ", value: "近场条纹中心宽、边缘密" },
    ];
  },
  presets: [
    { label: "窄缝距 d = 6λ", values: { d: 6 } },
    { label: "经典 d = 12λ", values: { d: 12 } },
    { label: "宽缝距 d = 24λ", values: { d: 24 } },
  ],
  explain: "默认显示两列球面波叠加的「时间平均光强」——这就是眼睛实际看到的稳定干涉条纹。点右上角「瞬时波动画」可以切换到随时间振荡的瞬时电场，看到波前相位同步推进、波纹向外「流动」而条纹位置不动。以波长为长度单位，否则 0.6 μm 的波前在毫米尺度的画面里根本无法分辨。",
  render(ctx, w, h, st, dt, t) {
    // 画布尚未完成布局（极小尺寸）时直接跳过，防止负尺寸导致异常
    if (w < 40 || h < 40) return;
    // 限帧：约 30fps 足够流畅，避免占据过多 CPU
    if (t - (st._lastRender || -1) < 0.033) return;
    st._lastRender = t;
    frame(ctx, w, h);
    if (st.animate) st.phase += dt * 2 * Math.PI * st.speed;
    const xspan = [-30, 35.2], yspan = [-13, 13], z = 34; // 场略超出观察屏，屏线清晰可辨
    // 布局：上方波场（占主体），下方一条与波场同宽的屏上光强曲线
    const profH = Math.max(64, Math.min(96, h * 0.16));
    const sx = Math.min((w - 80) / (xspan[1] - xspan[0]),
                        (h - 80 - profH - 50) / (yspan[1] - yspan[0]));
    if (!(sx > 0) || !Number.isFinite(sx)) return;
    const W = (xspan[1] - xspan[0]) * sx, H = (yspan[1] - yspan[0]) * sx;
    const total = H + 26 + profH + 12;
    const top = (h - total) / 2;
    const offX = 40, offY = top + 8 + H / 2;
    // 场网格分辨率 = 显示像素数（1:1 渲染，不做放大重采样，从根源上消除
    // 逐帧重采样造成的画面“沸腾/闪烁”；Retina 下按比例提高，但设上限保性能）
    const dpr = Math.min(ctx.getTransform().a || 1, 2);
    const pxW = Math.max(2, Math.round(W * dpr));
    const pxH = Math.max(2, Math.round(H * dpr));
    const Nx = Math.min(pxW, 900), Ny = Math.min(pxH, 420);
    const key = st.d + "|" + Nx + "|" + Ny;
    if (!st.cache || st.cache.key !== key) {
      const r1 = new Float32Array(Nx * Ny), r2 = new Float32Array(Nx * Ny);
      const A1 = new Float32Array(Nx * Ny), A2 = new Float32Array(Nx * Ny);
      const hd = st.d / 2;
      for (let j = 0; j < Ny; j++) {
        const y = yspan[0] + (yspan[1] - yspan[0]) * j / Ny;
        for (let i = 0; i < Nx; i++) {
          const x = xspan[0] + (xspan[1] - xspan[0]) * i / Nx;
          const a = Math.hypot(x + hd, y), b = Math.hypot(x - hd, y);
          const k = i + j * Nx;
          r1[k] = Math.max(a, .7); r2[k] = Math.max(b, .7);
          A1[k] = 1 / r1[k]; A2[k] = 1 / r2[k];   // 球面波：振幅 ∝ 1/r
        }
      }
      st.cache = { key, r1, r2, A1, A2 };
      st.cache.img = ctx.createImageData(Nx, Ny);
      st.cache.tmp = new Uint8ClampedArray(Nx * Ny * 4);  // 模糊中间缓冲（复用，避免每帧分配）
      st.cache.cnv = document.createElement("canvas");
      st.cache.cnv.width = Nx; st.cache.cnv.height = Ny;
    }
    const { r1, r2, A1, A2, img, cnv, tmp } = st.cache;
    const data = img.data;
    const ph = st.phase;
    const useAvg = st.mode !== "wave";
    if (useAvg) {
      // —— 时间平均光强场（默认模式：稳定条纹，完全无闪烁） ——
      if (!st.cache.avg || st.cache.avgD !== st.d || st.cache.avgL !== st.lambda) {
        // 先算一遍强度找最大值（归一化用）
        let mx = 1e-9;
        for (let k = 0; k < Nx * Ny; k++) {
          const I = Math.pow(A1[k] * Math.cos(2 * Math.PI * r1[k]) + A2[k] * Math.cos(2 * Math.PI * r2[k]), 2)
                  + Math.pow(A1[k] * Math.sin(2 * Math.PI * r1[k]) + A2[k] * Math.sin(2 * Math.PI * r2[k]), 2);
          if (I > mx) mx = I;
        }
        const av = new Uint8ClampedArray(Nx * Ny * 4);
        const [cr, cg, cb] = wavelengthToRGB(st.lambda);
        for (let k = 0; k < Nx * Ny; k++) {
          const I = Math.pow(A1[k] * Math.cos(2 * Math.PI * r1[k]) + A2[k] * Math.cos(2 * Math.PI * r2[k]), 2)
                  + Math.pow(A1[k] * Math.sin(2 * Math.PI * r1[k]) + A2[k] * Math.sin(2 * Math.PI * r2[k]), 2);
          const a = Math.pow(I / mx, 0.25);   // 强压缩动态范围，让外围条纹清晰可见
          const p = k * 4;
          av[p] = cr * a; av[p + 1] = cg * a; av[p + 2] = cb * a; av[p + 3] = 255;
        }
        st.cache.avg = av;
        st.cache.avgD = st.d;
        st.cache.avgL = st.lambda;
      }
      data.set(st.cache.avg);
    } else {
      // —— 瞬时场（动画模式） ——
      for (let k = 0; k < Nx * Ny; k++) {
        const e = A1[k] * Math.cos(2 * Math.PI * r1[k] - ph) + A2[k] * Math.cos(2 * Math.PI * r2[k] - ph);
        // 压缩动态范围但保留正负，得到明显的蓝白红
        const v = Math.sign(e) * Math.pow(Math.min(Math.abs(e), 2.5) / 2.5, 0.3);
        let R, G, B;
        if (v >= 0) { R = 255; G = Math.round(255 * (1 - v)); B = Math.round(255 * (1 - v)); }
        else { B = 255; G = Math.round(255 * (1 + v)); R = Math.round(255 * (1 + v)); }
        const p = k * 4;
        data[p] = R; data[p + 1] = G; data[p + 2] = B; data[p + 3] = 255;
      }
      // 两遍 1D 均值（横 + 纵，各 3 点），压掉 λ 尺度的载波、突出条纹包络
      const blurAxis = (src, dst, w2, h2, horiz) => {
        for (let j = 0; j < h2; j++) {
          for (let i = 0; i < w2; i++) {
            const p = (i + j * w2) * 4;
            const ia = horiz ? Math.max(0, i - 1) : i;
            const ib = horiz ? Math.min(w2 - 1, i + 1) : i;
            const ja = horiz ? j : Math.max(0, j - 1);
            const jb = horiz ? j : Math.min(h2 - 1, j + 1);
            const q1 = (ia + ja * w2) * 4, q2 = (ib + jb * w2) * 4;
            dst[p] = (src[q1] + src[p] + src[q2]) / 3;
            dst[p + 1] = (src[q1 + 1] + src[p + 1] + src[q2 + 1]) / 3;
            dst[p + 2] = (src[q1 + 2] + src[p + 2] + src[q2 + 2]) / 3;
            dst[p + 3] = 255;
          }
        }
      };
      blurAxis(data, tmp, Nx, Ny, true);
      blurAxis(tmp, data, Nx, Ny, false);
    }
    // 1:1 像素映射到目标区域（仅当网格分辨率=显示分辨率时），
    // 否则用离屏画布按目标尺寸绘制——但保留平滑缩放
    cnv.getContext("2d").putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(cnv, offX, offY - H / 2, W, H);
    // 屏（x = 34λ）+ 标注
    const sxPix = offX + (z - xspan[0]) * sx;
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sxPix, offY - H / 2); ctx.lineTo(sxPix, offY + H / 2); ctx.stroke();
    setFont(ctx, 11, 500); ctx.fillStyle = white(.8); ctx.textAlign = "left";
    ctx.fillText("观察屏", sxPix + 6, offY - H / 2 + 12);
    // 两源标记（深色描边保证可读）
    for (const sign of [-1, 1]) {
      const sxp = offX + (sign * st.d / 2 - xspan[0]) * sx;
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(sxp, offY, 3.5, 0, Math.PI * 2); ctx.fill();
      setFont(ctx, 11, 700);
      ctx.strokeStyle = "rgba(5,7,13,.9)";
      ctx.lineWidth = 4;
      const lbl = sign < 0 ? "S₁" : "S₂";
      ctx.strokeText(lbl, sxp + (sign < 0 ? -14 : 6), offY - 8);
      ctx.fillStyle = "#fff";
      ctx.fillText(lbl, sxp + (sign < 0 ? -14 : 6), offY - 8);
    }
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText(useAvg ? "时间平均光强 I（稳定干涉条纹）· 竖线为观察屏"
                        : "瞬时电场 E（蓝白红）· 竖线为观察屏", offX, offY - H / 2 - 14);

    // —— 下方：屏上时间平均光强 I(y)（与波场共用同一 y 坐标） ——
    const pR = { x: offX, y: offY + H / 2 + 26, w: W, h: profH };
    const n = 700, Is = [];
    for (let i = 0; i <= n; i++) {
      const y = yspan[0] + (yspan[1] - yspan[0]) * i / n;
      const a = Math.max(Math.hypot(z + st.d / 2, y), 0.7);
      const b = Math.max(Math.hypot(z - st.d / 2, y), 0.7);
      const v = Math.abs(Math.cos(2 * Math.PI * a) / a + Math.cos(2 * Math.PI * b) / b);
      const iv = v * v;
      Is.push(Number.isFinite(iv) ? iv : 0);   // 防 NaN 污染整条曲线
    }
    let mI = Math.max(...Is);
    if (!Number.isFinite(mI) || mI <= 1e-9) mI = 1;
    const mapX = (y) => pR.x + (y - yspan[0]) / (yspan[1] - yspan[0]) * pR.w;
    const mapY = (I) => pR.y + pR.h - (I / (mI * 1.08)) * pR.h;
    // 底板 + 填充
    ctx.strokeStyle = "rgba(255,255,255,.28)";
    ctx.strokeRect(pR.x + .5, pR.y + .5, pR.w, pR.h);
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = mapX(yspan[0] + (yspan[1] - yspan[0]) * i / n), y = mapY(Is[i]);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.lineTo(mapX(yspan[1]), pR.y + pR.h); ctx.lineTo(mapX(yspan[0]), pR.y + pR.h);
    ctx.closePath();
    ctx.fillStyle = "rgba(150,190,255,.12)";
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const x = mapX(yspan[0] + (yspan[1] - yspan[0]) * i / n), y = mapY(Is[i]);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1; ctx.stroke();
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("屏上时间平均光强 I(y)（与上图同 y 坐标）", pR.x, pR.y - 8);
    ctx.fillText("I_max", pR.x + 8, pR.y + 14);
    ctx.fillText("0", pR.x + 8, pR.y + pR.h - 6);
  },
});

/* ============================================================
   09 薄膜干涉 · 肥皂膜的色彩
   ============================================================ */
registerModule({
  id: "thinfilm", num: "09",
  title: "薄膜干涉", sub: "肥皂泡的色彩从哪里来",
  formula: "Δ = 2nd cosθ + λ/2（含半波损失）",
  animated: false,
  controls: [
    { key: "d0", label: "膜厚 d₀", min: 80, max: 900, step: 10, value: 200, unit: "nm", fmt: (v) => Math.round(v) },
    { key: "grad", label: "厚度梯度 Δd", min: 0, max: 1200, step: 10, value: 500, unit: "nm", fmt: (v) => Math.round(v) },
    { key: "n", label: "折射率 n", min: 1.3, max: 1.6, step: 0.01, value: 1.4, unit: "", fmt: (v) => v.toFixed(2) },
    { key: "theta", label: "视角 θ", min: 0, max: 60, step: 1, value: 0, unit: "°", fmt: (v) => Math.round(v) },
  ],
  presets: [
    { label: "楔形膜", values: { d0: 200, grad: 500 } },
    { label: "均匀厚膜", values: { d0: 500, grad: 0 } },
    { label: "极薄膜", values: { d0: 100, grad: 150 } },
  ],
  readouts: (st) => {
    const dmid = st.d0 + st.grad / 2;
    return [
      { label: "膜厚范围", value: st.d0 + " ~ " + (st.d0 + st.grad) + " nm" },
      { label: "2nd cosθ（均值）", value: (2 * st.n * dmid * Math.cos(Math.asin(Math.sin(st.theta * Math.PI / 180) / st.n))).toFixed(0) + " nm" },
      { label: "本质", value: "等厚干涉 + 白光" },
    ];
  },
  explain: "白光里每个波长在膜上经历不同的光程差 Δ = 2nd cosθ + λ/2（计入一个表面反射的半波损失），各自相长或相消；把 380–780 nm 逐波长算出强度再按「波长→颜色」叠加，就得到肥皂泡那样的虹彩。膜厚只要差零点几微米，颜色就完全不同，且 d→0 时为暗纹。",
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const ct = Math.cos(Math.asin(Math.sin(st.theta * Math.PI / 180) / st.n));
    // 预计算波长权重
    const lam = [];
    for (let l = 380; l <= 780; l += 4) {
      const [r, g, b] = wavelengthToRGB(l);
      lam.push({ l, r, g, b });
    }
    const px0 = 40, py0 = 40, W = w - 150, H = h - 90;
    const rows = Math.max(60, Math.round(H / 4));
    const filmColor = (d) => {
      let R = 0, G = 0, B = 0, tot = 0;
      for (const { l, r, g, b } of lam) {
        const I = 0.5 * (1 - Math.cos(4 * Math.PI * st.n * d * ct / l));
        R += r * I; G += g * I; B += b * I; tot += I;
      }
      R /= tot; G /= tot; B /= tot;               // 加权平均色（0..255）
      const m = Math.max(R, G, B, 1);
      const t = 0.75;                             // 向纯色端拉伸，得到虹彩色相
      let cr = R * (1 - t) + 255 * R / m * t;
      let cg = G * (1 - t) + 255 * G / m * t;
      let cb = B * (1 - t) + 255 * B / m * t;
      const lum = tot / (lam.length * 0.5);       // 相对总反射率：相消处变暗
      const f = 0.12 + 0.88 * clamp(lum, 0, 1);
      return [Math.round(clamp(cr * f, 0, 255)),
              Math.round(clamp(cg * f, 0, 255)),
              Math.round(clamp(cb * f, 0, 255))];
    };
    for (let j = 0; j <= rows; j++) {
      const d = st.d0 + st.grad * j / rows; // nm
      const [R, G, B] = filmColor(d);
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      const yTop = py0 + j * H / rows;
      const rowH = Math.min(py0 + H - yTop, Math.ceil(H / rows) + 1);
      if (rowH > 0) ctx.fillRect(px0, yTop, W, rowH);
    }
    ctx.strokeStyle = AXIS;
    ctx.strokeRect(px0 + .5, py0 + .5, W, H);
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("薄端 · d = " + st.d0 + " nm", px0, py0 - 12);
    ctx.fillText("厚端 · d = " + (st.d0 + st.grad) + " nm", px0, py0 + H + 24);
    // 膜厚方向箭头（楔形膜顶部内侧，短而明确）
    ctx.strokeStyle = white(.7); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(px0 + 16, py0 + 8); ctx.lineTo(px0 + 16, py0 + 44); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px0 + 16, py0 + 44); ctx.lineTo(px0 + 10, py0 + 34);
    ctx.moveTo(px0 + 16, py0 + 44); ctx.lineTo(px0 + 22, py0 + 34); ctx.stroke();
    ctx.fillStyle = white(.8);
    ctx.fillText("d 增大", px0 + 20, py0 + 22);
    // 右侧色卡：平均色 + 沿膜厚的色阶（与楔形膜的色带逐段对应）
    const swX = px0 + W + 26, swW = w - swX - 26;
    const dmid = st.d0 + st.grad / 2;
    {
      const [R, G, B] = filmColor(dmid);
      ctx.fillStyle = `rgb(${R},${G},${B})`;
    }
    ctx.beginPath();
    ctx.arc(swX + swW / 2, py0 + 42, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = AXIS; ctx.stroke();
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
    ctx.fillText("中点膜厚色", swX + swW / 2, py0 + 86);
    // 竖向色阶条（沿膜厚方向的连续颜色，高密度采样）
    const barX = swX + 8, barW = 16, barY = py0 + 118, barH = H - 160;
    const lg = ctx.createLinearGradient(0, barY, 0, barY + barH);
    const NSTOP = 48;
    for (let k = 0; k <= NSTOP; k++) {
      const dk = st.d0 + st.grad * k / NSTOP;
      const [R, G, B] = filmColor(dk);
      lg.addColorStop(k / NSTOP, `rgb(${R},${G},${B})`);
    }
    ctx.fillStyle = lg;
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = AXIS;
    ctx.strokeRect(barX + .5, barY + .5, barW, barH);
    setFont(ctx, 11, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    for (let k = 0; k <= 4; k++) {
      const dk = st.d0 + st.grad * k / 4;
      ctx.fillText(dk + " nm", barX + barW + 8, barY + barH * k / 4 + 4);
    }
    setFont(ctx, 11, 500); ctx.fillStyle = white(.55); ctx.textAlign = "center";
    ctx.fillText("色阶沿膜厚", swX + swW / 2, py0 + 104);
  },
});

/* ============================================================
   10 棱镜色散
   ============================================================ */
registerModule({
  id: "prism", num: "10",
  title: "棱镜色散", sub: "白光分解 · 斯涅耳定律逐波长追迹",
  formula: "n(λ) = n₀ + B/λ²（柯西色散公式）",
  animated: false,
  controls: [
    { key: "theta", label: "入射角 θ", min: 20, max: 75, step: 1, value: 50, unit: "°", fmt: (v) => Math.round(v) },
    { key: "A", label: "顶角 A", min: 40, max: 70, step: 1, value: 60, unit: "°", fmt: (v) => Math.round(v) },
    { key: "B", label: "色散强度 B", min: 0.004, max: 0.03, step: 0.001, value: 0.012, unit: "μm²", fmt: (v) => v.toFixed(3) },
  ],
  presets: [
    { label: "玻璃棱镜", values: { theta: 50, A: 60, B: 0.012 } },
    { label: "强色散", values: { theta: 50, A: 60, B: 0.025 } },
  ],
  readouts: (st) => {
    const nMid = nOf(st, 550);
    const th = st.theta * Math.PI / 180, A = st.A * Math.PI / 180;
    // 棱镜内入射角与临界角：超过临界角时第二面发生全反射，没有出射光
    const i2 = Math.asin(clamp(Math.sin(th) / nMid, -1, 1));
    const inner = A - i2;
    const crit = Math.asin(clamp(1 / nMid, -1, 1));
    const tir = inner > crit;
    const dev = tir ? 0 : Math.asin(clamp(nMid * Math.sin(inner), -1, 1));
    const devDeg = (th + dev - A) * 180 / Math.PI;
    return [
      tir
        ? { label: "550nm", value: "全反射（无出射光）" }
        : { label: "550nm 偏向角", value: devDeg.toFixed(1) + "°" },
      { label: "棱内入射角", value: (inner * 180 / Math.PI).toFixed(1) + "° / 临界 " + (crit * 180 / Math.PI).toFixed(1) + "°" },
      { label: "n(400nm)", value: nOf(st, 400).toFixed(3) },
      { label: "n(700nm)", value: nOf(st, 700).toFixed(3) },
    ];
  },
  explain: "介质的折射率随波长变化（柯西公式：短波折射强）。白光进入棱镜后，紫光偏折最大、红光最小，出射后展开成光谱。调整入射角与顶角滑块，可以观察偏向角、色散宽度甚至全反射的变化。",
  onDrag(m, dx) { m.state.theta = clamp(m.state.theta + dx * 0.15, 20, 75); },
  render(ctx, w, h, st) {
    frame(ctx, w, h);
    const cx = w * 0.30, yA = 118, Hp = Math.min(h - 250, w * 0.36);
    const beta = st.A * Math.PI / 180 / 2;
    const hb = Hp * Math.tan(beta);
    const P0 = [cx, yA], P1 = [cx - hb, yA + Hp], P2 = [cx + hb, yA + Hp];
    // 面法线
    const n1 = [Math.cos(beta), Math.sin(beta)];      // 左面·朝内
    const n2 = [Math.cos(beta), -Math.sin(beta)];     // 右面·朝外
    // 入射光线（与左面法线成 θ 角）
    const d0 = [Math.cos(beta - st.theta * Math.PI / 180), Math.sin(beta - st.theta * Math.PI / 180)];
    // 入射点：取左面中点，沿 −d0 反推起点（夹到画布内）
    const faceMid = [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2];
    const len = Math.min(hb * 1.9, faceMid[0] - 36);
    const entry = [faceMid[0] - d0[0] * len, faceMid[1] - d0[1] * len];
    const hit = lineSeg(entry, d0, P0, P1);
    if (!hit) { setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center"; ctx.fillText("（调整入射角）", w / 2, h / 2); return; }
    const hitP = hit;
    const screenX = cx + hb + 70;
    // 棱镜
    ctx.fillStyle = "rgba(140,170,255,.13)";
    ctx.strokeStyle = "rgba(170,200,255,.85)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(P0[0], P0[1]); ctx.lineTo(P1[0], P1[1]);
    ctx.lineTo(P2[0], P2[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 入射白光线（虚线到交点）
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(entry[0], entry[1]); ctx.lineTo(hitP[0], hitP[1]); ctx.stroke();
    ctx.setLineDash([]);
    setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "left";
    ctx.fillText("白光", entry[0] - 12, entry[1] - 6);
    // 法线 + 入射角弧 + 标注
    const npx = hitP[0] + n1[0] * 40, npy = hitP[1] + n1[1] * 40;
    ctx.strokeStyle = "rgba(255,255,255,.38)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hitP[0] - n1[0] * 26, hitP[1] - n1[1] * 26); ctx.lineTo(npx, npy); ctx.stroke();
    ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(hitP[0] + n1[0] * 18, hitP[1] + n1[1] * 18); ctx.lineTo(hitP[0] + n1[0] * 34, hitP[1] + n1[1] * 34); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.fillText("法线", npx + n1[0] * 12 + 2, npy + n1[1] * 12 + 2);
    const thRad = st.theta * Math.PI / 180;
    ctx.strokeStyle = "rgba(255,210,122,.8)";
    ctx.lineWidth = 1.3;
    // 入射角弧：画在入射光线与法线之间（空气侧），跨度恰为 θ
    const aRay = Math.atan2(-d0[1], -d0[0]);   // 入射光线的反向（指向光源）
    const aNOut = Math.atan2(-n1[1], -n1[0]);  // 法线在空气侧的方向
    ctx.beginPath();
    ctx.arc(hitP[0], hitP[1], 34, Math.min(aRay, aNOut), Math.max(aRay, aNOut));
    ctx.stroke();
    const aMid = (aRay + aNOut) / 2;
    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillText("θ = " + st.theta + "°", hitP[0] + Math.cos(aMid) * 52 - 16, hitP[1] + Math.sin(aMid) * 52 + 4);
    ctx.fillText("A = " + st.A + "°", cx - 10, yA - 14);
    // 追迹 9 条波长
    const lams = [700, 650, 600, 550, 500, 450, 400];
    const exits = [];
    for (const l of lams) {
      const nn = nOf(st, l);
      const d1 = refract(d0, n1, 1 / nn);
      if (!d1) continue;
      const hit2 = lineSeg(hitP, d1, P0, P2);
      if (!hit2) continue;
      const d2 = refract(d1, n2, nn);
      if (!d2 || d2[0] < 0.05) {
        // 全反射：画出反射光线，向棱镜底部延伸
        const nd = d1[0] * n2[0] + d1[1] * n2[1];
        const rd = [d1[0] - 2 * nd * n2[0], d1[1] - 2 * nd * n2[1]];
        const t3 = rd[1] > 0.05 ? (yA + Hp + 30 - hit2[1]) / rd[1] : 0;
        ctx.strokeStyle = "rgba(255,255,255,.35)";
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(hit2[0], hit2[1]);
        ctx.lineTo(hit2[0] + rd[0] * t3, hit2[1] + rd[1] * t3);
        ctx.stroke(); ctx.setLineDash([]);
        continue;
      }
      const t2 = (screenX - hit2[0]) / d2[0];
      const y2 = hit2[1] + t2 * d2[1];
      exits.push({ l, d1, hit2, d2, y2 });
      const [r, g, b] = wavelengthToRGB(l);
      ctx.strokeStyle = `rgba(${r},${g},${b},.9)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(hitP[0], hitP[1]); ctx.lineTo(hit2[0], hit2[1]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(hit2[0], hit2[1]); ctx.lineTo(screenX, y2); ctx.stroke();
    }
    // 屏与光谱带（连续渐变光谱）
    ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fillRect(screenX, yA - 34, 8, Hp + 68);
    // 只保留数值有效的出射光线（极端参数下可能出现 NaN / Infinity）
    const good = exits.filter((e) => Number.isFinite(e.y2));
    if (good.length) {
      const ysAll = good.map((e) => e.y2);
      const rTop = Math.min(...ysAll), vBot = Math.max(...ysAll);
      const dh = Math.max(vBot - rTop, 10); // 极窄谱带也要有可见高度
      const g3 = ctx.createLinearGradient(0, rTop - 4, 0, rTop - 4 + dh + 8);
      for (const e of good) {
        const [r, g, b] = wavelengthToRGB(e.l);
        const pos = clamp((e.y2 - rTop + 4) / (dh + 8), 0, 1);
        if (Number.isFinite(pos)) g3.addColorStop(pos, `rgb(${r},${g},${b})`);
      }
      ctx.fillStyle = g3;
      ctx.fillRect(screenX + 1, rTop - 4, 7, dh + 8);
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText("屏", screenX + 4, yA + Hp + 62);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(255,120,90,.95)";
      ctx.fillText("红", screenX + 16, rTop + 3);
      ctx.fillStyle = "rgba(160,140,255,.95)";
      ctx.fillText("紫", screenX + 16, vBot + 3);
    } else {
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText("全反射：无出射光", screenX + 4, yA + Hp + 62);
      ctx.textAlign = "left";
    }
    // —— 右侧：光谱放大镜 ——
    const mx = Math.min(w - 96, cx + hb + 200), my = h * 0.42, mr = Math.min(96, h * 0.17);
    ctx.fillStyle = "#10141f";
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.4;
    ctx.stroke();
    if (good.length) {
      const ysAll = good.map((e) => e.y2);
      const rTop = Math.min(...ysAll), vBot = Math.max(...ysAll);
      const spread = Math.max(vBot - rTop, 1e-3);   // 防止除零
      const kZoom = clamp(64 / spread, 1, 9);
      const mid = (rTop + vBot) / 2;
      const top2 = (rTop - mid) * kZoom, bot2 = (vBot - mid) * kZoom;
      const hh = Math.max(bot2 - top2, 8);          // 单波长时也有最小高度
      const gz = ctx.createLinearGradient(0, my + top2, 0, my + top2 + hh);
      for (const e of good) {
        const [r, g, b] = wavelengthToRGB(e.l);
        const pos = clamp(((e.y2 - mid) * kZoom - top2) / hh, 0, 1);
        if (Number.isFinite(pos)) gz.addColorStop(pos, `rgb(${r},${g},${b})`);
      }
      ctx.fillStyle = gz;
      ctx.fillRect(mx - 40, my + top2, 80, hh);
      setFont(ctx, 12, 500); ctx.fillStyle = white(.75); ctx.textAlign = "center";
      ctx.fillText("光谱放大", mx, my + mr - 8);
      // 红/紫标注对齐谱带端点
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,120,90,.95)";
      ctx.fillText("红", mx - 48, my + top2 + 4);
      ctx.fillStyle = "rgba(160,140,255,.95)";
      ctx.fillText("紫", mx - 48, my + top2 + hh + 4);
    } else {
      setFont(ctx, 12, 500); ctx.fillStyle = faint; ctx.textAlign = "center";
      ctx.fillText("光谱放大", mx, my + mr - 8);
    }
  },
});

/* ---------- 棱镜/模块辅助 ---------- */
function nOf(st, l) { return 1.5 + st.B / Math.pow(l / 1000, 2); }
function refract(d, N, eta) {
  // d: 入射方向单位向量；N: 指向「折射后介质」一侧的单位法线；eta = n入/n出
  const c = d[0] * N[0] + d[1] * N[1]; // 入射时 c > 0
  const disc = 1 - eta * eta * (1 - c * c);
  if (disc < 0) return null; // 全反射
  const k = Math.sqrt(disc) - eta * c;
  return [eta * d[0] + k * N[0], eta * d[1] + k * N[1]];
}
function lineSeg(p, d, a, b) {
  // 从 p 沿 d 出发，与线段 a-b 的交点（t 可正可负：交点只需在射线上）
  const ax = a[0], ay = a[1], bx = b[0], by = b[1];
  const ex = bx - ax, ey = by - ay;
  const den = d[0] * ey - d[1] * ex;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((ax - p[0]) * ey - (ay - p[1]) * ex) / den;
  const s = ((ax - p[0]) * d[1] - (ay - p[1]) * d[0]) / den;
  if (s < -1e-6 || s > 1 + 1e-6) return null;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}
function syncControl(m, key) {
  const inputs = m.panel.querySelectorAll(".ctrl input");
  const labels = m.panel.querySelectorAll(".ctrl label b");
  m.controls.forEach((c, i) => {
    if (c.key === key && inputs[i]) {
      inputs[i].value = m.state[key];
      if (labels[i]) labels[i].textContent = fmtVal(c, m.state) + (c.unit || "");
    }
  });
}
