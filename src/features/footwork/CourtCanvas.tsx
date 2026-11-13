import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Viewport } from '@/engine/render';
import styles from './CourtCanvas.module.css';

interface CourtCanvasProps {
  /** Draws one frame. Called on resize and whenever `frameKey` changes, and every frame while `animate`. */
  draw: (ctx: CanvasRenderingContext2D, v: Viewport, t: number) => void;
  animate: boolean;
  frameKey: unknown;
  label: string;
  /** Logical height; width follows the element's aspect ratio. */
  logicalHeight?: number;
  style?: CSSProperties;
}

/** A crisp, resizable canvas with an optional animation loop. */
export function CourtCanvas({
  draw,
  animate,
  frameKey,
  label,
  logicalHeight = 720,
  style,
}: CourtCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(canvas);
    return () => {
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const w = size?.w ?? 400;
    const h = size?.h ?? 400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const v: Viewport = { width: Math.round(logicalHeight * (w / h)), height: logicalHeight };
    const paint = (t: number) => {
      const pw = Math.round(w * dpr);
      const ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      ctx.setTransform(pw / v.width, 0, 0, ph / v.height, 0, 0);
      drawRef.current(ctx, v, t);
    };
    paint(performance.now());
    if (!animate) return;
    let raf = requestAnimationFrame(function loop(now) {
      paint(now);
      raf = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [size, animate, frameKey, logicalHeight]);

  return <canvas ref={ref} className={styles.canvas} role="img" aria-label={label} style={style} />;
}
