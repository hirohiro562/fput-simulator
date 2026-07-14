import { useState } from 'react';

function toNumber(raw: string): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

interface InitialConditionPanelProps {
  n: number;
  q0: number[];
  v0: number[];
  onCellChange: (index: number, field: 'q' | 'v', value: number) => void;
  onBulkChange: (q: number[], v: number[]) => void;
  onApply: () => void;
}

export function InitialConditionPanel({
  n,
  q0,
  v0,
  onCellChange,
  onBulkChange,
  onApply,
}: InitialConditionPanelProps) {
  const [mode, setMode] = useState(1);
  const [amplitude, setAmplitude] = useState(0.5);

  function applySineMode() {
    const q = Array.from({ length: n }, (_, i) => amplitude * Math.sin((2 * Math.PI * mode * i) / n));
    const v = new Array(n).fill(0);
    onBulkChange(q, v);
  }

  function clearAll() {
    onBulkChange(new Array(n).fill(0), new Array(n).fill(0));
  }

  return (
    <section className="panel">
      <h2>初期条件</h2>
      <p className="hint">
        表に数値を入力するか、粒子をドラッグして変位を与えてください。スタートボタンを押すと運動が始まります。
      </p>

      <div className="preset-row">
        <label className="preset-field">
          モード k
          <input
            type="number"
            min={1}
            max={Math.floor(n / 2)}
            value={mode}
            onChange={(e) => setMode(toNumber(e.target.value))}
          />
        </label>
        <label className="preset-field">
          振幅 A
          <input
            type="number"
            step={0.1}
            value={amplitude}
            onChange={(e) => setAmplitude(toNumber(e.target.value))}
          />
        </label>
        <button className="btn btn-small" onClick={applySineMode}>
          正弦波で設定
        </button>
        <button className="btn btn-small" onClick={clearAll}>
          全て0
        </button>
      </div>

      <div className="ic-table-wrap">
        <table className="ic-table">
          <thead>
            <tr>
              <th>i</th>
              <th>q_i</th>
              <th>v_i</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: n }, (_, i) => (
              <tr key={i}>
                <td>{i}</td>
                <td>
                  <input
                    type="number"
                    step={0.1}
                    value={q0[i] ?? 0}
                    onChange={(e) => onCellChange(i, 'q', toNumber(e.target.value))}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    step={0.1}
                    value={v0[i] ?? 0}
                    onChange={(e) => onCellChange(i, 'v', toNumber(e.target.value))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className="btn btn-primary full-width" onClick={onApply}>
        この初期条件を適用
      </button>
    </section>
  );
}
