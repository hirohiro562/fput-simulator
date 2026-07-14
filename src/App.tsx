import { useEffect, useRef, useState, useCallback } from 'react';
import { FPUChain } from './physics/fpuChain';
import { ChainCanvas } from './components/ChainCanvas';
import { ControlPanel } from './components/ControlPanel';
import { InitialConditionPanel } from './components/InitialConditionPanel';
import './App.css';

const MIN_N = 8;
const MAX_N = 16;
const DEFAULT_N = 12;
const DEFAULT_BETA = 0.5;
const DT = 0.02;
const SUBSTEPS = 8;

function zeros(n: number): number[] {
  return new Array(n).fill(0);
}

function clampN(n: number): number {
  return Math.min(MAX_N, Math.max(MIN_N, n));
}

export default function App() {
  const [n, setN] = useState(DEFAULT_N);
  const [beta, setBeta] = useState(DEFAULT_BETA);
  const [running, setRunning] = useState(false);
  const [q0, setQ0] = useState<number[]>(zeros(DEFAULT_N));
  const [v0, setV0] = useState<number[]>(zeros(DEFAULT_N));
  const [display, setDisplay] = useState({ time: 0, energy: 0, energy0: 0 });

  const engineRef = useRef(new FPUChain(DEFAULT_N, DEFAULT_BETA));

  useEffect(() => {
    engineRef.current.beta = beta;
  }, [beta]);

  function handleNChange(next: number) {
    const clamped = clampN(next);
    setN(clamped);
    const engine = engineRef.current;
    engine.resize(clamped);
    engine.beta = beta;
    const z = zeros(clamped);
    setQ0(z);
    setV0(z);
    engine.setInitialCondition(z, z);
    setRunning(false);
    setDisplay({ time: 0, energy: 0, energy0: 0 });
  }

  function handleApply() {
    const engine = engineRef.current;
    engine.setInitialCondition(q0, v0);
    setRunning(false);
    const e0 = engine.energy();
    setDisplay({ time: 0, energy: e0, energy0: e0 });
  }

  function handleCellChange(index: number, field: 'q' | 'v', value: number) {
    if (field === 'q') {
      setQ0((prev) => prev.map((val, i) => (i === index ? value : val)));
    } else {
      setV0((prev) => prev.map((val, i) => (i === index ? value : val)));
    }
  }

  function handleBulkChange(q: number[], v: number[]) {
    setQ0(q);
    setV0(v);
  }

  function handleStart() {
    setRunning(true);
  }

  function handleStop() {
    setRunning(false);
  }

  function handleReset() {
    const engine = engineRef.current;
    engine.reset();
    setRunning(false);
    const e0 = engine.energy();
    setDisplay({ time: 0, energy: e0, energy0: e0 });
  }

  function handleDragStart() {
    setRunning(false);
  }

  function handleDragEnd(q: number[], v: number[]) {
    const engine = engineRef.current;
    engine.setInitialCondition(q, v);
    setQ0(Array.from(engine.q));
    setV0(Array.from(engine.v));
    const e0 = engine.energy();
    setDisplay({ time: 0, energy: e0, energy0: e0 });
  }

  const handleTick = useCallback((time: number, energy: number) => {
    setDisplay((prev) => ({ time, energy, energy0: prev.energy0 }));
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <span className="eyebrow">非線形力学 · インタラクティブ物理シミュレータ</span>
        <h1>FPU-β格子モデル・シミュレータ</h1>
        <p>
          非線形バネでつながれた {n} 個の粒子からなる周期境界条件の1次元格子です。粒子をドラッグして変位を与えると、
          非調和振動のダイナミクスを体感できます。
        </p>
      </header>

      <main className="app-main">
        <div className="canvas-column">
          <ChainCanvas
            engine={engineRef.current}
            running={running}
            dt={DT}
            substeps={SUBSTEPS}
            onTick={handleTick}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          />
        </div>

        <div className="side-column">
          <ControlPanel
            n={n}
            onNChange={handleNChange}
            beta={beta}
            onBetaChange={setBeta}
            running={running}
            onStart={handleStart}
            onStop={handleStop}
            onReset={handleReset}
            time={display.time}
            energy={display.energy}
            energy0={display.energy0}
          />
          <InitialConditionPanel
            n={n}
            q0={q0}
            v0={v0}
            onCellChange={handleCellChange}
            onBulkChange={handleBulkChange}
            onApply={handleApply}
          />
        </div>
      </main>
    </div>
  );
}
