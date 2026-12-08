const API_BASE_URL = ((import.meta as any).env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');

const getAuthHeaders = (includeJson = false): Record<string, string> => {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers["Content-Type"] = "application/json";
  }
  const token = typeof window !== "undefined" ? window.localStorage.getItem("ml_journey_auth_token") : null;
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Save,
  Terminal,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Cpu,
  Trash2,
  BookOpen,
  Download,
  CornerDownLeft,
  Eye,
  X,
  SkipBack,
  SkipForward,
  Layers,
  Activity,
} from 'lucide-react';

export interface ExerciseOption {
  label: string;
  code: string;
}

interface Props {
  subtopicId?: string;
  subtopicTitle?: string;
  initialCode: string;
  defaultStarterCode: string;
  exercises?: ExerciseOption[];
  onSaveCode?: (code: string) => Promise<void> | void;
  onNotify: (msg: string) => void;
}

interface TraceStep {
  step: number;
  line: number;
  event: string;
  explanation: string;
  variables: Record<string, { value: string; type: string; changed: boolean }>;
  output: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>');
}

function highlightPythonSyntax(code: string): string {
  const tokenRegex = /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|class|return|if|elif|else|for|while|in|import|from|as|try|except|finally|with|yield|lambda|pass|break|continue|True|False|None|and|or|not|is)\b|\b(print|len|range|enumerate|zip|map|filter|sum|min|max|abs|round|sorted|type|isinstance|int|float|str|list|dict|set|tuple|input)\b|\b(\d+(?:\.\d+)?)\b/gm;

  let result = '';
  let lastIndex = 0;

  for (const match of code.matchAll(tokenRegex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      result += escapeHtml(code.slice(lastIndex, idx));
    }

    const [full, comment, strLit, keyword, builtin, numLit] = match;
    const safe = escapeHtml(full);

    if (comment !== undefined) {
      result += `<span class="text-slate-500 italic">${safe}</span>`;
    } else if (strLit !== undefined) {
      result += `<span class="text-amber-300">${safe}</span>`;
    } else if (keyword !== undefined) {
      result += `<span class="text-indigo-400 font-semibold">${safe}</span>`;
    } else if (builtin !== undefined) {
      result += `<span class="text-cyan-300">${safe}</span>`;
    } else if (numLit !== undefined) {
      result += `<span class="text-emerald-300">${safe}</span>`;
    } else {
      result += safe;
    }

    lastIndex = idx + full.length;
  }

  if (lastIndex < code.length) {
    result += escapeHtml(code.slice(lastIndex));
  }

  return result;
}

