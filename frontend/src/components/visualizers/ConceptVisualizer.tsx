import React, { useState, useEffect } from 'react';
import { Eye, Play, Pause, StepForward, RotateCcw } from 'lucide-react';
import { VisualizerType } from '../../types/roadmap';

const VISUALIZER_TITLES: Record<VisualizerType, string> = {
  loops_functions: 'Interactive Execution Trace: Loops & Function Call Stack',
  arrays_matrices: 'Interactive Linear Algebra & NumPy Tensor Visualizer',
  gradient_descent: 'Interactive Gradient Descent Loss Landscape',
  neural_networks: 'Interactive Neural Network Forward & Activation Explorer',
  backpropagation: 'Interactive Backpropagation & Chain Rule Gradient Flow',
  decision_trees: 'Interactive CART Decision Tree & Gini Impurity Splitter',
  clustering: 'Interactive K-Means Clustering Centroid Convergence',
  nn_training: 'Interactive Neural Network Training Loop & Loss Convergence',
};

const LoopsFunctionsViz: React.FC = () => {
  const [nVal, setNVal] = useState(5);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const traceSteps = React.useMemo(() => {
    const steps: { line: number; callStack: string[]; i: number | null; total: number; note: string }[] = [
      { line: 1, callStack: ['<module>'], i: null, total: 0, note: `Call sum_squares(n=${nVal})` },
      { line: 2, callStack: ['<module>', `sum_squares(n=${nVal})`], i: null, total: 0, note: 'Initialize accumulator total = 0' },
    ];
    let acc = 0;
    for (let i = 1; i <= nVal; i++) {
      steps.push({ line: 3, callStack: ['<module>', `sum_squares(n=${nVal})`], i, total: acc, note: `Loop iteration i = ${i}` });
      acc += i * i;
      steps.push({ line: 4, callStack: ['<module>', `sum_squares(n=${nVal})`], i, total: acc, note: `total += ${i}² -> total = ${acc}` });
    }
    steps.push({ line: 5, callStack: ['<module>', `sum_squares(n=${nVal})`], i: null, total: acc, note: `Return ${acc} to caller` });
    steps.push({ line: 7, callStack: ['<module>'], i: null, total: acc, note: `Frame popped! Result = ${acc}` });
    return steps;
  }, [nVal]);

  useEffect(() => { setStep(0); setPlaying(false); }, [nVal]);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setStep((s) => (s >= traceSteps.length - 1 ? (setPlaying(false), s) : s + 1)), 650);
    return () => clearInterval(id);
  }, [playing, traceSteps.length]);

  const current = traceSteps[Math.min(step, traceSteps.length - 1)];
  const lines = ['def sum_squares(n: int) -> int:', '    total = 0', '    for i in range(1, n + 1):', '        total += i * i', '    return total', '', `result = sum_squares(${nVal})`];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-300">Input n = <span className="text-indigo-400 font-mono">{nVal}</span> <input type="range" min={2} max={8} value={nVal} onChange={(e) => setNVal(Number(e.target.value))} className="ml-2 accent-indigo-500" /></label>
        <div className="flex items-center gap-2">
          <button onClick={() => setPlaying((p) => !p)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center gap-1">{playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {playing ? 'Pause' : 'Play'}</button>
          <button onClick={() => setStep((s) => Math.min(traceSteps.length - 1, s + 1))} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1"><StepForward className="w-3.5 h-3.5" /> Next</button>
          <button onClick={() => { setStep(0); setPlaying(false); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-[#0D1117] border border-slate-800 font-mono text-xs space-y-1">
          {lines.map((ln, idx) => (
            <div key={idx} className={`px-2.5 py-1 rounded flex gap-3 ${current.line === idx + 1 ? 'bg-indigo-600/25 border border-indigo-500/50 text-white' : 'text-slate-400'}`}>
              <span className="w-4 text-slate-600">{idx + 1}</span><span className="whitespace-pre">{ln || ' '}</span>
            </div>
          ))}
        </div>
        <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
          <div className="text-xs font-bold uppercase text-indigo-400">Call Stack & Variables</div>
          {current.callStack.map((f, i) => <div key={i} className="px-3 py-1.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-300 flex justify-between"><span>{f}</span><span>Frame #{i}</span></div>)}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800"><div className="text-[11px] text-slate-400">i</div><div className="text-lg font-mono font-bold text-amber-400">{current.i ?? 'None'}</div></div>
            <div className="p-2.5 rounded bg-slate-950 border border-slate-800"><div className="text-[11px] text-slate-400">total</div><div className="text-lg font-mono font-bold text-emerald-400">{current.total}</div></div>
          </div>
          <p className="text-xs text-slate-300 bg-indigo-950/40 border border-indigo-500/30 rounded-lg p-2.5">{current.note}</p>
        </div>
      </div>
    </div>
  );
};

const ArraysMatricesViz: React.FC = () => {
  const [hoverCell, setHoverCell] = useState<[number, number]>([0, 0]);
  const A = [[2, 1, 3], [4, 0, 2]];
  const B = [[1, 2], [3, 1], [0, 4]];
  const C = [
    [A[0][0]*B[0][0]+A[0][1]*B[1][0]+A[0][2]*B[2][0], A[0][0]*B[0][1]+A[0][1]*B[1][1]+A[0][2]*B[2][1]],
    [A[1][0]*B[0][0]+A[1][1]*B[1][0]+A[1][2]*B[2][0], A[1][0]*B[0][1]+A[1][1]*B[1][1]+A[1][2]*B[2][1]],
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
        <div>
          <div className="text-[11px] font-mono text-slate-400 mb-1 text-center">A (2×3)</div>
          <div className="grid grid-cols-3 gap-1.5">{A.map((row, r) => row.map((v, c) => <div key={`${r}-${c}`} className={`w-10 h-10 rounded flex items-center justify-center font-mono text-sm font-bold border ${hoverCell[0] === r ? 'bg-indigo-600/30 border-indigo-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>{v}</div>))}</div>
        </div>
        <span className="text-lg font-bold text-slate-500">@</span>
        <div>
          <div className="text-[11px] font-mono text-slate-400 mb-1 text-center">B (3×2)</div>
          <div className="grid grid-cols-2 gap-1.5">{B.map((row, r) => row.map((v, c) => <div key={`${r}-${c}`} className={`w-10 h-10 rounded flex items-center justify-center font-mono text-sm font-bold border ${hoverCell[1] === c ? 'bg-cyan-600/30 border-cyan-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>{v}</div>))}</div>
        </div>
        <span className="text-lg font-bold text-slate-500">=</span>
        <div>
          <div className="text-[11px] font-mono text-emerald-400 mb-1 text-center">C (2×2) Hover</div>
          <div className="grid grid-cols-2 gap-1.5">{C.map((row, r) => row.map((v, c) => <button key={`${r}-${c}`} onMouseEnter={() => setHoverCell([r, c])} onClick={() => setHoverCell([r, c])} className={`w-11 h-11 rounded flex items-center justify-center font-mono text-sm font-bold border ${hoverCell[0] === r && hoverCell[1] === c ? 'bg-emerald-600 border-emerald-300 text-white' : 'bg-slate-900 border-slate-700 text-emerald-300'}`}>{v}</button>))}</div>
        </div>
      </div>
      <div className="p-2.5 rounded-xl bg-indigo-950/35 border border-indigo-500/30 font-mono text-xs text-center text-slate-200">
        C[{hoverCell[0]}, {hoverCell[1]}] = ({A[hoverCell[0]][0]}×{B[0][hoverCell[1]]}) + ({A[hoverCell[0]][1]}×{B[1][hoverCell[1]]}) + ({A[hoverCell[0]][2]}×{B[2][hoverCell[1]]}) = <span className="text-emerald-400 font-bold">{C[hoverCell[0]][hoverCell[1]]}</span>
      </div>
    </div>
  );
};

const GradientDescentViz: React.FC = () => {
  const [lr, setLr] = useState(0.15);
  const [w, setW] = useState(-3.6);
  const [history, setHistory] = useState<number[]>([-3.6]);
  const [running, setRunning] = useState(false);

  const lossFn = (x: number) => 0.45 * Math.pow(x - 1.2, 2) + 0.65 * Math.sin(2.2 * x) + 1.8;
  const gradFn = (x: number) => 0.9 * (x - 1.2) + 0.65 * 2.2 * Math.cos(2.2 * x);
  const stepGD = () => setW((prev) => { const next = Math.max(-4.3, Math.min(4.8, prev - lr * gradFn(prev))); setHistory((h) => [...h.slice(-35), next]); return next; });

  useEffect(() => { if (!running) return; const id = window.setInterval(stepGD, 320); return () => clearInterval(id); }, [running, lr]);

  const toSvgX = (x: number) => 30 + ((x + 4.5) / 9.5) * 540;
  const toSvgY = (y: number) => 200 - (Math.min(14, Math.max(0, y)) / 14) * 180;
  const pts: string[] = [];
  for (let x = -4.5; x <= 5.0; x += 0.1) pts.push(`${toSvgX(x).toFixed(1)},${toSvgY(lossFn(x)).toFixed(1)}`);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-300">Learning Rate η = <span className="font-mono text-indigo-400">{lr.toFixed(2)}</span> <input type="range" min={0.02} max={0.85} step={0.01} value={lr} onChange={(e) => setLr(Number(e.target.value))} className="ml-2 accent-indigo-500" /></label>
        <div className="flex items-center gap-2">
          <button onClick={() => setRunning((r) => !r)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">{running ? 'Pause' : 'Optimize'}</button>
          <button onClick={stepGD} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold">1 Step</button>
          <button onClick={() => { setRunning(false); setW(-3.6); setHistory([-3.6]); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold">Reset</button>
        </div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <svg viewBox="0 0 600 215" className="w-full h-52">
          <polyline fill="none" stroke="#6366f1" strokeWidth="3" points={pts.join(' ')} />
          {history.map((hx, idx) => <circle key={idx} cx={toSvgX(hx)} cy={toSvgY(lossFn(hx))} r={idx === history.length - 1 ? 7 : 3} fill={idx === history.length - 1 ? '#10b981' : '#818cf8'} />)}
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800"><span className="text-slate-400 block">Weight w</span><strong className="text-white">{w.toFixed(4)}</strong></div>
        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800"><span className="text-slate-400 block">Gradient ∂J/∂w</span><strong className="text-amber-400">{gradFn(w).toFixed(4)}</strong></div>
        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800"><span className="text-slate-400 block">Loss J(w)</span><strong className="text-emerald-400">{lossFn(w).toFixed(4)}</strong></div>
      </div>
    </div>
  );
};

const NeuralNetworkViz: React.FC<{ mode: 'architecture' | 'backprop' | 'training' }> = ({ mode }) => {
  const [x1, setX1] = useState(0.8);
  const [x2, setX2] = useState(-0.4);
  const [activation, setActivation] = useState<'relu' | 'sigmoid' | 'tanh'>('relu');
  const [epoch, setEpoch] = useState(1);
  const [phase, setPhase] = useState<'forward' | 'backward'>(mode === 'backprop' ? 'backward' : 'forward');

  const act = (z: number) => activation === 'sigmoid' ? 1 / (1 + Math.exp(-z)) : activation === 'tanh' ? Math.tanh(z) : Math.max(0, z);
  const scale = 1 + (epoch - 1) * 0.08;
  const h1 = act((x1 * 0.9 + x2 * -0.6 + 0.1) * scale);
  const h2 = act((x1 * -0.4 + x2 * 1.1 + 0.2) * scale);
  const h3 = act((x1 * 0.5 + x2 * 0.7 - 0.1) * scale);
  const yHat = 1 / (1 + Math.exp(-(h1 * 1.2 - h2 * 0.8 + h3 * 0.9 - 0.3)));
  const loss = -Math.log(Math.max(1e-5, yHat));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <label>x₁={x1.toFixed(1)} <input type="range" min={-1} max={1} step={0.1} value={x1} onChange={(e) => setX1(Number(e.target.value))} className="accent-indigo-500" /></label>
          <label>x₂={x2.toFixed(1)} <input type="range" min={-1} max={1} step={0.1} value={x2} onChange={(e) => setX2(Number(e.target.value))} className="accent-indigo-500" /></label>
          <select value={activation} onChange={(e) => setActivation(e.target.value as any)} className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs">
            <option value="relu">ReLU</option><option value="sigmoid">Sigmoid</option><option value="tanh">Tanh</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setPhase((p) => (p === 'forward' ? 'backward' : 'forward'))} className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white ${phase === 'forward' ? 'bg-indigo-600' : 'bg-rose-600'}`}>{phase === 'forward' ? 'Forward →' : '← Backprop'}</button>
          <button onClick={() => setEpoch((e) => (e >= 20 ? 1 : e + 1))} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Epoch {epoch} +1</button>
        </div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <svg viewBox="0 0 600 200" className="w-full h-48">
          {[70, 130].map((iy, i) => [40, 100, 160].map((hy, h) => <line key={`${i}-${h}`} x1={110} y1={iy} x2={300} y2={hy} stroke={phase === 'forward' ? '#6366f1' : '#f43f5e'} strokeWidth={2} strokeDasharray={phase === 'backward' ? '5,4' : undefined} />))}
          {[40, 100, 160].map((hy, h) => <line key={h} x1={300} y1={hy} x2={490} y2={100} stroke={phase === 'forward' ? '#10b981' : '#f43f5e'} strokeWidth={2.5} strokeDasharray={phase === 'backward' ? '5,4' : undefined} />)}
          {[{ y: 70, l: 'x₁', v: x1 }, { y: 130, l: 'x₂', v: x2 }].map((n, i) => <g key={i}><circle cx={110} cy={n.y} r={22} fill="#1e293b" stroke="#6366f1" strokeWidth={2} /><text x={110} y={n.y + 4} textAnchor="middle" fill="#fff" fontSize="11">{n.l}:{n.v.toFixed(1)}</text></g>)}
          {[{ y: 40, l: 'h₁', v: h1 }, { y: 100, l: 'h₂', v: h2 }, { y: 160, l: 'h₃', v: h3 }].map((n, i) => <g key={i}><circle cx={300} cy={n.y} r={22} fill="#1e1b4b" stroke="#818cf8" strokeWidth={2} /><text x={300} y={n.y + 4} textAnchor="middle" fill="#fff" fontSize="11">{n.l}:{n.v.toFixed(2)}</text></g>)}
          <circle cx={490} cy={100} r={26} fill="#064e3b" stroke="#10b981" strokeWidth={3} /><text x={490} y={104} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">ŷ:{yHat.toFixed(2)}</text>
        </svg>
      </div>
      <div className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div className="p-2.5 rounded bg-slate-900 border border-slate-800">BCE Loss: <strong className="text-amber-400">{loss.toFixed(4)}</strong></div>
        <div className="p-2.5 rounded bg-slate-900 border border-slate-800">∂L/∂z: <strong className="text-rose-400">{(yHat - 1).toFixed(4)}</strong></div>
        <div className="p-2.5 rounded bg-slate-900 border border-slate-800">Epoch: <strong className="text-emerald-400">{epoch}/20</strong></div>
      </div>
    </div>
  );
};

const DecisionTreeViz: React.FC = () => {
  const [threshold, setThreshold] = useState(5.0);
  const samples = [[1.5, 0], [2.2, 0], [3.1, 0], [3.8, 0], [4.4, 1], [5.6, 1], [6.2, 1], [7.1, 1], [8.0, 0], [8.8, 1]];
  const gini = (arr: number[][]) => { if (!arr.length) return 0; const p1 = arr.filter((s) => s[1] === 1).length / arr.length; return 1 - (p1 * p1 + (1 - p1) * (1 - p1)); };
  const left = samples.filter((s) => s[0] <= threshold);
  const right = samples.filter((s) => s[0] > threshold);
  const gain = gini(samples) - ((left.length / samples.length) * gini(left) + (right.length / samples.length) * gini(right));

  return (
    <div className="space-y-3">
      <label className="text-xs font-semibold text-slate-300 block">Split Threshold: X ≤ <span className="font-mono text-indigo-400">{threshold.toFixed(1)}</span> <input type="range" min={1.5} max={8.5} step={0.1} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="ml-2 w-56 accent-indigo-500" /></label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs text-center">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">Root Gini: <strong>{gini(samples).toFixed(3)}</strong><div className="text-emerald-400 mt-1">Info Gain: +{gain.toFixed(3)}</div></div>
        <div className="p-3 rounded-xl bg-indigo-950/35 border border-indigo-500/40">Left (n={left.length}): Gini <strong>{gini(left).toFixed(3)}</strong></div>
        <div className="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/40">Right (n={right.length}): Gini <strong>{gini(right).toFixed(3)}</strong></div>
      </div>
    </div>
  );
};

const ClusteringViz: React.FC = () => {
  const pts = [[1.2, 1.4], [1.8, 1.1], [1.5, 2.0], [5.2, 4.8], [5.8, 5.3], [6.1, 4.6], [8.2, 1.6], [8.7, 2.1], [7.9, 1.2]];
  const initC = [[2.5, 4.5], [5.0, 2.0], [7.5, 4.5]];
  const [centroids, setCentroids] = useState(initC);
  const [iter, setIter] = useState(0);

  const assign = pts.map(([px, py]) => centroids.reduce((best, [cx, cy], i) => Math.hypot(px - cx, py - cy) < Math.hypot(px - centroids[best][0], py - centroids[best][1]) ? i : best, 0));
  const step = () => {
    setCentroids(centroids.map((c, k) => {
      const sub = pts.filter((_, i) => assign[i] === k);
      return sub.length ? [sub.reduce((s, p) => s + p[0], 0) / sub.length, sub.reduce((s, p) => s + p[1], 0) / sub.length] : c;
    }));
    setIter((i) => i + 1);
  };
  const colors = ['#6366f1', '#10b981', '#f59e0b'];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono">K-Means Iteration: <strong className="text-indigo-400">{iter}</strong></span>
        <div className="flex gap-2">
          <button onClick={step} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Update Centroids</button>
          <button onClick={() => { setCentroids(initC); setIter(0); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-semibold">Reset</button>
        </div>
      </div>
      <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
        <svg viewBox="0 0 500 200" className="w-full h-48">
          {pts.map(([x, y], i) => {
            const k = assign[i];
            return <circle key={i} cx={40 + (x / 10) * 420} cy={180 - (y / 7) * 160} r={6} fill={colors[k]} />;
          })}
          {centroids.map(([x, y], k) => <circle key={k} cx={40 + (x / 10) * 420} cy={180 - (y / 7) * 160} r={10} fill="none" stroke="#fff" strokeWidth={2.5} />)}
        </svg>
      </div>
    </div>
  );
};

export const ConceptVisualizer: React.FC<{ type: VisualizerType }> = ({ type }) => (
  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-indigo-950/30 border border-indigo-500/30 shadow-lg space-y-4">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-indigo-300 font-bold text-sm"><Eye className="w-4 h-4 text-indigo-400" /><span>{VISUALIZER_TITLES[type]}</span></div>
      <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">Interactive Visualizer</span>
    </div>
    {type === 'loops_functions' && <LoopsFunctionsViz />}
    {type === 'arrays_matrices' && <ArraysMatricesViz />}
    {type === 'gradient_descent' && <GradientDescentViz />}
    {type === 'neural_networks' && <NeuralNetworkViz mode="architecture" />}
    {type === 'backpropagation' && <NeuralNetworkViz mode="backprop" />}
    {type === 'nn_training' && <NeuralNetworkViz mode="training" />}
    {type === 'decision_trees' && <DecisionTreeViz />}
    {type === 'clustering' && <ClusteringViz />}
  </div>
);