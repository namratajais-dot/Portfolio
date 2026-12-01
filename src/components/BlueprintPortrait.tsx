"use client";

import { useEffect, useRef } from "react";

type RGB = [number, number, number];
type Mark = [label: string, x: number, y: number, dx: number, dy: number];

const INK: RGB = [247, 239, 227];
const ROSE: RGB = [227, 167, 162];
const WINE_DARK = "#3f0b18";
const WINE_LIGHT = "#7a1830";

// landmarks as fractions of the photo: [label, x, y, labelDx, labelDy]
const DEFAULT_MARKS: Mark[] = [
  ["EYE L", 0.29, 0.33, -0.2, -0.07],
  ["EYE R", 0.44, 0.355, 0.12, -0.1],
  ["NOSE", 0.34, 0.43, -0.22, 0.02],
  ["LIPS", 0.32, 0.51, -0.22, 0.09],
];

type Props = {
  src: string;                 // e.g. "/portrait.jpg" (file inside /public)
  className?: string;          // size/position it from Hero (e.g. "w-[min(80vw,420px)]")
  reveal?: number;             // lens radius as fraction of width
  soft?: number;               // lens edge feather 0..1
  edge?: number;               // line sensitivity
  background?: boolean;        // true = draw wine background, false = transparent (use Hero's bg)
  marks?: Mark[];
  title?: string;
};

