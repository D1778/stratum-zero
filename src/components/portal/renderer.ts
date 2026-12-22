import { budgets, clamp, edge, geometry, sparkColor, type Tier } from "./physics";

type Spark = {
  angle: number;
  drift: number;
  speed: number;
  life: number;
  age: number;
  size: number;
  color: string;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
};
const tau = 2 * Math.PI;
export function createRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return null;
  const sparks: Spark[] = [];
  let width = 0,
    height = 0,
    density = 0;
  function measure(tier: Tier) {
    // Keep a low-core laptop's canvas buffer bounded even on a large screen.
    const areaLimit =
      tier === "low" ? Math.sqrt(720000 / (innerWidth * innerHeight)) : Infinity;
    const ratio = Math.min(window.devicePixelRatio || 1, budgets[tier].dpr, areaLimit);
    if (width === innerWidth && height === innerHeight && ratio === density) return;
    width = innerWidth;
    height = innerHeight;
    density = ratio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx!.setTransform(
      canvas.width / width,
      0,
      0,
      canvas.height / height,
      canvas.width / 2,
      canvas.height / 2,
    );
    ctx!.globalCompositeOperation = "lighter";
    ctx!.lineCap = "round";
  }
  function frame(ms: number, dt: number, tier: Tier) {
    if (!ctx) return;
    measure(tier);
    const { radius: r, clip, progress, fade } = geometry(ms, width, height);
    ctx.clearRect(-width / 2, -height / 2, width, height);
    ctx.globalAlpha = 1;
    if (ms < 420) {
      const size = 8 + 64 * Math.sin(Math.PI * clamp(ms / 420));
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
      glow.addColorStop(0, "#ecffff");
      glow.addColorStop(0.13, "#64ffe8");
      glow.addColorStop(1, "#00e0b800");
      ctx.globalAlpha = clamp((ms - 70) / 155) * clamp((420 - ms) / 170);
      ctx.fillStyle = glow;
      ctx.fillRect(-size, -size, 2 * size, 2 * size);
    }
    if (ms < 250) return { clip, progress };
    if (ms < 1350) {
      const halo = ctx.createRadialGradient(0, 0, Math.max(0, r - 24), 0, 0, r + 10);
      halo.addColorStop(0, "#00e0b800");
      halo.addColorStop(0.6, "#00e0b855");
      halo.addColorStop(0.72, "#41ddff66");
      halo.addColorStop(1, "#0096ff00");
      // Shade only the luminous edge.
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(0, 0, r + 10, 0, tau);
      if (r > 24) {
        ctx.moveTo(r - 24, 0);
        ctx.arc(0, 0, r - 24, 0, tau, true);
      }
      ctx.fillStyle = halo;
      ctx.fill();
      ctx.beginPath();
      for (let j = 0; j <= 160; j++) {
        const a = (tau * j) / 160,
          rr = edge(r, a, ms);
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.strokeStyle = "#8bfcea";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      const count = Math.min(budgets[tier].cap - sparks.length, Math.ceil(tau * r * 0.045));
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * tau;
        const rr = edge(r, angle, ms),
          x = Math.cos(angle) * rr,
          y = Math.sin(angle) * rr;
        sparks.push({
          angle,
          x,
          y,
          prevX: x,
          prevY: y,
          life: 250 + Math.random() * 450,
          age: 0,
          speed: 2 + Math.random() * 4,
          drift: Math.random() * 1.5,
          size: 1 + Math.random() * 1.5,
          color: sparkColor(Math.random()),
        });
      }
    }
    const step = Math.min(3, dt / (1000 / 60));
    let live = 0;
    for (const s of sparks) {
      s.age += dt;
      if (s.age > s.life || live >= budgets[tier].cap) continue;
      // Positive angles go clockwise on a canvas. Track the expanding edge in polar coordinates.
      s.angle += (s.speed * step) / Math.max(8, r);
      const rr = edge(r, s.angle, ms) + s.age * 0.06 * s.drift + Math.max(0, ms - 1350) * 0.24;
      const x = Math.cos(s.angle) * rr,
        y = Math.sin(s.angle) * rr;
      // Skip strokes completely outside the viewport but retain their history for resizing.
      const w = width / 2 + 3,
        h = height / 2 + 3;
      if (
        Math.min(x, s.x, s.prevX) < w &&
        Math.max(x, s.x, s.prevX) > -w &&
        Math.min(y, s.y, s.prevY) < h &&
        Math.max(y, s.y, s.prevY) > -h
      ) {
        ctx.globalAlpha = fade * Math.pow(1 - s.age / s.life, 0.7);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      s.prevX = s.x;
      s.prevY = s.y;
      s.x = x;
      s.y = y;
      sparks[live++] = s;
    }
    sparks.length = live;
    return { clip, progress };
  }
  return frame;
}