function buildTraceHarness(userCode: string, sourceLines: string[]): string {
  const encodedCode = JSON.stringify(userCode);
  const encodedLines = JSON.stringify(sourceLines);

  return `import sys, io, json, builtins, traceback

USER_CODE = ${encodedCode}
SOURCE_LINES = ${encodedLines}
STDIN_LINES = __VIZ_STDIN_LINES__
STEPS = []
MAX_STEPS = 250
_out_buf = io.StringIO()
_prev_vars = {}
_stdin_iter = iter(STDIN_LINES)

def _safe_repr(val):
    try:
        r = repr(val)
        return r if len(r) <= 80 else r[:77] + "..."
    except Exception:
        return "<value>"

def _snapshot_locals(frame_locals):
    snap = {}
    for k, v in frame_locals.items():
        if k.startswith("__"):
            continue
        if callable(v) and getattr(v, "__module__", None) != "builtins":
            continue
        snap[k] = {
            "value": _safe_repr(v),
            "type": type(v).__name__,
        }
    return snap

def _describe_step(lineno, event, current_vars, changed_keys):
    line_txt = SOURCE_LINES[lineno - 1].strip() if 1 <= lineno <= len(SOURCE_LINES) else ""
    if event == "return":
        if "return" in line_txt:
            return f"Returning value from function at line {lineno}: {line_txt}"
        return f"Finished function block at line {lineno}"
    if changed_keys:
        desc_parts = [f"{k} = {current_vars[k]['value']}" for k in changed_keys if k in current_vars]
        if desc_parts:
            return f"Line {lineno} updated: " + ", ".join(desc_parts)
    if line_txt.startswith("for "):
        return f"Looping with header at line {lineno}: {line_txt}"
    if line_txt.startswith("while "):
        return f"Checking while-loop condition at line {lineno}: {line_txt}"
    if line_txt.startswith("if ") or line_txt.startswith("elif "):
        return f"Evaluating condition at line {lineno}: {line_txt}"
    if line_txt.startswith("def "):
        return f"Defined function at line {lineno}: {line_txt}"
    if "print(" in line_txt:
        return f"Executing print statement at line {lineno}"
    return f"Executing line {lineno}: {line_txt}"

class _TraceWriter:
    def write(self, s):
        if s:
            _out_buf.write(s)
        return len(s)
    def flush(self):
        pass

def _traced_input(prompt=""):
    if prompt:
        _out_buf.write(str(prompt))
    try:
        val = next(_stdin_iter)
    except StopIteration:
        val = "5"
    _out_buf.write(str(val) + "\\n")
    return str(val)

def _tracer(frame, event, arg):
    if len(STEPS) >= MAX_STEPS:
        return None
    if frame.f_code.co_filename != "<visual_code>":
        return _tracer
    if event not in ("line", "return"):
        return _tracer

    lineno = frame.f_lineno
    cur_vars = _snapshot_locals(frame.f_locals)
    changed_keys = [
        k for k, info in cur_vars.items()
        if k not in _prev_vars or _prev_vars[k]["value"] != info["value"]
    ]

    formatted_vars = {}
    for k, info in cur_vars.items():
        formatted_vars[k] = {
            "value": info["value"],
            "type": info["type"],
            "changed": k in changed_keys,
        }

    STEPS.append({
        "step": len(STEPS) + 1,
        "line": lineno,
        "event": event,
        "explanation": _describe_step(lineno, event, cur_vars, changed_keys),
        "variables": formatted_vars,
        "output": _out_buf.getvalue(),
    })

    _prev_vars.clear()
    _prev_vars.update(cur_vars)
    return _tracer

_old_stdout = sys.stdout
_old_input = builtins.input
_old_trace = sys.gettrace()
sys.stdout = _TraceWriter()
builtins.input = _traced_input
sys.settrace(_tracer)
_err_text = ""

try:
    exec(compile(USER_CODE, "<visual_code>", "exec"), {})
except Exception:
    _err_text = traceback.format_exc()
finally:
    sys.settrace(_old_trace)
    builtins.input = _old_input
    sys.stdout = _old_stdout

print("__VISUALIZER_JSON_START__")
print(json.dumps({"steps": STEPS, "error": _err_text, "truncated": len(STEPS) >= MAX_STEPS}))
print("__VISUALIZER_JSON_END__")
`;
}

