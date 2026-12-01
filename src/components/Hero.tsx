import BlueprintPortrait from "./BlueprintPortrait";

// Wiring: change these two if your section ids / scroll handling differ.
const WORK_HREF = "#work";
const NEXT_HREF = "#about";

// [left %, top %, size px, delay s, duration s]
const DOTS: [number, number, number, number, number][] = [
  [12, 22, 2, 0, 5],
  [31, 12, 3, 1.2, 7],
  [46, 62, 2, 0.6, 6],
  [58, 18, 2.5, 2, 8],
  [22, 70, 2, 1.8, 9],
  [40, 44, 1.5, 2.4, 7],
  [8, 88, 2.5, 0.4, 7],
  [52, 84, 2, 1.1, 8],
];

function Star({
  className = "",
  size = 14,
  delay = 0,
}: {
  className?: string;
  size?: number;
  delay?: number;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={`hero-twinkle hero-glow absolute ${className}`}
      style={{ animationDelay: `${delay}s` }}
    >
      <path
        d="M12 0 14.2 9.8 24 12 14.2 14.2 12 24 9.8 14.2 0 12 9.8 9.8Z"
        fill="#f7efe3"
      />
    </svg>
  );
}

export default function Hero() {
  return (
    <section
      data-hero
      className="invisible fixed inset-0 z-30 overflow-hidden bg-[radial-gradient(ellipse_at_70%_65%,#7a1a32_0%,#5c1124_45%,#3a0a16_100%)] text-sand-50"
    >
      {/* faint vertical grid lines */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg,#ebdddd 0 1.5px,transparent 1px 8.333%)",
        }}
      />

      {/* ================= DECORATIVE LAYER (behind everything) ================= */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Orbit */}
        <svg
          viewBox="0 0 600 380"
          fill="none"
          className="absolute left-1/2 top-[9dvh] w-[min(120vw,560px)] -translate-x-1/2 opacity-60 wide:left-[24vw] wide:w-[min(34vw,540px)] wide:translate-x-0 wide:opacity-100"
        >
          <defs>
            <radialGradient id="hero-glow">
              <stop offset="0%" stopColor="#f7efe3" stopOpacity="0.95" />
              <stop offset="40%" stopColor="#e3a7a2" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#e3a7a2" stopOpacity="0" />
            </radialGradient>
          </defs>

          
        </svg>

       

        {/* Particles */}
        {DOTS.map(([x, y, s, d, t], i) => (
          <span
            key={i}
            className={`hero-float absolute rounded-full ${
              i % 2 ? "bg-blush" : "bg-sand-50"
            }`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: s,
              height: s,
              animationDelay: `${d}s`,
              animationDuration: `${t}s, ${t * 2.2}s`,
              boxShadow: "0 0 8px 1px rgba(247,239,227,0.5)",
            }}
          />
        ))}

        {/* Stars */}
        <Star className="left-[6%] top-[34%]" size={10} delay={0.5} />
        <Star
          className="left-[47%] top-[27%] hidden wide:block"
          size={12}
          delay={1.6}
        />
        <Star className="bottom-[22%] left-[36%]" size={9} delay={2.4} />
        <Star
          className="right-[14%] top-[40%] hidden wide:block"
          size={10}
          delay={1}
        />

        {/* Squares, top right */}
        <span
          className="hero-float absolute right-[5%] top-[11%] hidden h-3.5 w-3.5 bg-blush/60 sm:block"
          style={{ animationDuration: "7s, 16s" }}
        />
        <span
          className="hero-float absolute right-[6.5%] top-[14%] hidden h-2.5 w-2.5 bg-blush/40 sm:block"
          style={{ animationDuration: "6s, 13s", animationDelay: "1s" }}
        />

        {/* Diagonal technical strokes, top right edge */}
        <svg
          viewBox="0 0 64 90"
          fill="none"
          className="absolute right-0 top-[8dvh] hidden h-24 w-16 sm:block"
          stroke="#e3a7a2"
          strokeOpacity="0.5"
          strokeWidth="1.5"
        >
          <path d="M34 0 0 46M48 0 0 68M62 8 8 82M64 30 28 84" />
        </svg>
      </div>

      {/* Name (top-left) */}
      <div
        data-hero-fade
        className="absolute left-4 top-4 z-20 md:left-5 md:top-5"
      >
        <p className="font-sans text-[clamp(16px,2.2vw,34px)] leading-tight">
          Namrata Jaiswal
        </p>
        <p className="text-[10px] opacity-70 md:text-xs">Developer</p>
      </div>

      {/*
        Default (phones, tablets, narrow windows): centred column, headline on top, art below.
        `wide` (screen at least 4:3 landscape): headline left, art right.
      */}
      <div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-[max(2rem,4dvh)] px-4 pb-[max(4.5rem,9dvh)] pt-[max(5.5rem,13dvh)] text-center
                   wide:flex-row wide:items-end wide:justify-between wide:gap-6 wide:px-5 wide:pb-[6dvh] wide:pt-[12dvh] wide:text-left"
      >
        {/* Headline + intro + CTA grouped */}
        <div className="flex min-w-0 flex-col items-center wide:items-start">
          <h1
            className="min-w-0 font-[family-name:var(--font-display)] text-[clamp(34px,min(13.5vw,10dvh),130px)] uppercase leading-[0.92]
                       wide:text-[clamp(40px,min(9.5vw,15dvh),190px)]"
          >
            <span className="block overflow-hidden">
              <span data-hero-line className="block">
                I make ideas
              </span>
            </span>
            <span className="block overflow-hidden">
              <span data-hero-line className="block text-blush">
                move.
              </span>
            </span>
          </h1>

          {/* Typewriter intro: width is reserved up-front, so no layout shift */}
          <p
            data-hero-fade
            className="hero-intro mt-[2.4dvh] font-mono text-[clamp(10px,3.1vw,16px)] text-blush wide:text-[clamp(13px,1.15vw,18px)]"
          >
            Turning thoughts into interactive experiences.
          </p>

          {/* CTA */}
          <a
            data-hero-fade
            href={WORK_HREF}
            className="group mt-[3dvh] inline-flex items-center gap-3 rounded-full border border-sand-50/70 px-7 py-3 font-mono text-sm text-sand-50
                       transition-[background-color,color,border-color] duration-300 hover:border-sand-50 hover:bg-sand-50 hover:text-wine-900
                       focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blush"
          >
            Explore My Work
            <span
              aria-hidden
              className="inline-block transition-transform duration-300 group-hover:translate-x-1.5"
            >
              →
            </span>
          </a>
        </div>

        {/* Portrait block (unchanged) */}
        <div
          data-hero-fade
          className="relative w-[min(78vw,44dvh)] shrink-0 wide:mb-[2dvh] wide:mr-[4vw] wide:w-[min(42vw,72dvh)]"
        >
          <BlueprintPortrait src="/portrait.jpg" className="w-full" />
          <div className="absolute -top-4 left-2 rounded-xl rounded-bl-none bg-sand-50 px-3 py-1.5 font-[family-name:var(--font-pixel)] text-[clamp(16px,2vw,24px)] leading-none text-wine-900 wide:-left-6 wide:-top-5">
            Hi, I&apos;m Namrata!
          </div>
        </div>
      </div>

      {/* ================= SCROLL INDICATOR ================= */}
      <a
        data-hero-fade
        href={NEXT_HREF}
        aria-label="Scroll down"
        className="group absolute bottom-[2.5dvh] left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-2 text-sand-50/80 transition-colors hover:text-sand-50"
      >
        <span className="flex h-9 w-[22px] items-center justify-center rounded-full border border-current">
          <svg
            className="hero-arrow"
            width="10"
            height="12"
            viewBox="0 0 10 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 1v9M1.5 7 5 10.5 8.5 7" />
          </svg>
        </span>
        <span className="flex items-center gap-4">
          <span className="h-px w-[min(10vw,130px)] bg-gradient-to-r from-transparent to-sand-50/60" />
          <span className="font-mono text-[10px] uppercase tracking-[0.25em]">
            Scroll down
          </span>
          <span className="h-px w-[min(10vw,130px)] bg-gradient-to-l from-transparent to-sand-50/60" />
        </span>
      </a>
    </section>
  );
}
