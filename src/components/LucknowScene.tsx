"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ✏️ Your paragraph. Put {curly braces} around words you want highlighted in pink. */
const COPY =
  "I'm a developer whose career began in Lucknow. I turn thoughts into interactive experiences, building fast, accessible websites with a focus on {thoughtful motion} and clean interaction design. I care most about one thing: making ideas move.";
const WORDS = COPY.split(/(\{[^}]+\})/).flatMap((part) =>
  part.startsWith("{")
    ? part.slice(1, -1).split(" ").map((t) => ({ t, hl: true }))
    : part.split(" ").filter(Boolean).map((t) => ({ t, hl: false })),
);
// [left %, top %, size px, twinkle delay s]
const STARS = [[7, 30, 14, 0], [14, 9, 5, 0.6], [88, 20, 16, 1.2], [72, 82, 4, 0.3], [40, 62, 6, 1.8], [55, 14, 10, 0.9], [93, 70, 12, 2.1], [24, 78, 4, 1.4]];

/* ====== SETTINGS ====== */
const IMAGE_SRC = "/rumi-gate.jpg"; // file in /public
const RADIUS = 90;   // cursor influence radius (CSS px)
const FORCE = 5;     // scatter strength
const EASE = 0.06;   // how fast particles assemble / return
const FRICTION = 0.87;
const FOCUS_Y = 0.65; // which part of the photo stays visible when cropped (0 top, 1 bottom)
/* ====================== */