export const OnlinePythonEditor: React.FC<Props> = ({
  subtopicId,
  subtopicTitle,
  initialCode,
  defaultStarterCode,
  exercises = [],
  onSaveCode,
  onNotify,
}) => {
  const [code, setCode] = useState(initialCode);
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [terminalInput, setTerminalInput] = useState('');
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [execMs, setExecMs] = useState<number | null>(null);
  const [selectedExerciseIdx, setSelectedExerciseIdx] = useState<number>(0);

  const [vizOpen, setVizOpen] = useState(false);
  const [vizLoading, setVizLoading] = useState(false);
  const [vizError, setVizError] = useState('');
  const [vizSteps, setVizSteps] = useState<TraceStep[]>([]);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepDelayMs, setStepDelayMs] = useState(900);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const promptInputRef = useRef<HTMLInputElement>(null);
  const pollTimerRef = useRef<number | null>(null);
  const runStartRef = useRef<number>(0);

  const clearPoll = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  useEffect(() => {
    setCode(initialCode);
    setStdout('');
    setStderr('');
    setExecMs(null);
    setSelectedExerciseIdx(0);
    setVizOpen(false);
    setVizSteps([]);
    setActiveStepIdx(0);
    setIsPlaying(false);
  }, [subtopicId, initialCode]);

  useEffect(() => {
    if (running && sessionId) {
      promptInputRef.current?.focus();
    }
  }, [running, sessionId, stdout]);

  useEffect(() => {
    return () => clearPoll();
  }, []);

  useEffect(() => {
    if (!isPlaying || vizSteps.length === 0) return;
    if (activeStepIdx >= vizSteps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveStepIdx((idx) => Math.min(idx + 1, vizSteps.length - 1));
    }, stepDelayMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, activeStepIdx, vizSteps.length, stepDelayMs]);

  const handleScroll = () => {
    if (textareaRef.current && preRef.current) {
      preRef.current.scrollTop = textareaRef.current.scrollTop;
      preRef.current.scrollLeft = textareaRef.current.scrollLeft;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRunCode();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const updated = code.substring(0, start) + '    ' + code.substring(end);
      setCode(updated);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const handleRunCode = async () => {
    if (running) return;
    clearPoll();
    setRunning(true);
    setStdout('');
    setStderr('');
    setExecMs(null);
    runStartRef.current = performance.now();

    try {
      const startRes = await fetch(`${API_BASE_URL}/api/terminal/start`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ code }),
      });
      if (!startRes.ok) {
        throw new Error(`HTTP ${startRes.status}`);
      }
      const { session_id } = await startRes.json();
      setSessionId(session_id);

      pollTimerRef.current = window.setInterval(async () => {
        try {
          const pollRes = await fetch(`${API_BASE_URL}/api/terminal/poll/${session_id}`, { headers: getAuthHeaders(false) });
          if (!pollRes.ok) { throw new Error(`Poll HTTP ${pollRes.status}`); }
          const data = await pollRes.json();
          if (data.output) {
            setStdout((prev) => prev + data.output);
          }
          if (data.done) {
            clearPoll();
            setSessionId(null);
            setRunning(false);
            setExecMs(Math.round((performance.now() - runStartRef.current) * 10) / 10);
          }
        } catch (err: any) {
          setStderr((prev) => prev || `Terminal polling stopped: ${err?.message || 'Unknown error'}`);
          clearPoll();
          setSessionId(null);
          setRunning(false);
        }
      }, 120);
    } catch (err: any) {
      setStderr(`Unable to start interactive terminal: ${err?.message || 'Check backend on port 8000'}`);
      setRunning(false);
    }
  };

  const handleVisualizeCode = async () => {
    if (!code.trim()) {
      onNotify('Write some Python code in the editor first');
      return;
    }

    const inputMatches = [...code.matchAll(/\binput\s*\(([^)]*)\)/g)];
    const collectedInputs: string[] = [];
    for (let i = 0; i < inputMatches.length; i++) {
      const label = (inputMatches[i][1] || '').toLowerCase();
      if (label.includes('choice')) {
        collectedInputs.push(i === 0 ? '2' : '5');
      } else if (label.includes('first') || label.includes('num1')) {
        collectedInputs.push('23');
      } else if (label.includes('second') || label.includes('num2')) {
        collectedInputs.push('23');
      } else {
        collectedInputs.push('10');
      }
    }
    collectedInputs.push('5', '0', '0');

    setVizOpen(true);
    setVizLoading(true);
    setVizError('');
    setVizSteps([]);
    setActiveStepIdx(0);
    setIsPlaying(false);

    try {
      const sourceLines = code.split('\n');
      const harness = buildTraceHarness(code, sourceLines).replace(
        '__VIZ_STDIN_LINES__',
        JSON.stringify(collectedInputs)
      );

      const execRes = await fetch(`${API_BASE_URL}/api/execute-python`, {
        method: 'POST',
        headers: getAuthHeaders(true),
        body: JSON.stringify({ code: harness, stdin_input: '' }),
      });

      if (!execRes.ok) {
        throw new Error(`HTTP ${execRes.status} from /api/execute-python`);
      }

      const res = await execRes.json();
      const rawOut = res.stdout || '';
      const startMarker = '__VISUALIZER_JSON_START__';
      const endMarker = '__VISUALIZER_JSON_END__';
      const sIdx = rawOut.indexOf(startMarker);
      const eIdx = rawOut.indexOf(endMarker);

      if (sIdx === -1 || eIdx === -1) {
        setVizError(res.stderr || rawOut || 'Could not trace code execution.');
        return;
      }

      const jsonText = rawOut.slice(sIdx + startMarker.length, eIdx).trim();
      const parsed = JSON.parse(jsonText);

      if (parsed.error) {
        setVizError(parsed.error);
      }

      const steps: TraceStep[] = Array.isArray(parsed.steps) ? parsed.steps : [];
      if (steps.length === 0) {
        setVizError(parsed.error || 'No executable lines traced.');
        return;
      }

      setVizSteps(steps);
      setActiveStepIdx(0);
      setIsPlaying(true);
    } catch (err: any) {
      setVizError(err?.message || 'Failed to generate step-by-step visualization.');
    } finally {
      setVizLoading(false);
    }
  };

  const handleSendLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionId) return;
    const line = terminalInput;
    setStdout((prev) => prev + line + '\n');
    setTerminalInput('');
    await fetch(`${API_BASE_URL}/api/terminal/input`, {
      method: 'POST',
      headers: getAuthHeaders(true),
      body: JSON.stringify({ session_id: sessionId, line }),
    });
  };

  const handleStop = () => {
    clearPoll();
    setSessionId(null);
    setRunning(false);
    setStdout((prev) => prev + '\n[Stopped]\n');
  };

  const handleClearEditor = () => {
    setCode('');
    setStdout('');
    setStderr('');
    setExecMs(null);
    setVizSteps([]);
    setIsPlaying(false);
    textareaRef.current?.focus();
  };

  const handleReset = () => {
    setCode(defaultStarterCode);
    setStdout('');
    setStderr('');
    setExecMs(null);
    setVizSteps([]);
    setIsPlaying(false);
    onNotify('Editor reset to template');
  };

  const handleDownloadPy = () => {
    const blob = new Blob([code], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(subtopicId || 'script').replace(/[^a-z0-9_-]/gi, '_')}.py`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Downloaded .py file');
  };

  const handleSave = async () => {
    if (!onSaveCode) return;
    setSaving(true);
    try {
      await onSaveCode(code);
      onNotify(subtopicTitle ? `Saved code for "${subtopicTitle}"` : 'Code saved');
    } finally {
      setSaving(false);
    }
  };

  const sourceLines = code.split('\n');
  const lineCount = Math.max(12, sourceLines.length);
  const currentStep = vizSteps[activeStepIdx] || null;
  const activeLine = vizOpen && currentStep ? currentStep.line : null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#0D1117] border border-slate-800 overflow-hidden shadow-xl">
        <div className="px-4 py-3 bg-[#161B22] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500/80" />
              <span className="w-3 h-3 rounded-full bg-amber-500/80" />
              <span className="w-3 h-3 rounded-full bg-emerald-500/80" />
            </div>
            <span className="text-xs font-mono font-bold text-slate-200 flex items-center gap-1.5 ml-1">
              <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Universal Python Terminal
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {exercises.length > 0 && (
              <div className="flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                <select
                  value={selectedExerciseIdx}
                  onChange={(e) => {
                    const idx = Number(e.target.value);
                    setSelectedExerciseIdx(idx);
                    if (exercises[idx]) {
                      setCode(exercises[idx].code);
                      setStdout('');
                      setStderr('');
                      setVizSteps([]);
                      setIsPlaying(false);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 max-w-[220px]"
                >
                  {exercises.map((ex, i) => (
                    <option key={i} value={i}>{ex.label}</option>
                  ))}
                </select>
              </div>
            )}

            <button onClick={handleClearEditor} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition">
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>

            <button onClick={handleReset} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 transition">
              <RotateCcw className="w-3.5 h-3.5" /> Template
            </button>

            <button onClick={handleDownloadPy} className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 transition">
              <Download className="w-3.5 h-3.5" /> .py
            </button>

            {onSaveCode && (
              <button onClick={handleSave} disabled={saving} className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold flex items-center gap-1.5 transition">
                <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save'}
              </button>
            )}

            <button
              onClick={handleVisualizeCode}
              disabled={vizLoading}
              className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
            >
              <Eye className="w-3.5 h-3.5" /> {vizLoading ? 'Tracing...' : 'Visualize'}
            </button>

            {running ? (
              <button onClick={handleStop} className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition">
                Stop
              </button>
            ) : (
              <button onClick={handleRunCode} className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition">
                <Play className="w-3.5 h-3.5 fill-current" /> Run (Ctrl+Enter)
              </button>
            )}
          </div>
        </div>

        <div className="relative flex min-h-[280px] max-h-[460px] bg-[#0D1117] font-mono text-xs sm:text-sm">
          <div className="select-none py-4 px-2 text-right text-slate-600 bg-[#090C10] border-r border-slate-800/80 leading-6">
            {Array.from({ length: lineCount }, (_, i) => {
              const lineNum = i + 1;
              const isCurrent = activeLine === lineNum;
              return (
                <div
                  key={i}
                  className={`px-1.5 rounded ${
                    isCurrent
                      ? 'bg-purple-500/30 text-purple-200 font-bold'
                      : ''
                  }`}
                >
                  {lineNum}
                </div>
              );
            })}
          </div>
          <div className="relative flex-1 overflow-hidden">
            {activeLine !== null && (
              <div
                style={{ top: `${16 + (activeLine - 1) * 24}px`, height: '24px' }}
                className="pointer-events-none absolute left-0 right-0 bg-purple-500/15 border-l-2 border-purple-400 transition-all duration-200"
              />
            )}
            <pre
              ref={preRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-0 p-4 font-mono text-xs sm:text-sm leading-6 text-slate-100 whitespace-pre overflow-hidden"
              dangerouslySetInnerHTML={{ __html: highlightPythonSyntax(code) + '\n' }}
            />
            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onScroll={handleScroll}
              onKeyDown={handleKeyDown}
              placeholder="# Write any Python code here, then click Run or Visualize..."
              spellCheck={false}
              className="relative w-full h-full min-h-[280px] p-4 bg-transparent text-transparent caret-emerald-400 font-mono text-xs sm:text-sm leading-6 resize-y focus:outline-none whitespace-pre overflow-auto selection:bg-indigo-500/35 placeholder:text-slate-600"
            />
          </div>
        </div>

        <div className="border-t border-slate-800 bg-[#090C10] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" /> Terminal Output
              {execMs !== null && <span className="ml-2 px-2 py-0.5 rounded bg-slate-800 text-emerald-400 font-normal">{execMs} ms</span>}
            </span>
            {(stdout || stderr) && (
              <button onClick={() => { setStdout(''); setStderr(''); setExecMs(null); }} className="text-[11px] text-slate-500 hover:text-slate-300 flex items-center gap-1">
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          <div className="min-h-[150px] max-h-[280px] overflow-y-auto p-3.5 rounded-xl bg-[#0D1117] border border-slate-800 font-mono text-xs sm:text-sm space-y-2">
            {!stdout && !stderr && !running && (
              <span className="text-slate-500 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> Click "Run" for live terminal output or "Visualize" to animate step-by-step execution.
              </span>
            )}

            {stdout && (
              <pre className="text-slate-100 whitespace-pre-wrap leading-6 inline">{stdout}</pre>
            )}

            {running && sessionId && (
              <form onSubmit={handleSendLine} className="inline-flex items-center gap-2 align-baseline">
                <input
                  ref={promptInputRef}
                  type="text"
                  value={terminalInput}
                  onChange={(e) => setTerminalInput(e.target.value)}
                  placeholder="Type choice/input & Enter..."
                  className="px-2.5 py-0.5 rounded bg-indigo-950/70 border border-indigo-400 text-emerald-300 font-mono text-xs sm:text-sm focus:outline-none min-w-[180px]"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
                >
                  Enter <CornerDownLeft className="w-3 h-3" />
                </button>
              </form>
            )}

            {stderr && (
              <div>
                <div className="text-[10px] uppercase tracking-wider text-rose-400 mb-0.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> Error / Traceback
                </div>
                <pre className="text-rose-300 whitespace-pre-wrap text-xs">{stderr}</pre>
              </div>
            )}

            {!running && (stdout || stderr) && (
              <div className="pt-1 text-[11px] text-emerald-500/80 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Process finished
              </div>
            )}
          </div>
        </div>
      </div>

      {vizOpen && (
        <div className="rounded-2xl bg-[#111622] border border-purple-500/40 overflow-hidden shadow-2xl">
          <div className="px-4 py-3 bg-purple-950/40 border-b border-purple-500/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-purple-300" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-200">
                Step-by-Step Animated Visualizer
              </span>
              {vizSteps.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-[11px] font-mono text-purple-200">
                  Step {activeStepIdx + 1} / {vizSteps.length} • Line {currentStep?.line}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStepIdx(0);
                }}
                disabled={vizSteps.length === 0}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-200 border border-slate-700"
                title="First Step"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStepIdx((i) => Math.max(0, i - 1));
                }}
                disabled={vizSteps.length === 0 || activeStepIdx === 0}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700"
              >
                Prev
              </button>

              <button
                onClick={() => {
                  if (vizSteps.length === 0) return;
                  if (!isPlaying && activeStepIdx >= vizSteps.length - 1) {
                    setActiveStepIdx(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                disabled={vizSteps.length === 0}
                className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? 'Pause' : 'Animate'}
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setActiveStepIdx((i) => Math.min(vizSteps.length - 1, i + 1));
                }}
                disabled={vizSteps.length === 0 || activeStepIdx >= vizSteps.length - 1}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1"
              >
                Next <SkipForward className="w-3.5 h-3.5" />
              </button>

              <select
                value={stepDelayMs}
                onChange={(e) => setStepDelayMs(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
                title="Animation Speed"
              >
                <option value={1500}>Slow (1.5s)</option>
                <option value={900}>Normal (0.9s)</option>
                <option value={450}>Fast (0.45s)</option>
              </select>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setVizOpen(false);
                }}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700"
                title="Close Visualizer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {vizLoading && (
            <div className="p-8 text-center text-xs text-purple-300 animate-pulse">
              Tracing code line-by-line and preparing step animation...
            </div>
          )}

          {!vizLoading && vizError && (
            <div className="p-4 m-4 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs font-mono text-rose-200 whitespace-pre-wrap">
              {vizError}
            </div>
          )}

          {!vizLoading && currentStep && (
            <div className="p-4 space-y-4">
              <div className="space-y-1.5">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, vizSteps.length - 1)}
                  value={activeStepIdx}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setActiveStepIdx(Number(e.target.value));
                  }}
                  className="w-full accent-purple-500 cursor-pointer"
                />
                <div className="p-3.5 rounded-xl bg-purple-950/30 border border-purple-500/30 text-xs sm:text-sm text-purple-100 font-medium transition-all duration-200">
                  {currentStep.explanation}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-xl bg-[#090C10] border border-slate-800 p-3 space-y-1 font-mono text-xs max-h-64 overflow-y-auto">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Code Execution Pointer
                  </div>
                  {sourceLines.map((ln, idx) => {
                    const lineNo = idx + 1;
                    const active = lineNo === currentStep.line;
                    return (
                      <div
                        key={lineNo}
                        className={`px-2 py-0.5 rounded flex items-start gap-2 transition-all duration-150 ${
                          active
                            ? 'bg-purple-600/30 border-l-2 border-purple-400 text-white font-semibold'
                            : 'text-slate-400'
                        }`}
                      >
                        <span className="w-5 text-right text-slate-500 select-none shrink-0">{lineNo}</span>
                        <span className="whitespace-pre">{ln || ' '}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-[#090C10] border border-slate-800 p-3 space-y-2 max-h-64 overflow-y-auto">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Variables in Memory
                  </div>
                  {Object.keys(currentStep.variables).length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center">No local variables yet at this step.</div>
                  ) : (
                    <div className="space-y-2">
                      {Object.entries(currentStep.variables).map(([name, info]) => (
                        <div
                          key={name}
                          className={`p-2.5 rounded-lg border font-mono text-xs transition-all duration-200 ${
                            info.changed
                              ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200 shadow-sm'
                              : 'bg-slate-900/80 border-slate-800 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-cyan-300">{name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                              {info.type}
                              {info.changed ? ' • updated' : ''}
                            </span>
                          </div>
                          <div className="mt-1 text-slate-100 break-all">{info.value}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-[#090C10] border border-slate-800 p-3 space-y-2 max-h-64 overflow-y-auto">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5" /> Output at Step {activeStepIdx + 1}
                  </div>
                  <pre className="font-mono text-xs text-slate-200 whitespace-pre-wrap">
                    {currentStep.output || '(no console output yet)'}
                  </pre>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