export default function BlueprintPortrait({
  src,
  className = "",
  reveal = 0.3,
  soft = 0.4,
  edge = 1.0,
  background = false,
  marks = DEFAULT_MARKS,
  title = "FIG. 01  PORTRAIT",
}: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rgba = (c: RGB, a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    const FONT = "ui-monospace, Menlo, Consolas, monospace";

    let img: HTMLImageElement | null = null;
    let W = 0, H = 0, dpr = 1, ready = false, wasShowing = false;
    let baseC: HTMLCanvasElement, photoC: HTMLCanvasElement, tmpC: HTMLCanvasElement;
    let tctx: CanvasRenderingContext2D;
    let raf = 0, target = 0, lastW = 0, rt: ReturnType<typeof setTimeout>;
    const mouse = { x: 0, y: 0 };
    const lens = { x: 0, y: 0, r: 0 };

    /* ---------- blur helpers ---------- */
    function box(src: Float32Array, dst: Float32Array, w: number, h: number, r: number, horiz: boolean) {
      const n = horiz ? h : w, len = horiz ? w : h;
      const s1 = horiz ? 1 : w, s0 = horiz ? w : 1, k = 1 / (2 * r + 1);
      for (let l = 0; l < n; l++) {
        const o = l * s0;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += src[o + Math.min(len - 1, Math.max(0, i)) * s1];
        for (let i = 0; i < len; i++) {
          dst[o + i * s1] = sum * k;
          sum += src[o + Math.min(len - 1, i + r + 1) * s1] - src[o + Math.max(0, i - r) * s1];
        }
      }
    }
    function blur(g: Float32Array, w: number, h: number, r: number) {
      const t = new Float32Array(g.length), o = new Float32Array(g.length);
      box(g, t, w, h, r, true); box(t, o, w, h, r, false);
      box(o, t, w, h, r, true); box(t, o, w, h, r, false);
      return o;
    }

    /* ---------- edge + contour lines ---------- */
    function makeLines(data: Uint8ClampedArray) {
      const gray = new Float32Array(W * H);
      for (let i = 0, p = 0; i < gray.length; i++, p += 4)
        gray[i] = data[p] * 0.3 + data[p + 1] * 0.59 + data[p + 2] * 0.11;
      const g1 = blur(gray, W, H, Math.max(1, Math.round(1.6 * dpr)));
      const g2 = blur(gray, W, H, Math.max(2, Math.round(5 * dpr)));

      const GX = new Float32Array(W * H), GY = new Float32Array(W * H), M = new Float32Array(W * H);
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const gx = (g1[i - W + 1] + 2 * g1[i + 1] + g1[i + W + 1]) - (g1[i - W - 1] + 2 * g1[i - 1] + g1[i + W - 1]);
        const gy = (g1[i + W - 1] + 2 * g1[i + W] + g1[i + W + 1]) - (g1[i - W - 1] + 2 * g1[i - W] + g1[i - W + 1]);
        GX[i] = gx; GY[i] = gy; M[i] = Math.hypot(gx, gy) * dpr * 0.5 * edge;
      }
      const out = new ImageData(W, H), L = out.data;
      const T0 = 12, T1 = 60;
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, p = i * 4;
        let a = 0, col = INK;
        const ax = Math.abs(GX[i]), ay = Math.abs(GY[i]), m = M[i];
        if (m > T0) {
          let n1: number, n2: number;
          if (ay <= ax * 0.414) { n1 = M[i - 1]; n2 = M[i + 1]; }
          else if (ax <= ay * 0.414) { n1 = M[i - W]; n2 = M[i + W]; }
          else if (GX[i] * GY[i] > 0) { n1 = M[i - W - 1]; n2 = M[i + W + 1]; }
          else { n1 = M[i - W + 1]; n2 = M[i + W - 1]; }
          if (m >= n1 && m >= n2) a = Math.min(1, (m - T0) / (T1 - T0)) * 0.95;
        }
        if (a === 0) {
          const l = (g2[i] / 26) | 0;
          if (l !== ((g2[i + 1] / 26) | 0) || l !== ((g2[i + W] / 26) | 0)) { a = 0.38; col = ROSE; }
        }
        if (a > 0) { L[p] = col[0]; L[p + 1] = col[1]; L[p + 2] = col[2]; L[p + 3] = a * 255; }
      }
      return out;
    }

    /* ---------- annotations ---------- */
    function annotate(b: CanvasRenderingContext2D) {
      const u = dpr, pad = 16 * u, arm = 24 * u;
      b.lineWidth = u; b.strokeStyle = rgba(INK, 0.85); b.fillStyle = rgba(ROSE, 0.95);
      b.font = `${10 * u}px ${FONT}`;
      ([[pad, pad, 1, 1], [W - pad, pad, -1, 1], [pad, H - pad, 1, -1], [W - pad, H - pad, -1, -1]] as const)
        .forEach(([x, y, sx, sy]) => {
          b.beginPath(); b.moveTo(x + arm * sx, y); b.lineTo(x, y); b.lineTo(x, y + arm * sy); b.stroke();
        });
      b.textBaseline = "top"; b.textAlign = "left"; b.fillText(title, pad + 8 * u, pad + 8 * u);
      b.textAlign = "right"; b.fillText("SCALE 1:1", W - pad - 8 * u, pad + 8 * u);

      b.strokeStyle = rgba(INK, 0.5);
      const dy = H - pad - 14 * u, dx = pad + 14 * u;
      b.beginPath();
      b.moveTo(pad + 30 * u, dy); b.lineTo(W / 2 - 40 * u, dy);
      b.moveTo(W / 2 + 40 * u, dy); b.lineTo(W - pad - 30 * u, dy);
      b.moveTo(pad + 30 * u, dy - 4 * u); b.lineTo(pad + 30 * u, dy + 4 * u);
      b.moveTo(W - pad - 30 * u, dy - 4 * u); b.lineTo(W - pad - 30 * u, dy + 4 * u);
      b.stroke();
      b.textAlign = "center"; b.textBaseline = "middle"; b.fillText(img!.width + " PX", W / 2, dy);
      b.save(); b.translate(dx, H / 2); b.rotate(-Math.PI / 2);
      b.beginPath(); b.moveTo(-H / 2 + 60 * u, 0); b.lineTo(-40 * u, 0); b.moveTo(40 * u, 0); b.lineTo(H / 2 - 60 * u, 0); b.stroke();
      b.fillText(img!.height + " PX", 0, 0); b.restore();

      marks.forEach(([name, fx, fy, lx, ly]) => {
        const x = fx * W, y = fy * H, tx = (fx + lx) * W, ty = (fy + ly) * H;
        b.strokeStyle = rgba(ROSE, 0.9); b.lineWidth = u;
        b.beginPath(); b.arc(x, y, 5 * u, 0, 7);
        b.moveTo(x - 9 * u, y); b.lineTo(x + 9 * u, y); b.moveTo(x, y - 9 * u); b.lineTo(x, y + 9 * u); b.stroke();
        b.beginPath(); b.moveTo(x + (tx < x ? -5 : 5) * u, y); b.lineTo(tx, ty); b.stroke();
        b.textAlign = tx < x ? "right" : "left"; b.textBaseline = "bottom";
        b.fillText(name, tx, ty - 3 * u);
      });
    }

    /* ---------- build static layers ---------- */
    function build() {
      if (!img) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.round(stage.clientWidth * dpr);
      if (!W) return;
      H = Math.round((W * img.height) / img.width);
      stage.style.aspectRatio = `${img.width} / ${img.height}`;
      canvas.width = W; canvas.height = H;

      photoC = document.createElement("canvas"); photoC.width = W; photoC.height = H;
      const p = photoC.getContext("2d", { willReadFrequently: true })!;
      p.imageSmoothingQuality = "high"; p.drawImage(img, 0, 0, W, H);
      const data = p.getImageData(0, 0, W, H).data;

      const linesC = document.createElement("canvas"); linesC.width = W; linesC.height = H;
      linesC.getContext("2d")!.putImageData(makeLines(data), 0, 0);

      baseC = document.createElement("canvas"); baseC.width = W; baseC.height = H;
      const b = baseC.getContext("2d")!;
      if (background) {
        b.fillStyle = WINE_DARK; b.fillRect(0, 0, W, H);
        const rg = b.createRadialGradient(W * 0.9, H * 0.9, 0, W * 0.9, H * 0.9, Math.max(W, H));
        rg.addColorStop(0, WINE_LIGHT); rg.addColorStop(1, "rgba(122,24,48,0)");
        b.fillStyle = rg; b.fillRect(0, 0, W, H);
      }
      // blueprint grid
      const step = W / 8;
      b.lineWidth = dpr;
      for (let i = 0; i <= 32; i++) {
        b.strokeStyle = rgba(INK, i % 4 === 0 ? 0.14 : 0.05);
        const gx = Math.round((i * W) / 32) + 0.5;
        b.beginPath(); b.moveTo(gx, 0); b.lineTo(gx, H); b.stroke();
      }
      for (let y = 0; y <= H; y += step / 4) {
        b.strokeStyle = rgba(INK, Math.round(y / (step / 4)) % 4 === 0 ? 0.14 : 0.05);
        b.beginPath(); b.moveTo(0, Math.round(y) + 0.5); b.lineTo(W, Math.round(y) + 0.5); b.stroke();
      }
      b.drawImage(linesC, 0, 0);
      annotate(b);

      tmpC = document.createElement("canvas"); tmpC.width = W; tmpC.height = H;
      tctx = tmpC.getContext("2d")!;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(baseC, 0, 0);
      ready = true; wasShowing = false; lens.r = 0;
    }

    /* ---------- animation loop ---------- */
    function frame() {
      raf = requestAnimationFrame(frame);
      if (!ready) return;
      const k = reduce ? 1 : 0.16;
      lens.x += (mouse.x - lens.x) * k; lens.y += (mouse.y - lens.y) * k;
      lens.r += (target - lens.r) * (reduce ? 1 : 0.13);
      const showing = lens.r > 0.5;
      if (!showing && !wasShowing) return;
      wasShowing = showing;
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(baseC, 0, 0);
      if (!showing) return;

      const r = lens.r;
      tctx.globalCompositeOperation = "source-over";
      tctx.clearRect(0, 0, W, H);
      tctx.drawImage(photoC, 0, 0);
      tctx.globalCompositeOperation = "destination-in";
      const g = tctx.createRadialGradient(lens.x, lens.y, r * (1 - soft), lens.x, lens.y, r);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
      tctx.fillStyle = g; tctx.fillRect(0, 0, W, H);
      ctx.drawImage(tmpC, 0, 0);

      if (r < Math.max(W, H) * 0.9) {
        const u = dpr, rr = r * (1 - soft * 0.35);
        ctx.strokeStyle = rgba(ROSE, 0.85); ctx.lineWidth = u;
        ctx.setLineDash([4 * u, 6 * u]); ctx.beginPath(); ctx.arc(lens.x, lens.y, rr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath();
        ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).forEach(([dx, dy]) => {
          ctx.moveTo(lens.x + dx * (rr - 6 * u), lens.y + dy * (rr - 6 * u));
          ctx.lineTo(lens.x + dx * (rr + 10 * u), lens.y + dy * (rr + 10 * u));
        });
        ctx.stroke();
        ctx.fillStyle = rgba(INK, 0.95); ctx.font = `${10 * u}px ${FONT}`;
        ctx.textAlign = "left"; ctx.textBaseline = "top";
        const pad4 = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, "0");
        ctx.fillText(
          `X ${pad4((lens.x / W) * img!.width)}  Y ${pad4((lens.y / H) * img!.height)}`,
          lens.x + rr * 0.72 + 6 * u, lens.y + rr * 0.72 + 6 * u
        );
      }
    }

    /* ---------- pointer ---------- */
    const setPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (W / r.width);
      mouse.y = (e.clientY - r.top) * (H / r.height);
    };
    const onEnter = (e: PointerEvent) => { setPointer(e); lens.x = mouse.x; lens.y = mouse.y; target = reveal * W; };
    const onMove = (e: PointerEvent) => { setPointer(e); target = reveal * W; };
    const onLeave = () => { target = 0; };
    canvas.addEventListener("pointerenter", onEnter);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onEnter);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerup", onLeave);

    /* ---------- resize ---------- */
    const ro = new ResizeObserver(() => {
      const w = stage.clientWidth;
      if (w === lastW) return;
      lastW = w;
      clearTimeout(rt);
      rt = setTimeout(build, 150);
    });
    ro.observe(stage);

    /* ---------- load image + start ---------- */
    let cancelled = false;
    const im = new Image();
    im.onload = () => { if (cancelled) return; img = im; lastW = stage.clientWidth; build(); };
    im.src = src;
    raf = requestAnimationFrame(frame);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(rt);
      ro.disconnect();
      canvas.removeEventListener("pointerenter", onEnter);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onEnter);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerup", onLeave);
    };
  }, [src, reveal, soft, edge, background, marks, title]);

  return (
    <div
      ref={stageRef}
      className={`relative w-full border border-[#f7efe3]/20 ${className}`}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-crosshair"
        style={{ touchAction: "pan-y" }}
      />
    </div>
  );
}