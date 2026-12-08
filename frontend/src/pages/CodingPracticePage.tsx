import React, { useState } from 'react';
import { CheckCircle2, Code2, Eye, EyeOff, Sparkles, BookOpen } from 'lucide-react';
import { CodingChallenge } from '../types/roadmap';
import { api } from '../api/client';
import { OnlinePythonEditor, ExerciseOption } from '../components/OnlinePythonEditor';

interface Props {
  challenges: CodingChallenge[];
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

const SCRATCHPAD_STORAGE_KEY = 'my_ml_journey_universal_scratchpad_v1';

const DEFAULT_PLAYGROUND_CODE = `# Universal Python Playground
# Write and run ANY Python code here (standard library, NumPy, Pandas, SciPy, scikit-learn, etc.)

def greet(name: str) -> str:
    return f"Hello, {name}! Ready to run any Python script."

print(greet("Prabhat"))
for i in range(1, 6):
    print(f"Square of {i} = {i ** 2}")
`;

const QUICK_TEMPLATES: ExerciseOption[] = [
  {
    label: 'General Python Scratchpad',
    code: DEFAULT_PLAYGROUND_CODE,
  },
  {
    label: 'Blank Canvas',
    code: '',
  },
  {
    label: 'NumPy Matrix & Linear Algebra',
    code: `import numpy as np

A = np.array([[2.0, 1.0], [1.0, 3.0]])
b = np.array([5.0, 7.0])
x = np.linalg.solve(A, b)
print("Solution x:", x)
print("Verification A @ x:", A @ x)
`,
  },
  {
    label: 'Pandas DataFrame Experiment',
    code: `import pandas as pd

df = pd.DataFrame({
    "model": ["LogisticRegression", "RandomForest", "XGBoost"],
    "val_auc": [0.81, 0.88, 0.91],
    "latency_ms": [1.2, 8.5, 5.1],
})
print(df.sort_values("val_auc", ascending=False))
`,
  },
  {
    label: 'DSA / Algorithm Template (stdin)',
    code: `import sys

# Put sample lines in the "Standard Input (stdin)" box below if using input()
data = sys.stdin.read().strip()
if data:
    nums = list(map(int, data.split()))
    print("Sorted:", sorted(nums), "| Sum:", sum(nums))
else:
    arr = [9, 3, 7, 1, 5]
    print("Default array sorted:", sorted(arr))
`,
  },
];

export const CodingPracticePage: React.FC<Props> = ({ challenges, onRefresh, onNotify }) => {
  const [mode, setMode] = useState<'playground' | 'challenges'>('playground');
  const [scratchpadCode, setScratchpadCode] = useState<string>(() => {
    try {
      return localStorage.getItem(SCRATCHPAD_STORAGE_KEY) ?? DEFAULT_PLAYGROUND_CODE;
    } catch {
      return DEFAULT_PLAYGROUND_CODE;
    }
  });

  const [selectedId, setSelectedId] = useState(challenges[0]?.id || '');
  const [showSolution, setShowSolution] = useState(false);

  const active = challenges.find((c) => c.id === selectedId) || challenges[0];

  const handleSaveScratchpad = (code: string) => {
    setScratchpadCode(code);
    try {
      localStorage.setItem(SCRATCHPAD_STORAGE_KEY, code);
    } catch {
      // ignore storage quota errors
    }
  };

  const handleSaveChallenge = async (code: string, completed?: boolean) => {
    if (!active) return;
    await api.updateCodingPractice(active.id, { user_code: code, completed: completed ?? active.completed });
    onRefresh();
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Code2 className="w-5 h-5 text-indigo-400" /> Universal Python Playground & Compiler
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Write and run any Python script freely in Browser WASM or your local <code className="text-indigo-300">.venv</code> Python interpreter.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMode('playground')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              mode === 'playground'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-indigo-500/40'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Free Python Playground
          </button>
          {challenges.length > 0 && (
            <button
              onClick={() => setMode('challenges')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                mode === 'challenges'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-emerald-500/40'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" /> Practice Problems ({challenges.length})
            </button>
          )}
        </div>
      </div>

      {mode === 'playground' ? (
        <OnlinePythonEditor
          subtopicId="universal_playground"
          subtopicTitle="Universal Python Playground"
          initialCode={scratchpadCode}
          defaultStarterCode={DEFAULT_PLAYGROUND_CODE}
          exercises={QUICK_TEMPLATES}
          onSaveCode={handleSaveScratchpad}
          onNotify={onNotify}
        />
      ) : (
        active && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-2.5">
              {challenges.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => {
                    setSelectedId(ch.id);
                    setShowSolution(false);
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition ${
                    ch.id === active.id
                      ? 'bg-indigo-600/15 border-indigo-500 text-white'
                      : 'bg-white dark:bg-[#131722] border-slate-200 dark:border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-indigo-400">{ch.difficulty}</span>
                    {ch.completed && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                  </div>
                  <div className="font-bold text-sm mt-1">{ch.title}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{ch.phase}</div>
                </button>
              ))}
            </div>

            <div className="lg:col-span-2 space-y-4">
              <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-mono text-indigo-400">{active.phase}</span>
                    <h2 className="text-lg font-extrabold text-white">{active.title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowSolution((s) => !s)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-amber-300 flex items-center gap-1"
                    >
                      {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}{' '}
                      {showSolution ? 'Hide Solution' : 'Reference Solution'}
                    </button>
                    <button
                      onClick={() => {
                        handleSaveChallenge(active.user_code || active.starter_code, !active.completed);
                        onNotify(active.completed ? 'Marked incomplete' : 'Challenge marked solved!');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                        active.completed
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> {active.completed ? 'Solved' : 'Mark Solved'}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900 p-3.5 rounded-xl border border-slate-800">
                  {active.problem}
                </p>

                <OnlinePythonEditor
                  subtopicId={active.id}
                  subtopicTitle={active.title}
                  initialCode={active.user_code || active.starter_code}
                  defaultStarterCode={active.starter_code}
                  exercises={[
                    { label: 'Starter Template', code: active.starter_code },
                    { label: 'Reference Solution', code: active.solution_code },
                  ]}
                  onSaveCode={(c) => handleSaveChallenge(c)}
                  onNotify={onNotify}
                />

                {showSolution && (
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="text-xs font-bold text-emerald-400">Reference Solution</div>
                    <pre className="p-4 rounded-xl bg-slate-950 border border-emerald-500/30 font-mono text-xs text-emerald-200 overflow-x-auto">
                      {active.solution_code}
                    </pre>
                    <p className="text-xs text-slate-300 bg-emerald-950/30 border border-emerald-500/20 p-3 rounded-xl">
                      {active.explanation}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}
    </div>
  );
};