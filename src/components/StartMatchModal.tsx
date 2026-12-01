import React, {useState} from 'react';
import {Clock, MapPin, Play, X} from 'lucide-react';
import {Team} from '../types/football';
import {TeamCrest} from './TeamCrest';

interface StartMatchModalProps {
  isOpen: boolean;
  teams: Team[];
  onClose: () => void;
  onCreateMatch: (payload: {
    teamAId: string;
    teamBId: string;
    durationMinutes: number;
    title: string;
    venue: string;
  }) => void;
}

const DURATION_PRESETS = [10, 15, 30, 45, 90];

export const StartMatchModal: React.FC<StartMatchModalProps> = ({
  isOpen,
  teams,
  onClose,
  onCreateMatch,
}) => {
  const [teamAId, setTeamAId] = useState<string>(teams[0]?.id ?? '');
  const [teamBId, setTeamBId] = useState<string>(teams[1]?.id ?? teams[0]?.id ?? '');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [customDuration, setCustomDuration] = useState<string>('');
  const [title, setTitle] = useState<string>('Friendly Match');
  const [venue, setVenue] = useState<string>('Local Turf Pitch');
  const [error, setError] = useState<string>('');

  if (!isOpen) return null;

  const effectiveTeamA = teams.some((t) => t.id === teamAId) ? teamAId : teams[0]?.id ?? '';
  const effectiveTeamB = teams.some((t) => t.id === teamBId)
    ? teamBId
    : teams.find((t) => t.id !== effectiveTeamA)?.id ?? '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTeamA || !effectiveTeamB) {
      setError('Create at least two teams in the Teams tab before starting a match.');
      return;
    }
    if (effectiveTeamA === effectiveTeamB) {
      setError('Select two different teams to start a match.');
      return;
    }
    const finalDuration = customDuration ? Number(customDuration) : durationMinutes;
    if (!Number.isFinite(finalDuration) || finalDuration < 1 || finalDuration > 180) {
      setError('Match duration must be between 1 and 180 minutes.');
      return;
    }
    setError('');
    onCreateMatch({
      teamAId: effectiveTeamA,
      teamBId: effectiveTeamB,
      durationMinutes: Math.round(finalDuration),
      title: title.trim() || 'Local Match',
      venue: venue.trim() || 'Community Pitch',
    });
  };

  const teamA = teams.find((t) => t.id === effectiveTeamA);
  const teamB = teams.find((t) => t.id === effectiveTeamB);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-match-title"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#0C2117] text-slate-900 dark:text-slate-100 rounded-t-3xl sm:rounded-2xl border border-emerald-950/10 dark:border-emerald-400/15 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-emerald-800 rounded-full mx-auto mt-3" />

        <div className="flex items-center justify-between px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15">
          <h2 id="start-match-title" className="font-display text-2xl font-bold tracking-tight">
            New Match Setup
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-emerald-300/70 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-emerald-900/40 transition-colors"
            aria-label="Close new match setup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5 overflow-y-auto">
          {teams.length < 2 ? (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-700/40 text-sm text-amber-900 dark:text-amber-200">
              You need at least 2 teams to kick off a match. Head to the Teams tab to add another squad.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-1.5">
                    Home Team (Team A)
                  </label>
                  <div className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 bg-slate-50 dark:bg-[#07160F]">
                    <TeamCrest team={teamA} size="sm" />
                    <select
                      value={effectiveTeamA}
                      onChange={(e) => {
                        setTeamAId(e.target.value);
                        setError('');
                      }}
                      className="w-full bg-transparent text-sm font-semibold focus:outline-none min-h-[36px]"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id} className="bg-white dark:bg-[#0C2117]">
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-1.5">
                    Away Team (Team B)
                  </label>
                  <div className="flex items-center gap-2.5 p-2 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 bg-slate-50 dark:bg-[#07160F]">
                    <TeamCrest team={teamB} size="sm" />
                    <select
                      value={effectiveTeamB}
                      onChange={(e) => {
                        setTeamBId(e.target.value);
                        setError('');
                      }}
                      className="w-full bg-transparent text-sm font-semibold focus:outline-none min-h-[36px]"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id} className="bg-white dark:bg-[#0C2117]">
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-emerald-200/80">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Match Duration (Minutes)
                  </label>
                  <span className="text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
                    {customDuration ? `${customDuration} min` : `${durationMinutes} min`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {DURATION_PRESETS.map((mins) => {
                    const active = !customDuration && durationMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setDurationMinutes(mins);
                          setCustomDuration('');
                        }}
                        className={`min-h-[44px] rounded-xl text-sm font-mono-tabular font-bold transition-colors border whitespace-nowrap ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-[#04120B] dark:border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#07160F] text-slate-700 dark:text-emerald-100 border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600'
                        }`}
                      >
                        {mins}m
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2.5">
                  <input
                    type="number"
                    min={1}
                    max={180}
                    placeholder="Or enter custom minutes (e.g. 20)"
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-1.5">
                    Match Label
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Sunday 7-a-Side"
                    className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Pitch / Venue
                  </label>
                  <input
                    type="text"
                    value={venue}
                    onChange={(e) => setVenue(e.target.value)}
                    placeholder="e.g. Northside Turf"
                    className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20 hover:bg-slate-100 dark:hover:bg-emerald-900/30 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={teams.length < 2}
              className="flex-2 min-h-[48px] px-6 rounded-xl font-semibold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-40"
            >
              <Play className="w-4 h-4 fill-current" />
              Kick Off Match
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
