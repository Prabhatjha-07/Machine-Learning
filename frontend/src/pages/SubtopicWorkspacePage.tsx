import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  RotateCcw,
  Save,
  HelpCircle,
  Link2,
  Code2,
  BookOpen,
  Youtube,
  ExternalLink,
  FileText,
  CheckSquare,
  Layers,
} from 'lucide-react';
import { api } from '../api/client';
import { SubtopicDetail } from '../types/roadmap';
import { OnlinePythonEditor } from '../components/OnlinePythonEditor';

interface Props {
  subtopic: SubtopicDetail;
  onSelectSubtopic: (id: string) => void;
  onBackToRoadmap: () => void;
  onRefresh: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

const STATUS_OPTIONS = ['Not Started', 'In Progress', 'Completed', 'Needs Revision'] as const;

export const SubtopicWorkspacePage: React.FC<Props> = ({
  subtopic,
  onSelectSubtopic,
  onBackToRoadmap,
  onRefresh,
  onNotify,
}) => {
  const safeProgress = subtopic?.progress ?? {
    status: 'Not Started',
    bookmarked: false,
    notes: '',
    saved_code: subtopic?.code_examples ?? '',
    time_spent_seconds: 0,
    revised_count: 0,
    completed_at: null,
  };

  const subAny = subtopic as any;
  const priorityTier: number = subAny?.priority_tier ?? 1;
  const estimatedHours: number = subAny?.estimated_hours ?? 3.0;
  const difficultyLevel: string = subAny?.difficulty_level ?? 'Beginner';
  const completionCriteria: string[] = Array.isArray(subAny?.completion_criteria)
    ? subAny.completion_criteria
    : [];
  const prerequisiteDetails: { id: string; title: string }[] = Array.isArray(
    subAny?.prerequisite_details
  )
    ? subAny.prerequisite_details
    : [];

  const interviewQuestions = Array.isArray(subtopic?.interview_questions)
    ? subtopic.interview_questions
    : [];

  const relatedDetails = Array.isArray(subAny?.related_details)
    ? subAny.related_details
    : [];

  const starterCode =
    typeof subtopic?.code_examples === 'string' ? subtopic.code_examples : '';

  const youtubeUrl =
    typeof subAny?.youtube_url === 'string'
      ? subAny.youtube_url.trim()
      : '';
  const youtubeTitle =
    typeof subAny?.youtube_title === 'string' && subAny.youtube_title.trim()
      ? subAny.youtube_title.trim()
      : `${subtopic?.title || 'Topic'} — Video Guide`;

  const docsUrl =
    typeof subAny?.docs_url === 'string'
      ? subAny.docs_url.trim()
      : '';
  const docsTitle =
    typeof subAny?.docs_title === 'string' && subAny.docs_title.trim()
      ? subAny.docs_title.trim()
      : 'Official Documentation';

  const [status, setStatus] = useState<string>(safeProgress.status || 'Not Started');
  const [bookmarked, setBookmarked] = useState<boolean>(Boolean(safeProgress.bookmarked));
  const [notes, setNotes] = useState<string>(safeProgress.notes || '');
  const [savingMeta, setSavingMeta] = useState(false);

  useEffect(() => {
    const p = subtopic?.progress;
    setStatus(p?.status || 'Not Started');
    setBookmarked(Boolean(p?.bookmarked));
    setNotes(p?.notes || '');
  }, [subtopic]);

  const handleStatusUpdate = async (nextStatus: string) => {
    try {
      setStatus(nextStatus);
      await api.updateSubtopicProgress(subtopic.id, { status: nextStatus });
      onNotify(`Status updated to "${nextStatus}"`);
      await onRefresh();
    } catch {
      onNotify('Failed to update status');
    }
  };

  const handleBookmarkToggle = async () => {
    try {
      const nextBookmarked = !bookmarked;
      setBookmarked(nextBookmarked);
      await api.updateSubtopicProgress(subtopic.id, { bookmarked: nextBookmarked });
      onNotify(nextBookmarked ? 'Added to Revision Bookmarks' : 'Removed from Bookmarks');
      await onRefresh();
    } catch {
      onNotify('Failed to update bookmark');
    }
  };

  const handleSaveNotes = async () => {
    try {
      setSavingMeta(true);
      await api.updateSubtopicProgress(subtopic.id, { notes });
      onNotify('Notes saved');
      await onRefresh();
    } catch {
      onNotify('Failed to save notes');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSaveCode = async (updatedCode: string) => {
    await api.updateSubtopicProgress(subtopic.id, { saved_code: updatedCode });
    await onRefresh();
  };

  const handleMarkRevised = async () => {
    try {
      await api.updateSubtopicProgress(subtopic.id, { mark_revised: true });
      setStatus('Completed');
      onNotify('Marked as Revised & Completed');
      await onRefresh();
    } catch {
      onNotify('Failed to mark revised');
    }
  };

  const isReactSubtopic =
    typeof subtopic?.id === 'string' && subtopic.id.startsWith('react-');

  const tierLabel =
    priorityTier === 1
      ? 'Tier 1 • Core Employability'
      : priorityTier === 2
      ? 'Tier 2 • Secondary Differentiation'
      : 'Tier 3 • Optional Stretch';

  const tierStyle =
    priorityTier === 1
      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
      : priorityTier === 2
      ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300'
      : 'bg-amber-500/15 border-amber-500/30 text-amber-300';

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBackToRoadmap}
          className="px-3.5 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Roadmap
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleBookmarkToggle}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
              bookmarked
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'border-slate-700 text-slate-300 hover:border-amber-400/50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" /> {bookmarked ? 'Bookmarked' : 'Bookmark'}
          </button>

          <button
            onClick={handleMarkRevised}
            className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Mark Revised
          </button>

          <select
            value={status}
            onChange={(e) => handleStatusUpdate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-100"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-indigo-400">
            <span>Phase {subtopic.phase_number ?? 1}: {subtopic.phase_title ?? ''}</span>
            <span>•</span>
            <span>{subtopic.stage_title ?? ''}</span>
            <span>•</span>
            <span>{subtopic.topic_title ?? ''}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${tierStyle}`}>
              <Layers className="w-3 h-3" /> {tierLabel}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200 text-[11px] font-mono">
              Est. {estimatedHours}h • {difficultyLevel}
            </span>
          </div>
        </div>

        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          {subtopic.title}
        </h1>

        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {subtopic.explanation || ''}
        </p>

        {completionCriteria.length > 0 && (
          <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/25 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <CheckSquare className="w-3.5 h-3.5" /> Mastery & Completion Criteria
            </div>
            <ul className="space-y-1.5 text-xs text-slate-200 list-disc list-inside">
              {completionCriteria.map((crit, i) => (
                <li key={i}>{crit}</li>
              ))}
            </ul>
          </div>
        )}

        {prerequisiteDetails.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-400">Prerequisites:</span>
            {prerequisiteDetails.map((pre) => (
              <button
                key={pre.id}
                onClick={() => onSelectSubtopic(pre.id)}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-300 font-medium transition"
              >
                {pre.title}
              </button>
            ))}
          </div>
        )}

        {(youtubeUrl || docsUrl) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {youtubeUrl && (
              <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Youtube className="w-5 h-5 text-rose-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                      Topic Video
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                      {youtubeTitle}
                    </div>
                  </div>
                </div>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition"
                >
                  Open YouTube <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {docsUrl && (
              <div className="p-4 rounded-xl bg-sky-950/20 border border-sky-500/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-5 h-5 text-sky-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      Documentation
                    </div>
                    <div className="text-xs sm:text-sm font-medium text-slate-100 truncate">
                      {docsTitle}
                    </div>
                  </div>
                </div>
                <a
                  href={docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition"
                >
                  Read Docs <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono">
          <span className="flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-indigo-400" />
            Time Spent: {Math.round((safeProgress.time_spent_seconds || 0) / 60)} min
          </span>
          <span className="flex items-center gap-1">
            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
            Revisions: {safeProgress.revised_count || 0}
          </span>
        </div>
      </div>

      {!isReactSubtopic ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
            <Code2 className="w-4 h-4 text-emerald-400" /> Interactive Code & Visualizer
          </div>
          <OnlinePythonEditor
            subtopicId={subtopic.id}
            subtopicTitle={subtopic.title}
            initialCode={safeProgress.saved_code || starterCode}
            defaultStarterCode={starterCode}
            onSaveCode={handleSaveCode}
            onNotify={onNotify}
          />
        </div>
      ) : (
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2 text-sm font-bold text-cyan-400">
            <Code2 className="w-4 h-4" /> React / TypeScript Code Example
          </div>
          <pre className="p-4 rounded-xl bg-[#0D1117] border border-slate-800 text-xs sm:text-sm font-mono text-slate-100 overflow-x-auto leading-6">
            {safeProgress.saved_code || starterCode}
          </pre>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <BookOpen className="w-4 h-4 text-indigo-400" /> Personal Notes
            </div>
            <button
              onClick={handleSaveNotes}
              disabled={savingMeta}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Save className="w-3.5 h-3.5" /> {savingMeta ? 'Saving...' : 'Save Notes'}
            </button>
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={6}
            placeholder="Write key takeaways, edge cases, or interview reminders..."
            className="w-full p-3 rounded-xl bg-[#0D1117] border border-slate-800 text-xs sm:text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="space-y-6">
          <div className="p-5 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <HelpCircle className="w-4 h-4 text-amber-400" /> Interview Questions
            </div>
            {interviewQuestions.length === 0 ? (
              <p className="text-xs text-slate-400">No interview questions listed for this subtopic.</p>
            ) : (
              <ul className="space-y-2 list-disc list-inside text-xs sm:text-sm text-slate-300">
                {interviewQuestions.map((q, idx) => (
                  <li key={idx}>{String(q)}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-[#111622] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
              <Link2 className="w-4 h-4 text-cyan-400" /> Related Subtopics
            </div>
            {relatedDetails.length === 0 ? (
              <p className="text-xs text-slate-400">No related subtopics linked.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {relatedDetails.map((rel: { id: string; title: string }) => (
                  <button
                    key={rel.id}
                    onClick={() => onSelectSubtopic(rel.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-indigo-300 transition"
                  >
                    {rel.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};