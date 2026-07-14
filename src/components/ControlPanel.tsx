interface ControlPanelProps {
  n: number;
  onNChange: (n: number) => void;
  beta: number;
  onBetaChange: (beta: number) => void;
  running: boolean;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
  time: number;
  energy: number;
  energy0: number;
}

export function ControlPanel({
  n,
  onNChange,
  beta,
  onBetaChange,
  running,
  onStart,
  onStop,
  onReset,
  time,
  energy,
  energy0,
}: ControlPanelProps) {
  const drift = energy0 !== 0 ? ((energy - energy0) / Math.abs(energy0)) * 100 : 0;

  return (
    <section className="panel">
      <h2>パラメータ</h2>

      <label className="field">
        <div className="field-label">
          <span>粒子数 N</span>
          <span className="field-value">{n}</span>
        </div>
        <input
          type="range"
          min={8}
          max={16}
          step={1}
          value={n}
          onChange={(e) => onNChange(Number(e.target.value))}
        />
      </label>

      <label className="field">
        <div className="field-label">
          <span>非線形パラメータ β</span>
          <span className="field-value">{beta.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={3}
          step={0.01}
          value={beta}
          onChange={(e) => onBetaChange(Number(e.target.value))}
        />
      </label>

      <div className="button-row">
        <button className="btn btn-primary" onClick={onStart} disabled={running}>
          スタート
        </button>
        <button className="btn" onClick={onStop} disabled={!running}>
          ストップ
        </button>
        <button className="btn" onClick={onReset}>
          リセット
        </button>
      </div>

      <div className="readout">
        <div>
          <span className="readout-label">時刻 t</span>
          <span className="readout-value">{time.toFixed(2)}</span>
        </div>
        <div>
          <span className="readout-label">全エネルギー</span>
          <span className="readout-value">{energy.toFixed(4)}</span>
        </div>
        <div>
          <span className="readout-label">エネルギー変化率</span>
          <span className="readout-value">{drift.toFixed(3)}%</span>
        </div>
      </div>
    </section>
  );
}
