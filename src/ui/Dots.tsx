import { useEffect, useRef } from "react";

const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Animated halftone field: dot size follows a drifting price line, plus a soft lift near the pointer. */
export function DotField({ gap = 18, className = "" }: { gap?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!;
    let w = 0, h = 0, raf = 0, t0 = performance.now();
    const mouse = { x: -9999, y: -9999 };
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = () => { const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size();
    const ro = new ResizeObserver(size); ro.observe(cv);
    const onMove = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; };
    window.addEventListener("pointermove", onMove, { passive: true });
    const line = (x: number, t: number) => {
      const u = x / Math.max(1, w);
      // an upward-trending price path with gentle noise
      return h * (0.78 - 0.5 * u) + h * 0.06 * Math.sin(u * 9 + t * 0.5) + h * 0.035 * Math.sin(u * 23 - t * 0.8);
    };
    const draw = (now: number) => {
      const t = reduce() ? 0 : (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      for (let y = gap / 2; y < h; y += gap) {
        const odd = Math.round(y / gap) % 2;
        for (let x = (odd ? gap / 2 : 0) + gap / 2; x < w; x += gap) {
          const ly = line(x, t);
          const d = Math.abs(y - ly);
          const band = Math.max(0, 1 - d / (h * 0.16));
          const below = y > ly ? Math.max(0, 1 - (y - ly) / (h * 0.55)) * 0.35 : 0;
          const md = Math.hypot(x - mouse.x, y - mouse.y);
          const lift = Math.max(0, 1 - md / 180) * 0.5;
          const v = Math.min(1, Math.pow(band, 1.6) + below + lift);
          const r = 0.6 + v * gap * 0.36;
          const u = x / w;
          ctx.fillStyle = `rgba(${150 + 60 * u | 0},${120 + 80 * u | 0},255,${0.14 + 0.8 * v})`;
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
        }
      }
      if (!reduce()) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("pointermove", onMove); };
  }, [gap]);
  return <canvas ref={ref} className={`dotfield ${className}`} aria-hidden="true" />;
}

/** Text rendered as graded halftone dots, with a slow shimmer. */
export function DotText({ text, gap = 9, className = "" }: { text: string; gap?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext("2d")!;
    let raf = 0, pts: { x: number; y: number; a: number }[] = [], w = 0, h = 0;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const build = () => {
      const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const o = document.createElement("canvas"); o.width = w; o.height = h; const c = o.getContext("2d")!;
      c.fillStyle = "#000"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = `600 ${h * 0.92}px Newsreader, Georgia, serif`; c.fillText(text, w / 2, h * 0.54);
      const img = c.getImageData(0, 0, w, h).data; pts = [];
      for (let y = 0; y < h; y += gap) for (let x = (Math.round(y / gap) % 2 ? gap / 2 : 0); x < w; x += gap) {
        const a = img[((y | 0) * (w | 0) + (x | 0)) * 4 + 3] / 255; if (a > 0.05) pts.push({ x, y, a });
      }
    };
    const draw = (now: number) => {
      const t = reduce() ? 0 : now / 1000;
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        const s = 0.72 + 0.28 * Math.sin(p.x * 0.02 - p.y * 0.015 + t * 1.2);
        const u = p.y / h;
        ctx.fillStyle = `rgb(${210 - 80 * u | 0},${196 - 100 * u | 0},255)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.a * gap * 0.46 * s, 0, 6.2832); ctx.fill();
      }
      if (!reduce()) raf = requestAnimationFrame(draw);
    };
    const go = () => { build(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    (document as any).fonts?.ready ? (document as any).fonts.ready.then(go) : go();
    const ro = new ResizeObserver(go); ro.observe(cv);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [text, gap]);
  return <canvas ref={ref} className={`dottext ${className}`} role="img" aria-label={text} />;
}

/** Static mini dot glyph for feature rows: a small grid with a graded pattern. */
export function DotGlyph({ kind }: { kind: 0 | 1 | 2 }) {
  const cells = [];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    let v = 0;
    if (kind === 0) v = Math.max(0, 1 - Math.abs(y - (6 - x)) / 1.6);           // rising diagonal: go long
    if (kind === 1) v = y === 5 ? 1 : Math.max(0, 1 - Math.abs(y - 5) / 3) * 0.35; // a line you can see: liq price
    if (kind === 2) v = Math.max(0, 1 - Math.hypot(x - 3, y - 3) / 3.2);        // one point: close
    cells.push(<circle key={`${x}-${y}`} cx={x * 8 + 4} cy={y * 8 + 4} r={0.6 + v * 3.2} opacity={0.25 + 0.75 * v} />);
  }
  return <svg className="dotglyph" viewBox="0 0 56 56" aria-hidden="true">{cells}</svg>;
}
