import React, { useState, useEffect } from 'react';
import { RotateCcw, Bookmark, CheckCircle2, ArrowUpRight, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { RevisionItem } from '../types/roadmap';

interface Props { onSelectSubtopic: (id: string) => void; onNotify: (msg: string) => void; onRefreshDashboard: () => void; }

export const RevisionNotesPage: React.FC<Props> = ({ onSelectSubtopic, onNotify, onRefreshDashboard }) => {
  const [items, setItems] = useState<RevisionItem[]>([]);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  const loadItems = async () => { setItems(await api.getRevision()); };
  useEffect(() => { loadItems(); }, []);

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold">Revision Queue, Bookmarks & Active Recall</h1><p className="text-sm text-slate-500">Review subtopics flagged as "Needs Revision" or Bookmarked, inspect your notes, and practice interview recall.</p></div>
      {items.length > 0 && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-600/10 to-indigo-600/10 border border-indigo-500/30 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> Recall Flashcard ({(flashcardIndex % items.length) + 1} / {items.length})</span>
            <button onClick={() => { setFlashcardIndex((i) => i + 1); setShowAnswer(false); }} className="text-xs font-semibold px-3 py-1 rounded-lg bg-indigo-600 text-white">Next Card →</button>
          </div>
          {(() => {
            const card = items[flashcardIndex % items.length];
            return (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">{card.phase_title} • {card.title}</p>
                <p className="text-base font-bold">{card.interview_questions[0]}</p>
                {showAnswer ? (<div className="p-3.5 rounded-xl bg-white dark:bg-[#121620] text-sm border border-slate-200 dark:border-slate-800">{card.explanation}</div>) : (<button onClick={() => setShowAnswer(true)} className="text-xs font-semibold text-indigo-500 hover:underline">Reveal Concept Summary</button>)}
              </div>
            );
          })()}
        </div>
      )}
      {items.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 text-slate-500 text-sm">No topics currently flagged for revision or bookmarked.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.subtopic_id} className="p-5 rounded-2xl bg-white dark:bg-[#121620] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-mono text-indigo-500">{item.phase_title}</span><div className="flex items-center gap-1.5">{item.status === 'Needs Revision' && <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-500 flex items-center gap-1"><RotateCcw className="w-3 h-3" /> Needs Revision</span>}{item.bookmarked && <Bookmark className="w-4 h-4 text-indigo-500 fill-current" />}</div></div>
                <h3 className="text-base font-bold">{item.title}</h3>
                {item.notes && <p className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 text-xs">{item.notes}</p>}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <button onClick={() => onSelectSubtopic(item.subtopic_id)} className="text-xs font-semibold text-indigo-500 hover:underline flex items-center gap-1">Open Subtopic <ArrowUpRight className="w-3.5 h-3.5" /></button>
                <button onClick={async () => { await api.updateSubtopicProgress(item.subtopic_id, { mark_revised: true }); onNotify('Marked as Revised!'); await loadItems(); onRefreshDashboard(); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Mark Revised</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
