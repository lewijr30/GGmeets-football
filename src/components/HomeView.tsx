import React, { useEffect, useRef, useState } from 'react';
import stadiumBackdropUrl from '../assets/images/addismeetup_stadium_backdrop_1795866255174.jpg';
import { AppView } from '../types';

interface HomeViewProps {
  setCurrentView: (view: AppView) => void;
}

interface PitchNode {
  u: number;
  v: number;
  loft: number;
}

// Choreographed passing sequence locked onto the illuminated pitch perspective
const PASS_NODES: PitchNode[] = [
  { u: 0.315, v: 0.725, loft: 0.014 }, // Left wing build-up
  { u: 0.455, v: 0.648, loft: 0.022 }, // Driven diagonal into center pocket
  { u: 0.625, v: 0.672, loft: 0.018 }, // First-time switch across center circle
  { u: 0.682, v: 0.768, loft: 0.012 }, // Overlap into right half-space
  { u: 0.495, v: 0.775, loft: 0.024 }, // Square cut-back across penalty arc
  { u: 0.365, v: 0.662, loft: 0.016 }, // Lofted reverse pass to left channel
];

interface DustMote {
  u: number;
  v: number;
  speedU: number;
  speedV: number;
  radius: number;
  alpha: number;
  phase: number;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const HomeView: React.FC<HomeViewProps> = ({ setCurrentView }) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = stage.clientWidth;
    let height = stage.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!stage || !canvas) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    // Map normalized 16:9 stadium image coordinates (u, v) into object-cover viewport pixels
    const mapCoverPoint = (u: number, v: number) => {
      const imgAspect = 16 / 9;
      const viewAspect = width / Math.max(1, height);
      let renderW: number;
      let renderH: number;
      let offsetX: number;
      let offsetY: number;

      if (viewAspect > imgAspect) {
        renderW = width;
        renderH = width / imgAspect;
        offsetX = 0;
        offsetY = (height - renderH) * 0.5;
      } else {
        renderH = height;
        renderW = height * imgAspect;
        offsetX = (width - renderW) * 0.5;
        offsetY = 0;
      }

      return {
        x: offsetX + u * renderW,
        y: offsetY + v * renderH,
        scale: renderW / 1440,
      };
    };

    const motes: DustMote[] = Array.from({ length: 34 }, (_, idx) => ({
      u: 0.22 + ((idx * 37) % 56) / 100,
      v: 0.34 + ((idx * 53) % 48) / 100,
      speedU: (idx % 2 === 0 ? 1 : -1) * (0.004 + (idx % 5) * 0.0012),
      speedV: -0.003 - (idx % 4) * 0.001,
      radius: 0.9 + (idx % 3) * 0.65,
      alpha: 0.16 + (idx % 5) * 0.08,
      phase: idx * 0.7,
    }));

    const trailHistory: Array<{ x: number; y: number; lift: number }> = [];
    const SEGMENT_DURATION = 1.65; // seconds per crisp one-touch pass
    const TOTAL_CYCLE = PASS_NODES.length * SEGMENT_DURATION;

    let rafId = 0;
    const startTime = performance.now();

    const drawPlayerNode = (
      x: number,
      y: number,
      scale: number,
      intensity: number,
      isReceiving: boolean,
      kickSwing: number
    ) => {
      const depthScale = Math.max(0.62, Math.min(1.25, scale));
      const ringRx = 16 * depthScale * (1 + intensity * 0.18);
      const ringRy = 6.2 * depthScale * (1 + intensity * 0.18);

      // Pitch spotlight puddle beneath player
      const glowGrad = ctx.createRadialGradient(x, y, 0, x, y, ringRx * 2.1);
      glowGrad.addColorStop(0, `rgba(245, 166, 35, ${0.22 + intensity * 0.32})`);
      glowGrad.addColorStop(0.55, `rgba(255, 184, 48, ${0.08 + intensity * 0.14})`);
      glowGrad.addColorStop(1, 'rgba(5, 5, 7, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.ellipse(x, y, ringRx * 2.1, ringRy * 2.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tactical precision ring
      ctx.save();
      ctx.strokeStyle = `rgba(255, 184, 48, ${0.28 + intensity * 0.62})`;
      ctx.lineWidth = (1.1 + intensity * 0.8) * depthScale;
      ctx.beginPath();
      ctx.ellipse(x, y, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (isReceiving && intensity > 0.15) {
        const pulseScale = 1 + (1 - intensity) * 1.35;
        ctx.strokeStyle = `rgba(245, 166, 35, ${intensity * 0.45})`;
        ctx.lineWidth = 1.2 * depthScale;
        ctx.beginPath();
        ctx.ellipse(x, y, ringRx * pulseScale, ringRy * pulseScale, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stylized backlit athlete silhouette (obsidian core + Addis Gold rim highlight)
      const h = 23 * depthScale;
      const bodyW = 4.6 * depthScale;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + 2 * depthScale, y + 1 * depthScale, 6.5 * depthScale, 2.4 * depthScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#09090d';
      ctx.lineWidth = 2.4 * depthScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 1.5 * depthScale, y - h * 0.42);
      ctx.lineTo(x - 3.2 * depthScale, y - 0.5 * depthScale);
      ctx.moveTo(x + 1.5 * depthScale, y - h * 0.42);
      ctx.lineTo(x + (3.2 + kickSwing * 4.5) * depthScale, y - (0.5 + Math.abs(kickSwing) * 2.2) * depthScale);
      ctx.stroke();

      // Torso
      ctx.fillStyle = '#0c0c12';
      ctx.strokeStyle = `rgba(255, 196, 86, ${0.42 + intensity * 0.5})`;
      ctx.lineWidth = 1.05 * depthScale;
      ctx.beginPath();
      ctx.roundRect(x - bodyW * 0.5, y - h * 0.82, bodyW, h * 0.44, 2 * depthScale);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.arc(x, y - h * 0.94, 2.7 * depthScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    };

    const drawLuxuryFootball = (
      x: number,
      groundY: number,
      ballY: number,
      radius: number,
      spinAngle: number
    ) => {
      const liftRatio = Math.max(0, Math.min(1, (groundY - ballY) / Math.max(1, radius * 6)));

      // Separated turf shadow when ball is lofted in flight
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${0.65 - liftRatio * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(
        x + liftRatio * radius * 0.4,
        groundY,
        radius * (1.15 - liftRatio * 0.25),
        radius * (0.42 - liftRatio * 0.1),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Soft warm gold turf reflection under ball
      const turfGlow = ctx.createRadialGradient(x, groundY, 0, x, groundY, radius * 2.8);
      turfGlow.addColorStop(0, `rgba(245, 166, 35, ${0.34 - liftRatio * 0.15})`);
      turfGlow.addColorStop(1, 'rgba(245, 166, 35, 0)');
      ctx.fillStyle = turfGlow;
      ctx.beginPath();
      ctx.ellipse(x, groundY, radius * 2.8, radius * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ball ambient halo
      const halo = ctx.createRadialGradient(x, ballY, radius * 0.4, x, ballY, radius * 2.8);
      halo.addColorStop(0, 'rgba(255, 200, 92, 0.36)');
      halo.addColorStop(0.6, 'rgba(245, 166, 35, 0.1)');
      halo.addColorStop(1, 'rgba(245, 166, 35, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, ballY, radius * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // 3D sphere shading (pearlescent ivory top-highlight into warm gold & obsidian rim)
      const sphereGrad = ctx.createRadialGradient(
        x - radius * 0.32,
        ballY - radius * 0.35,
        radius * 0.12,
        x,
        ballY,
        radius
      );
      sphereGrad.addColorStop(0, '#FFFDF7');
      sphereGrad.addColorStop(0.55, '#F2E5C8');
      sphereGrad.addColorStop(0.86, '#C98925');
      sphereGrad.addColorStop(1, '#20180D');

      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(x, ballY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Rotating panel seams clipped inside ball
      ctx.beginPath();
      ctx.arc(x, ballY, radius, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = 'rgba(20, 16, 12, 0.72)';
      ctx.lineWidth = Math.max(0.9, radius * 0.13);
      ctx.fillStyle = 'rgba(18, 16, 20, 0.85)';

      const seamX = x + Math.sin(spinAngle) * radius * 0.48;
      const seamY = ballY + Math.cos(spinAngle * 0.7) * radius * 0.25;

      // Central pentagon patch
      ctx.beginPath();
      for (let i = 0; i < 5; i += 1) {
        const a = spinAngle + (i * Math.PI * 2) / 5;
        const px = seamX + Math.cos(a) * radius * 0.33;
        const py = seamY + Math.sin(a) * radius * 0.33;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Radiating seam lines
      for (let i = 0; i < 5; i += 1) {
        const a = spinAngle + (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.moveTo(seamX + Math.cos(a) * radius * 0.33, seamY + Math.sin(a) * radius * 0.33);
        ctx.lineTo(seamX + Math.cos(a) * radius * 1.15, seamY + Math.sin(a) * radius * 1.15);
        ctx.stroke();
      }

      ctx.restore();

      // Specular rim catchlight
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 150, 0.65)';
      ctx.lineWidth = Math.max(0.8, radius * 0.11);
      ctx.beginPath();
      ctx.arc(x, ballY, radius - 0.5, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      ctx.restore();
    };

    const renderFrame = (now: number) => {
      const elapsedSec = prefersReducedMotion ? 0.55 : (now - startTime) / 1000;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cycleSec = elapsedSec % TOTAL_CYCLE;
      const segIdx = Math.floor(cycleSec / SEGMENT_DURATION);
      const nextIdx = (segIdx + 1) % PASS_NODES.length;
      const rawT = (cycleSec % SEGMENT_DURATION) / SEGMENT_DURATION;

      // Crisp athletic pass tempo: swift pass across 0..0.78, brief cushioned touch 0.78..1.0
      const flightT = Math.min(1, rawT / 0.82);
      const easedFlight = easeInOutQuad(flightT);

      const fromNode = PASS_NODES[segIdx];
      const toNode = PASS_NODES[nextIdx];

      const ballU = fromNode.u + (toNode.u - fromNode.u) * easedFlight;
      const ballV = fromNode.v + (toNode.v - fromNode.v) * easedFlight;
      const loftFactor = Math.sin(flightT * Math.PI) * fromNode.loft;

      const groundPt = mapCoverPoint(ballU, ballV);
      const liftPx = loftFactor * (groundPt.scale * 1440);
      const ballY = groundPt.y - liftPx;

      // Keep smooth comet tail while moving
      if (!prefersReducedMotion) {
        trailHistory.push({ x: groundPt.x, y: ballY, lift: liftPx });
        if (trailHistory.length > 26) {
          trailHistory.shift();
        }
      }

      // 1. Subtle golden turf corridor lines connecting active tactical pass
      const fromPt = mapCoverPoint(fromNode.u, fromNode.v);
      const toPt = mapCoverPoint(toNode.u, toNode.v);

      const lineGrad = ctx.createLinearGradient(fromPt.x, fromPt.y, toPt.x, toPt.y);
      lineGrad.addColorStop(0, 'rgba(245, 166, 35, 0.05)');
      lineGrad.addColorStop(Math.max(0.05, Math.min(0.95, easedFlight)), 'rgba(255, 198, 86, 0.35)');
      lineGrad.addColorStop(1, 'rgba(245, 166, 35, 0.08)');
      ctx.save();
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = Math.max(1, 1.4 * groundPt.scale);
      ctx.setLineDash([4 * groundPt.scale, 6 * groundPt.scale]);
      ctx.beginPath();
      ctx.moveTo(fromPt.x, fromPt.y);
      ctx.lineTo(toPt.x, toPt.y);
      ctx.stroke();
      ctx.restore();

      // 2. Draw tactical backlit players on pitch
      PASS_NODES.forEach((node, idx) => {
        const pt = mapCoverPoint(node.u, node.v);
        const depthFactor = 0.72 + (node.v - 0.62) * 2.1;
        let intensity = 0.08;
        let kickSwing = 0;

        if (idx === segIdx) {
          intensity = Math.max(0.12, 1 - rawT * 1.4);
          kickSwing = rawT < 0.2 ? Math.sin((rawT / 0.2) * Math.PI) : 0;
        } else if (idx === nextIdx) {
          intensity = Math.min(1, Math.max(0.15, (rawT - 0.35) * 1.55));
        }

        drawPlayerNode(pt.x, pt.y, pt.scale * depthFactor, intensity, idx === nextIdx, kickSwing);
      });

      // 3. Draw luminous silk motion ribbon behind the football
      if (trailHistory.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < trailHistory.length; i += 1) {
          const p0 = trailHistory[i - 1];
          const p1 = trailHistory[i];
          const progress = i / trailHistory.length;
          ctx.strokeStyle = `rgba(255, 190, 72, ${progress * progress * 0.55})`;
          ctx.lineWidth = Math.max(0.8, progress * 5.2 * groundPt.scale);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. First-touch shockwave ripple right as pass lands
      if (rawT >= 0.78) {
        const impactProgress = easeOutCubic((rawT - 0.78) / 0.22);
        const rx = (8 + impactProgress * 32) * groundPt.scale;
        const ry = rx * 0.38;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 200, 92, ${(1 - impactProgress) * 0.75})`;
        ctx.lineWidth = 1.6 * groundPt.scale;
        ctx.beginPath();
        ctx.ellipse(toPt.x, toPt.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Perspective-scaled spinning football
      const perspectiveRadius = Math.max(4.5, (5.2 + (ballV - 0.6) * 16) * groundPt.scale);
      drawLuxuryFootball(groundPt.x, groundPt.y, ballY, perspectiveRadius, elapsedSec * 5.4);

      // 6. Floating warm stadium light motes drifting in volumetric beams
      for (const mote of motes) {
        const mu = (mote.u + elapsedSec * mote.speedU + 1) % 1;
        const mv = 0.28 + ((mote.v - 0.28 + elapsedSec * mote.speedV + 1) % 0.56);
        const pt = mapCoverPoint(mu, mv);
        const twinkle = 0.55 + 0.45 * Math.sin(elapsedSec * 1.8 + mote.phase);
        ctx.fillStyle = `rgba(255, 206, 112, ${mote.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, mote.radius * Math.max(0.75, pt.scale), 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(startTime);
    } else {
      rafId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <main className="relative flex-1 w-full min-h-[calc(100vh-4rem)] overflow-hidden bg-[#050507] flex flex-col justify-end">
      {/* Synchronized Camera Stage: Stadium Backdrop + Blended Pitch Passing Canvas */}
      <div
        ref={stageRef}
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      >
        <div className="absolute inset-0 animate-stadium-drift origin-center">
          {!imageFailed ? (
            <img
              src={stadiumBackdropUrl}
              alt="AddisMeetup Floodlit Stadium"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover object-center brightness-[0.94] contrast-[1.06] saturate-[1.05]"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(ellipse_at_50%_22%,rgba(245,166,35,0.22),#0D0D12_52%,#050507_88%)]" />
          )}

          {/* Color-Grading Blend Layers tying stadium photo seamlessly into #050507 Obsidian & #F5A623 Addis Gold */}
          <div className="absolute inset-0 bg-[#F5A623]/10 mix-blend-color" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_38%_at_50%_28%,rgba(255,184,48,0.18),transparent_72%)] animate-floodlight-shimmer mix-blend-screen" />

          {/* Live 60fps Football Passing Choreography Canvas */}
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        </div>

        {/* Measured Obsidian Edge & Foreground Scrims for ≥4.5:1 Button Contrast */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,transparent_38%,rgba(5,5,7,0.72)_88%,#050507_100%)]" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#050507] via-[#050507]/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#050507] via-[#050507]/82 to-transparent" />
      </div>

      {/* Minimalist Foreground Stage — Strictly Browse for Games & View My Booked Spot */}
      <section className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pb-24 md:pb-14 pt-12 flex flex-col items-center justify-end">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setCurrentView('events')}
            className="px-9 py-4 rounded-2xl bg-gradient-to-r from-[#F5A623] to-[#FFB830] hover:from-[#FFB830] hover:to-[#FFD066] text-[#050507] font-extrabold text-sm tracking-wide shadow-[0_14px_40px_-8px_rgba(245,166,35,0.55)] ring-1 ring-[#FFE2A8]/50 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFB830] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507]"
          >
            Browse for Games →
          </button>

          <button
            type="button"
            onClick={() => setCurrentView('my-tickets')}
            className="px-8 py-4 rounded-2xl bg-[#0D0D12]/80 hover:bg-[#14141B]/95 backdrop-blur-xl text-white font-bold text-sm tracking-wide border border-[#F5A623]/40 hover:border-[#F5A623] shadow-[0_12px_32px_-8px_rgba(0,0,0,0.85)] transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507]"
          >
            View My Booked Spot
          </button>
        </div>
      </section>
    </main>
  );
};
