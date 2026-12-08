import React from 'react';
import { RotateCcw, Bookmark, CheckCircle2, ArrowRight, HelpCircle } from 'lucide-react';
import { RevisionItem } from '../types/roadmap';
import { api } from '../api/client';

interface Props {
  items: RevisionItem[];
  onSelectSubtopic: (id: string) => void;
  onRefresh: () => void;
  onNotify: (msg: string) => void;
}

export const RevisionHubPage: React.FC<Props> = ({ items, onSelectSubtopic, onRefresh, onNotify }) => {
  const handleMarkRevised = async (item: RevisionItem) => {
    await api.updateSubtopicProgress(item.subtopic_id, { mark_revised: true });
    onNotify(`Marked "${item.title}" as revised & completed!`);
    onRefresh();
  };

  return (
    <div className="space-y-6 pb-14">
      <div className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800">
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <RotateCcw className="w-5 h-5 text-amber-400" /> Spaced Revision & Interview Prep Queue ({items.length})
        </h1>
        <p className="text-xs text-slate-400 mt-1">Subtopics flagged as "Needs Revision" or bookmarked for rapid interview review.</p>
      </div>

      {items.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
          No subtopics currently queued for revision. Bookmark any lesson or mark it "Needs Revision" to practice here.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.subtopic_id} className="p-5 rounded-2xl bg-white dark:bg-[#131722] border border-slate-200 dark:border-slate-800 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-indigo-400">{item.phase_title} • {item.topic_title}</span>
                  <div className="flex items-center gap-1.5">
                    {item.bookmarked && <Bookmark className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-semibold">
                      Revised {item.revised_count}x
                    </span>
                  </div>
                </div>

                <h2 className="text-base font-extrabold text-white">{item.title}</h2>
                <p className="text-xs text-slate-300 line-clamp-3">{item.explanation}</p>

                {item.notes && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                    <span className="text-[10px] font-bold uppercase text-indigo-400 block mb-0.5">Your Notes</span>
                    {item.notes}
                  </div>
                )}

                {item.interview_questions?.length > 0 && (
                  <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/20 space-y-1">
                    <div className="text-[11px] font-bold text-sky-400 flex items-center gap-1">
                      <HelpCircle className="w-3.5 h-3.5" /> Interview Check
                    </div>
                    <p className="text-xs text-slate-300">{item.interview_questions[0]}</p>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleMarkRevised(item)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mark Revised
                </button>
                <button
                  onClick={() => onSelectSubtopic(item.subtopic_id)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1"
                >
                  Open Lesson <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};