import React, { useEffect, useRef } from 'react';

interface AnimatedEcgStripProps {
  className?: string;
}

/**
 * Generates a realistic Lead II Normal Sinus Rhythm (P-QRS-T) sample
 * for a normalized phase t in [0, 1).
 */
function sampleEcgWave(t: number): number {
  const gaussian = (x: number, mu: number, sigma: number, amp: number) =>
    amp * Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));

  // P wave
  let y = gaussian(t, 0.16, 0.028, 0.14);
  // Q dip
  y += gaussian(t, 0.285, 0.009, -0.14);
  // Tall sharp R spike
  y += gaussian(t, 0.31, 0.011, 1.0);
  // S dip
  y += gaussian(t, 0.338, 0.012, -0.26);
  // Subtle ST elevation baseline return + asymmetric T wave
  y += gaussian(t, 0.52, 0.048, 0.28);
  // Tiny U wave nuance
  y += gaussian(t, 0.65, 0.03, 0.04);

  return y;
}

export const AnimatedEcgStrip: React.FC<AnimatedEcgStripProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let isVisible = false;
    let dpr = Math.min(window.devicePixelRatio || 1, 3);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      isVisible = rect.width > 0 && rect.height > 0;
      if (!isVisible) return;
      width = Math.max(200, Math.floor(rect.width));
      height = Math.max(30, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const cyclePx = 210; // Distance in px per heartbeat (~72 BPM feel)
    const speedPxPerSec = 145;
    const gapPx = 26; // Classic bedside monitor erase-bar gap ahead of sweep head

    const drawGrid = () => {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
      ctx.lineWidth = 1;
      const step = 12;
      ctx.beginPath();
      for (let x = 0; x <= width; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
      }
      for (let y = 0; y <= height; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
      }
      ctx.stroke();

      // Subtle center isoelectric reference line
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
      ctx.beginPath();
      const baseline = Math.round(height * 0.64) + 0.5;
      ctx.moveTo(0, baseline);
      ctx.lineTo(width, baseline);
      ctx.stroke();
      ctx.restore();
    };

    const yForX = (x: number) => {
      const baseline = height * 0.64;
      const amplitude = height * 0.46;
      const phase = ((x % cyclePx) + cyclePx) % cyclePx / cyclePx;
      return baseline - sampleEcgWave(phase) * amplitude;
    };

    const renderStatic = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawGrid();

      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(0.5, '#2DD4BF');
      grad.addColorStop(1, '#34D399');

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const y = yForX(x);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    if (reducedMotion) {
      renderStatic();
      return () => ro.disconnect();
    }

    let animationId = 0;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      if (!isVisible) {
        animationId = window.requestAnimationFrame(drawFrame);
        return;
      }
      const elapsedSec = (now - startTime) / 1000;
      const headX = (elapsedSec * speedPxPerSec) % width;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawGrid();

      // Draw ECG trace in small segments so opacity smoothly decays behind the sweep head
      const stepX = 2;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      let prevX: number | null = null;
      let prevY = 0;

      for (let x = 0; x <= width; x += stepX) {
        // Distance behind sweep head along circular buffer [0, width)
        const distBehind = (headX - x + width) % width;

        // Leave a clean monitor sweep erase gap immediately ahead of the leading dot
        if (distBehind > width - gapPx) {
          prevX = null;
          continue;
        }

        const y = yForX(x);

        if (prevX !== null) {
          // Fresh trace near head is bright emerald-cyan, older trace gently fades
          const freshness = Math.max(0.18, 1 - distBehind / (width - gapPx));
          const r = Math.round(52 - freshness * 16);
          const g = Math.round(211 + freshness * 36);
          const b = Math.round(153 + freshness * 78);

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${freshness.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(x, y);
          ctx.stroke();
        }

        prevX = x;
        prevY = y;
      }

      // Glowing phosphor sweep tip
      const headY = yForX(headX);
      const glow = ctx.createRadialGradient(headX, headY, 0.5, headX, headY, 9);
      glow.addColorStop(0, 'rgba(236, 254, 255, 0.98)');
      glow.addColorStop(0.35, 'rgba(52, 211, 153, 0.72)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(headX, headY, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(headX, headY, 2.2, 0, Math.PI * 2);
      ctx.fill();

      animationId = window.requestAnimationFrame(drawFrame);
    };

    animationId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(animationId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`relative w-full h-8 sm:h-9 overflow-hidden bg-slate-950/60 backdrop-blur-xs border-b border-sky-400/25 select-none ${className}`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
};
