import { useEffect, useRef } from "react";
export function Orbit() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      last = -100;
    function draw(t: number) {
      if (!media.matches) frame = requestAnimationFrame(draw);
      if (t - last < 40) return;
      last = t;
      ctx.clearRect(0, 0, 1100, 1100);
      ctx.fillStyle = getComputedStyle(canvas).color;
      const { cos: c, sin: s } = Math;
      const a = t * 0.00012 + 0.45;
      for (let i = 0; i < 240; i++) {
        const u = (i * Math.PI) / 120;
        for (let j = 0; j < 40; j++) {
          const v = (j * Math.PI) / 20 + u * 3;
          const r = 270 + 113 * c(3 * u) + 68 * c(v);
          const x = r * c(2 * u),
            y = r * s(2 * u),
            z = 160 * s(3 * u) + 68 * s(v);
          const h = y * c(0.88) - z * s(0.88),
            d = y * s(0.88) + z * c(0.88);
          const size = 2.5 + d / 200;
          ctx.globalAlpha = 0.53 + d / 920;
          ctx.fillRect(
            550 + 1.1 * (x * c(a) - h * s(a)),
            550 + 1.1 * (x * s(a) + h * c(a)),
            size * 1.45,
            size * 1.45,
          );
        }
      }
    }
    draw(0);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas aria-hidden ref={ref} width="1100" height="1100" />;
}
