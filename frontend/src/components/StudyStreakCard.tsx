import React, { useState, useMemo } from 'react';
import { Rocket, Flame, ChevronLeft, ChevronRight } from 'lucide-react';

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  minutes: number;
  level: number; // 0..4
}

export interface TrackBreakdownItem {
  label: string;
  completed: number;
  total: number;
  colorClass: string;
}

interface StudyStreakCardProps {
  userName: string;
  streakDays: number;
  totalCompleted: number;
  totalItems: number;
  heatmap: HeatmapDay[];
  trackBreakdowns?: TrackBreakdownItem[];
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function formatDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export const StudyStreakCard: React.FC<StudyStreakCardProps> = ({
  userName,
  streakDays,
  totalCompleted,
  totalItems,
  heatmap,
  trackBreakdowns = [],
}) => {
  const today = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState<number>(today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(today.getMonth()); // 0..11

  const activityMap = useMemo(() => {
    const map = new Map<string, HeatmapDay>();
    for (const item of heatmap || []) {
      map.set(item.date, item);
    }
    return map;
  }, [heatmap]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateStr: string | null }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateStr: formatDateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const todayStr = formatDateKey(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const activeDaysCount = useMemo(() => {
    return (heatmap || []).filter((d) => d.minutes > 0 || d.level > 0).length;
  }, [heatmap]);

  const pct = totalItems > 0 ? Math.round((totalCompleted / totalItems) * 100) : 0;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const getLevelTileStyle = (level: number) => {
    if (level >= 4) return 'bg-emerald-500 text-slate-950 font-bold border-emerald-400';
    if (level === 3) return 'bg-emerald-600 text-white font-bold border-emerald-500';
    if (level === 2) return 'bg-emerald-700/80 text-emerald-100 font-semibold border-emerald-600';
    return 'bg-emerald-900/70 text-emerald-200 font-semibold border-emerald-700';
  };

  const firstName = (userName || 'Learner').trim().split(' ')[0];

  return (
    <div className="rounded-2xl bg-[#111418] border border-slate-800/90 p-5 sm:p-6 text-slate-100 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
          <Rocket className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
            Keep pushing, {firstName}!
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mt-0.5">
            Building mastery one subtopic at a time — keep the momentum going!
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800/80" />

      {/* Circular Progress Ring */}
      <div className="flex items-center gap-5">
        <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
          <svg className="w-28 h-28 -rotate-90" viewBox="0 0 104 104">
            <circle
              cx="52"
              cy="52"
              r={radius}
              stroke="currentColor"
              strokeWidth="8"
              fill="transparent"
              className="text-slate-800"
            />
            <circle
              cx="52"
              cy="52"
              r={radius}
              stroke="currentColor"
              strokeWidth="8"
              strokeLinecap="round"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="text-emerald-500 transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-extrabold text-white">{pct}%</span>
            <span className="text-[11px] font-mono text-slate-400">
              {totalCompleted}/{totalItems}
            </span>
          </div>
        </div>

        <div>
          <div className="text-base sm:text-lg font-bold text-white">Total progress</div>
          <div className="text-xs text-slate-400 mt-0.5">across all roadmaps</div>
        </div>
      </div>

      {/* Category Progress Bars */}
      {trackBreakdowns.length > 0 && (
        <div className="space-y-3 pt-1">
          {trackBreakdowns.map((item) => {
            const itemPct =
              item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0;
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${item.colorClass}`}>{item.label}</span>
                  <span className="font-mono text-slate-300">
                    {item.completed}/{item.total}{' '}
                    <span className="text-slate-500">{itemPct}%</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${itemPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="border-t border-slate-800/80" />

      {/* Streak + Month Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              streakDays > 0
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
            }`}
          >
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-white">
              {streakDays} <span className="font-normal text-slate-300">days</span>
            </div>
            <div className="text-[11px] text-slate-400">study streak</div>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#171B22] border border-slate-800 text-xs font-semibold text-slate-200">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Previous month"
            className="p-0.5 text-slate-400 hover:text-white transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[106px] text-center">{monthLabel}</span>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Next month"
            className="p-0.5 text-slate-400 hover:text-white transition"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400 pt-1">
        {WEEKDAYS.map((w, idx) => (
          <div key={idx}>{w}</div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell, idx) => {
          if (!cell.day || !cell.dateStr) {
            return <div key={`empty-${idx}`} className="aspect-square" />;
          }

          const record = activityMap.get(cell.dateStr);
          const hasActivity = Boolean(record && (record.minutes > 0 || record.level > 0));
          const isToday = cell.dateStr === todayStr;
          const isPast = cell.dateStr < todayStr;
          const isCurrentYearAndMonth =
            viewYear === today.getFullYear() && viewMonth === today.getMonth();

          const showMissedEmoji =
            !hasActivity && isCurrentYearAndMonth && (isPast || isToday);

          return (
            <div
              key={cell.dateStr}
              title={
                hasActivity
                  ? `${cell.dateStr}: ${record?.minutes ?? 0} mins studied`
                  : `${cell.dateStr}: No study logged`
              }
              className={`aspect-square rounded-xl flex items-center justify-center text-xs transition select-none ${
                hasActivity
                  ? `border ${getLevelTileStyle(record?.level || 1)}`
                  : showMissedEmoji
                  ? 'bg-[#191D24] border border-slate-800/90 text-base'
                  : 'text-slate-500'
              } ${isToday ? 'ring-2 ring-emerald-400 ring-offset-1 ring-offset-[#111418]' : ''}`}
            >
              {hasActivity ? (
                cell.day
              ) : showMissedEmoji ? (
                <span role="img" aria-label="Missed day">
                  😢
                </span>
              ) : (
                cell.day
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-800/80" />

      {/* Footer Legend */}
      <div className="flex items-center justify-between text-[11px] text-slate-400">
        <div>
          <strong className="text-white">{activeDaysCount}</strong> active days •{' '}
          <strong className="text-white">{totalCompleted}</strong> completed
        </div>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-900/80 inline-block" />
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-700 inline-block" />
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" />
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
};