export default function LucknowScene() {
  const rideRef = useRef<HTMLElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t1Ref = useRef<HTMLSpanElement>(null);
  const t2Ref = useRef<HTMLSpanElement>(null);
  const autoRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);
  const paraRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ride = rideRef.current!, stick = stickRef.current!, canvas = canvasRef.current!;
    const t1 = t1Ref.current!, t2 = t2Ref.current!, auto = autoRef.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wheels = auto.querySelectorAll<SVGGElement>(".ls-wh");
    const layer = layerRef.current!, road = roadRef.current!, cap = capRef.current!, para = paraRef.current!;
    const words = para.querySelectorAll<HTMLElement>(".ls-w");

    let img: HTMLImageElement | null = null;
    let W = 0, H = 0, dpr = 1, N = 0, GAP = 3, started = false, lastW = 0, lastH = 0, activeCount = 0;
    let base32!: Uint32Array, out!: ImageData, out32!: Uint32Array, list!: Int32Array, active!: Uint8Array;
    let ox!: Float32Array, oy!: Float32Array, x!: Float32Array, y!: Float32Array, vx!: Float32Array, vy!: Float32Array, ease!: Float32Array;
    const mouse = { x: -1e5, y: -1e5 };

    // keep the scene fixed on screen while you scroll through this section (GSAP pin, same as your story)
    const pin = ScrollTrigger.create({
      trigger: ride,
      start: "top top",
      end: "bottom bottom",
      pin: stick,
      pinSpacing: false,
    });
    requestAnimationFrame(() => ScrollTrigger.refresh());
    let raf1 = 0, rt: ReturnType<typeof setTimeout>, sp = 0;

    function build() {
      if (!img) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.round(stick.clientWidth * dpr); H = Math.round(stick.clientHeight * dpr);
      lastW = innerWidth; lastH = innerHeight;
      canvas.width = W; canvas.height = H;
      GAP = Math.max(2, Math.round(W / 420));

      const off = document.createElement("canvas"); off.width = W; off.height = H;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      o.imageSmoothingQuality = "high";
      const s = Math.max(W / img.width, H / img.height); // "cover" fit
      o.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) * FOCUS_Y, img.width * s, img.height * s);
      const src = o.getImageData(0, 0, W, H);
      base32 = new Uint32Array(src.data.buffer.slice(0) as ArrayBuffer);
      out = new ImageData(new Uint8ClampedArray(src.data.length), W, H);
      out32 = new Uint32Array(out.data.buffer as ArrayBuffer);

      const cols = Math.floor(W / GAP), rows = Math.floor(H / GAP);
      N = cols * rows;
      ox = new Float32Array(N); oy = new Float32Array(N); x = new Float32Array(N); y = new Float32Array(N);
      vx = new Float32Array(N); vy = new Float32Array(N); ease = new Float32Array(N);
      active = new Uint8Array(N).fill(1); list = new Int32Array(N); activeCount = N;
      let k = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++, k++) {
        ox[k] = c * GAP; oy[k] = r * GAP;
        x[k] = ox[k] + (Math.random() - 0.5) * W * 0.9; // start scattered, fly in when visible
        y[k] = oy[k] + (Math.random() - 0.2) * H * 0.9;
        ease[k] = EASE * (0.45 + Math.random() * 0.9);
      }
      ctx.clearRect(0, 0, W, H);
      if (reduce) { started = true; ctx.putImageData(new ImageData(new Uint8ClampedArray(src.data), W, H), 0, 0); }
    }

    function step() {
      raf1 = requestAnimationFrame(step);
      if (!img || !started || reduce) return;
      if (activeCount === 0 && mouse.x < 0) return;
      const R = RADIUS * dpr, F = FORCE * dpr;
      let n = 0;
      out32.set(base32);
      for (let i = 0; i < N; i++) {
        if (!active[i]) {
          const dx0 = mouse.x - ox[i];
          if (dx0 > R || dx0 < -R) continue;
          const dy0 = mouse.y - oy[i];
          if (dx0 * dx0 + dy0 * dy0 >= R * R) continue;
          active[i] = 1; activeCount++;
        }
        const dx = mouse.x - x[i], dy = mouse.y - y[i], d = Math.sqrt(dx * dx + dy * dy);
        if (d < R && d > 0.001) { const f = (1 - d / R) * F; vx[i] -= (dx / d) * f; vy[i] -= (dy / d) * f; }
        vx[i] += (ox[i] - x[i]) * ease[i]; vy[i] += (oy[i] - y[i]) * ease[i];
        vx[i] *= FRICTION; vy[i] *= FRICTION;
        x[i] += vx[i]; y[i] += vy[i];
        if (Math.abs(vx[i]) + Math.abs(vy[i]) < 0.04 && Math.abs(x[i] - ox[i]) + Math.abs(y[i] - oy[i]) < 0.4 && d >= R) {
          active[i] = 0; activeCount--; x[i] = ox[i]; y[i] = oy[i]; continue;
        }
        const hx = ox[i] | 0, hy = oy[i] | 0;
        for (let j = 0; j < GAP; j++) { const row = (hy + j) * W + hx; for (let t = 0; t < GAP; t++) out32[row + t] = 0; }
        list[n++] = i;
      }
      for (let a = 0; a < n; a++) {
        const i = list[a], px = Math.round(x[i]), py = Math.round(y[i]);
        if (px < 0 || py < 0 || px > W - GAP || py > H - GAP) continue;
        const color = base32[(oy[i] | 0) * W + (ox[i] | 0)];
        for (let j = 0; j < GAP; j++) { const row = (py + j) * W + px; for (let t = 0; t < GAP; t++) out32[row + t] = color; }
      }
      ctx.putImageData(out, 0, 0);
    }

    function rideFrame(_time: number, dtMs: number) {
      const r = ride.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = Math.min(1, Math.max(0, -r.top / (r.height - vh)));
      sp += (p - sp) * (reduce ? 1 : 1 - Math.pow(0.001, Math.min(dtMs, 50) / 1000));

      const c01 = (v: number) => Math.min(1, Math.max(0, v));
      const a = c01(sp / 0.46);               // A: text slides in, auto drives across
      const b = c01((sp - 0.46) / 0.16);      // B: text leaves to the right, background changes
      const c = c01((sp - 0.62) / 0.34);      // C: paragraph words light up

      // A: "Based in Lucknow." comes in from the left. B: it leaves through the right side
      const tt = 1 - Math.pow(1 - Math.min(1, a / 0.75), 3);
      const out = (v: number) => Math.pow(c01(v), 3);
      t1.style.transform = `translate3d(${-0.85 * vw * (1 - tt) + 1.3 * vw * out(b * 1.25)}px,0,0)`;
      t2.style.transform = `translate3d(${-1.15 * vw * (1 - tt) + 1.5 * vw * out(b * 1.25 - 0.25)}px,0,0)`;

      // auto drives from the right edge to the left edge
      const aw = auto.offsetWidth, dist = (vw + aw) * a;
      auto.style.transform = `translate3d(${vw - dist}px,${Math.sin(a * 140) * 2.2}px,0)`;
      const deg = (-dist / ((aw * 22) / 300)) * 57.3;
      wheels.forEach((w) => { w.style.transform = `rotate(${deg}deg)`; });

      // B: Rumi Gate + road fade out, revealing the wine background with grid lines and stars
      layer.style.opacity = String(1 - b);
      layer.style.pointerEvents = b > 0.5 ? "none" : "auto";
      road.style.opacity = cap.style.opacity = String(1 - b);

      // C: paragraph fades in, then each word goes from dim to bright as you scroll
      para.style.opacity = String(c01((sp - 0.5) / 0.1));
      const n = words.length;
      words.forEach((w, i) => { w.style.opacity = String(0.18 + 0.82 * c01(c * (n + 3) - i)); });
    }

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) * (W / r.width); mouse.y = (e.clientY - r.top) * (H / r.height);
    };
    const onLeave = () => { mouse.x = mouse.y = -1e5; };
    const onResize = () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (innerWidth !== lastW || Math.abs(innerHeight - lastH) > 120) build(); }, 150);
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerdown", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);

    // the gate assembles from particles when the scene scrolls into view
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting) { setTimeout(() => { started = true; }, 150); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(ride);

    const im = new Image();
    im.onload = () => { img = im; build(); };
    im.src = IMAGE_SRC;
    raf1 = requestAnimationFrame(step);
    gsap.ticker.add(rideFrame); // same ticker as Lenis, so scroll and animation stay in sync

    return () => {
      pin.kill();
      cancelAnimationFrame(raf1); gsap.ticker.remove(rideFrame); clearTimeout(rt); io.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section ref={rideRef} id="about" className="ls-ride relative z-[90] font-mono" style={{ height: "550vh" }} aria-label="Based in Lucknow">
      <style>{`
        .ls-bg2 { position:absolute; inset:0; pointer-events:none;
          background:
            repeating-linear-gradient(90deg, transparent 0 157px, rgba(247,239,227,.10) 157px 158px),
            radial-gradient(120% 90% at 85% 100%, #7a1830 0%, #4a0d1d 55%, #3f0b18 100%); }
        .ls-star { position:absolute; animation:ls-twinkle 3.2s ease-in-out infinite; filter:drop-shadow(0 0 6px rgba(247,239,227,.6)); }
        @keyframes ls-twinkle { 0%,100% { opacity:.25; transform:scale(.85) } 50% { opacity:1; transform:scale(1) } }
        .ls-para { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; padding:0 clamp(20px,6vw,120px); opacity:0; }
        .ls-para p { margin:0; width:min(1180px,100%); font-weight:600; font-size:clamp(22px,3.3vw,54px); line-height:1.16; letter-spacing:-.01em; }
        .ls-w { color:#f7efe3; opacity:.18; will-change:opacity; }
        .ls-hl { color:#e3a7a2; }
        @media (prefers-reduced-motion: reduce) { .ls-star { animation:none; opacity:.7 } }
      `}</style>
      <div ref={stickRef} className="ls-stick" style={{ position: "relative" }}>
        <div className="ls-bg2" aria-hidden="true">
          {STARS.map(([x, y, sz, d], i) => (
            <svg key={i} className="ls-star" viewBox="0 0 12 12" style={{ left: `${x}%`, top: `${y}%`, width: sz, height: sz, animationDelay: `${d}s` }}>
              <path d="M6 0Q6.6 5.4 12 6Q6.6 6.6 6 12Q5.4 6.6 0 6Q5.4 5.4 6 0Z" fill="#f7efe3" />
            </svg>
          ))}
        </div>

        <div ref={layerRef} style={{ position: "absolute", inset: 0 }}>
          <canvas ref={canvasRef} className="ls-canvas" />
          <div className="ls-veil" />
        </div>

        <div className="ls-ui">
          <h2 className="ls-text" style={{ fontSize: "clamp(72px, 16.5vw, 270px)" }}>
            <span ref={t1Ref}>Based in</span>
            <span ref={t2Ref} className="ls-accent">Lucknow.</span>
          </h2>

          <div ref={roadRef} className="ls-road" />

          <div ref={autoRef} className="ls-auto" aria-hidden="true" style={{ width: "clamp(210px, 27vw, 440px)" }}>
            <svg viewBox="0 0 300 176" style={{ transform: "none" }}>
              <ellipse cx="150" cy="172" rx="128" ry="4" fill="#000" opacity=".3" />
              <g stroke="#1b0309" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
                {/* body */}
                <path d="M70 100H262Q276 100 276 114V146H70Z" fill="#e3a7a2" />
                <path d="M22 140Q20 116 40 108L72 98V146H30Q22 146 22 140Z" fill="#e3a7a2" />
                {/* cabin + people */}
                <rect x="88" y="58" width="184" height="42" rx="3" fill="#4a0d1d" />
                <g strokeWidth="1.5">
                  <path d="M104 100Q104 86 118 86Q132 86 132 100Z" fill="#f7efe3" />
                  <circle cx="118" cy="76" r="9" fill="#f0c9b0" />
                  <path d="M109 75Q118 61 127 75Q118 69 109 75Z" fill="#1b0309" />
                  <path d="M176 100Q176 88 190 88Q204 88 204 100Z" fill="#f2c14e" />
                  <circle cx="190" cy="78" r="9" fill="#f0c9b0" />
                  <path d="M181 76Q190 62 199 76Q190 70 181 76Z" fill="#1b0309" />
                  <path d="M222 100Q222 90 236 90Q250 90 250 100Z" fill="#c85a6a" />
                  <circle cx="236" cy="80" r="9" fill="#f0c9b0" />
                  <path d="M227 78Q236 64 245 78Q236 72 227 78Z" fill="#1b0309" />
                </g>
                <rect x="150" y="58" width="7" height="42" fill="#f7efe3" />
                <rect x="260" y="58" width="14" height="42" fill="#f7efe3" />
                <path d="M94 100Q98 88 108 84" fill="none" />
                {/* windshield */}
                <path d="M50 104L74 38H90V100Z" fill="#f7efe3" fillOpacity=".85" />
                <path d="M60 88L74 52" stroke="#e3a7a2" strokeWidth="3" fill="none" />
                {/* canopy */}
                <path d="M44 46Q48 18 92 18H248Q280 18 280 52V60H44Z" fill="#f7efe3" />
                <path d="M44 56H280" stroke="#7a1830" strokeWidth="3" fill="none" />
                <path d="M100 27H238" stroke="#fff" strokeOpacity=".7" strokeWidth="2.5" fill="none" />
                {/* stripe + dashes */}
                <rect x="70" y="120" width="206" height="9" fill="#7a1830" stroke="none" />
                <path d="M82 124.5H258" stroke="#f2c14e" strokeWidth="2" strokeDasharray="7 6" fill="none" />
                {/* wheels */}
                <g className="ls-wh" style={{ transformOrigin: "62px 148px" }}>
                  <circle cx="62" cy="148" r="22" fill="#1b0309" />
                  <circle cx="62" cy="148" r="14" fill="#f7efe3" stroke="none" />
                  <path d="M62 136V160M51.6 142L72.4 154M51.6 154L72.4 142" stroke="#7a1830" strokeWidth="2" fill="none" />
                  <circle cx="62" cy="148" r="4" fill="#e3a7a2" strokeWidth="1.5" />
                </g>
                <g className="ls-wh" style={{ transformOrigin: "232px 148px" }}>
                  <circle cx="232" cy="148" r="22" fill="#1b0309" />
                  <circle cx="232" cy="148" r="14" fill="#f7efe3" stroke="none" />
                  <path d="M232 136V160M221.6 142L242.4 154M221.6 154L242.4 142" stroke="#7a1830" strokeWidth="2" fill="none" />
                  <circle cx="232" cy="148" r="4" fill="#e3a7a2" strokeWidth="1.5" />
                </g>
                {/* mudguards */}
                <path d="M32 148A30 30 0 0 1 92 148L87 148A25 25 0 0 0 37 148Z" fill="#e3a7a2" />
                <path d="M198 148A34 34 0 0 1 266 148L261 148A29 29 0 0 0 203 148Z" fill="#e3a7a2" />
                {/* lights + plate */}
                <circle cx="27" cy="118" r="11" fill="#f2c14e" opacity=".22" stroke="none" />
                <circle cx="27" cy="118" r="6" fill="#f2c14e" />
                <rect x="272" y="104" width="5" height="9" rx="1.5" fill="#e0555f" strokeWidth="1.5" />
                <rect x="246" y="103" width="24" height="11" rx="2" fill="#f2c14e" strokeWidth="1.5" />
                <text x="258" y="111.4" textAnchor="middle" fontSize="6.5" fontWeight="700" fontFamily="ui-monospace, monospace" fill="#1b0309" stroke="none">UP 32</text>
              </g>
            </svg>
          </div>

          <div ref={hintRef} className="ls-scroll">
            <span className="ls-pill">
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 1.5v9M2.5 7 6 10.5 9.5 7" />
              </svg>
            </span>
            <span className="ls-txt">SCROLL DOWN</span>
          </div>

          <div ref={capRef} className="ls-cap">RUMI DARWAZA, LUCKNOW<br />HOVER TO SCATTER</div>

          <div ref={paraRef} className="ls-para">
            <p className="font-sans">
              {WORDS.map((w, i) => (
                <span key={i} className={w.hl ? "ls-w ls-hl" : "ls-w"}>{w.t}{" "}</span>
              ))}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}