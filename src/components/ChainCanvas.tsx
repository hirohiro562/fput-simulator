import { useEffect, useRef, useState } from 'react';
import type { FPUChain } from '../physics/fpuChain';
import { divergingColor } from '../physics/color';

const HIT_RADIUS = 16;
const PARTICLE_RADIUS = 8;
const DISPLACEMENT_SCALE = 80; // px per unit displacement
const MAX_DRAG_DISPLACEMENT = 1.8;
const MARGIN_X = 56;

interface Geometry {
  centerY: number;
  positions: { x: number; y: number }[];
}

interface ChainCanvasProps {
  engine: FPUChain;
  running: boolean;
  dt: number;
  substeps: number;
  onTick: (time: number, energy: number) => void;
  onDragStart: () => void;
  onDragEnd: (q: number[], v: number[]) => void;
}

export function ChainCanvas({
  engine,
  running,
  dt,
  substeps,
  onTick,
  onDragStart,
  onDragEnd,
}: ChainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runningRef = useRef(running);
  runningRef.current = running;
  const draggingRef = useRef<number | null>(null);
  const geomRef = useRef<Geometry | null>(null);
  const frameCountRef = useRef(0);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;

    const frame = () => {
      const n = engine.n;
      const width = canvas.width;
      const height = canvas.height;
      const centerY = height / 2;
      const spacing = (width - MARGIN_X * 2) / (n - 1);

      if (runningRef.current && draggingRef.current === null) {
        for (let s = 0; s < substeps; s++) engine.step(dt);
        frameCountRef.current++;
        if (frameCountRef.current % 6 === 0) {
          onTick(engine.time, engine.energy());
        }
      }

      const positions = new Array(n);
      for (let i = 0; i < n; i++) {
        positions[i] = {
          x: MARGIN_X + i * spacing,
          y: centerY - engine.q[i] * DISPLACEMENT_SCALE,
        };
      }
      const leftGhost = {
        x: MARGIN_X - spacing,
        y: centerY - engine.q[n - 1] * DISPLACEMENT_SCALE,
      };
      const rightGhost = {
        x: MARGIN_X + n * spacing,
        y: centerY - engine.q[0] * DISPLACEMENT_SCALE,
      };
      geomRef.current = { centerY, positions };

      ctx.clearRect(0, 0, width, height);

      // equilibrium reference line
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      // periodic wrap springs (ghosts), drawn faint
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 3;
      const wrapStretch = engine.q[0] - engine.q[n - 1];
      ctx.strokeStyle = divergingColor(wrapStretch * 2.2);
      ctx.beginPath();
      ctx.moveTo(leftGhost.x, leftGhost.y);
      ctx.lineTo(positions[0].x, positions[0].y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(positions[n - 1].x, positions[n - 1].y);
      ctx.lineTo(rightGhost.x, rightGhost.y);
      ctx.stroke();

      for (const g of [leftGhost, rightGhost]) {
        ctx.beginPath();
        ctx.arc(g.x, g.y, PARTICLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(200,200,210,0.5)';
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // main springs
      ctx.lineWidth = 3;
      for (let i = 0; i < n - 1; i++) {
        const a = positions[i];
        const b = positions[i + 1];
        const stretch = engine.q[i + 1] - engine.q[i];
        ctx.strokeStyle = divergingColor(stretch * 2.2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // main particles
      for (let i = 0; i < n; i++) {
        const p = positions[i];
        ctx.beginPath();
        ctx.arc(p.x, p.y, PARTICLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = divergingColor(engine.q[i]);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.font = '11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(i), p.x, height - 10);
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [engine, dt, substeps, onTick]);

  function toCanvasPoint(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function findNearestParticle(x: number, y: number): number | null {
    const geom = geomRef.current;
    if (!geom) return null;
    let best: number | null = null;
    let bestDist = HIT_RADIUS;
    geom.positions.forEach((p, i) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const { x, y } = toCanvasPoint(e.clientX, e.clientY);
    const idx = findNearestParticle(x, y);
    if (idx === null) return;
    draggingRef.current = idx;
    onDragStart();
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const { x, y } = toCanvasPoint(e.clientX, e.clientY);
    if (draggingRef.current === null) {
      setHovering(findNearestParticle(x, y) !== null);
      return;
    }
    const geom = geomRef.current;
    if (!geom) return;
    const idx = draggingRef.current;
    let q = (geom.centerY - y) / DISPLACEMENT_SCALE;
    q = Math.max(-MAX_DRAG_DISPLACEMENT, Math.min(MAX_DRAG_DISPLACEMENT, q));
    engine.setDisplacement(idx, q);
  }

  function handlePointerUp() {
    if (draggingRef.current === null) return;
    draggingRef.current = null;
    onDragEnd(Array.from(engine.q), Array.from(engine.v));
  }

  return (
    <canvas
      ref={canvasRef}
      width={720}
      height={340}
      className="chain-canvas"
      style={{ cursor: hovering ? 'grab' : 'default' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    />
  );
}
