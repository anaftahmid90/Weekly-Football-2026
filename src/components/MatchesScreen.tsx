import React, {useState} from 'react';
import {Check, Play, Share2} from 'lucide-react';
import {Match, Player, Team} from '../types/football';
import {
  buildLiveShareUrl,
  formatClock,
  formatRelativeDate,
  getMatchElapsedMs,
} from '../utils/stats';
import {TeamCrest} from './TeamCrest';

interface MatchesScreenProps {
  teams: Team[];
  players: Player[];
  matches: Match[];
  onStartNewMatch: () => void;
  onOpenMatch: (matchId: string) => void;
}

export const MatchesScreen: React.FC<MatchesScreenProps> = ({
  teams,
  players,
  matches,
  onStartNewMatch,
  onOpenMatch,
}) => {
  const [filter, setFilter] = useState<'all' | 'live' | 'completed'>('all');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const teamMap = new Map(teams.map((t) => [t.id, t]));

  const filtered = matches
    .filter((m) => (filter === 'all' ? true : m.status === filter))
    .filter((m) =>
      teamFilter === 'all' ? true : m.teamAId === teamFilter || m.teamBId === teamFilter,
    )
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'live' ? -1 : 1;
      return b.createdAt - a.createdAt;
    });

  const handleCopyShare = async (e: React.MouseEvent, match: Match) => {
    e.stopPropagation();
    const url = buildLiveShareUrl(
      match,
      teamMap.get(match.teamAId),
      teamMap.get(match.teamBId),
      players,
    );
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(match.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === match.id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-5 pb-24 md:pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Matches</h1>
          <p className="text-sm text-slate-500 dark:text-emerald-200/70">
            Live fixtures, recent scores, and match timelines
          </p>
        </div>

        <button
          type="button"
          onClick={onStartNewMatch}
          className="min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Play className="w-4 h-4 fill-current" />
          Start New Match
        </button>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15">
          {(['all', 'live', 'completed'] as const).map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-[#04120B]'
                    : 'text-slate-600 dark:text-emerald-200/75 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All Matches' : tab}
              </button>
            );
          })}
        </div>

        <select
          value={teamFilter}
          onChange={(e) => setTeamFilter(e.target.value)}
          aria-label="Filter matches by team"
          className="min-h-[42px] px-3.5 rounded-xl text-xs font-semibold bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 focus:outline-none focus:ring-2 focus:ring-emerald-600"
        >
          <option value="all">All Teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 text-center space-y-2">
          <p className="text-sm font-semibold">No matches match this filter</p>
          <p className="text-xs text-slate-500 dark:text-emerald-200/70">
            Start a new match or switch your filter above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((match) => {
            const teamA = teamMap.get(match.teamAId);
            const teamB = teamMap.get(match.teamBId);
            const isLive = match.status === 'live';

            return (
              <div
                key={match.id}
                onClick={() => onOpenMatch(match.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenMatch(match.id);
                  }
                }}
                className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                  isLive
                    ? 'bg-[#0A2D1C] text-white border-emerald-400/30 hover:border-emerald-400/60'
                    : 'bg-white dark:bg-[#0C2117] border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-semibold inline-flex items-center gap-1.5 ${
                      isLive ? 'text-emerald-300' : 'text-slate-500 dark:text-emerald-200/70'
                    }`}
                  >
                    {isLive && (
                      <span
                        className={`w-2 h-2 rounded-full ${
                          match.timerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                        }`}
                      />
                    )}
                    {isLive
                      ? `LIVE · ${formatClock(getMatchElapsedMs(match))}`
                      : `Final · ${formatRelativeDate(match.endedAt ?? match.createdAt)}`}
                  </span>
                  <span
                    className={`truncate ${
                      isLive ? 'text-emerald-200/75' : 'text-slate-500 dark:text-emerald-200/65'
                    }`}
                  >
                    {match.title}
                  </span>
                </div>

                <div className="grid grid-cols-3 items-center gap-2">
                  <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                    <TeamCrest team={teamA} size="md" />
                    <span className="text-sm font-bold truncate w-full">
                      {teamA?.name ?? 'Team A'}
                    </span>
                  </div>

                  <div className="text-center font-display text-4xl font-extrabold tabular-nums">
                    {match.scoreA} – {match.scoreB}
                  </div>

                  <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                    <TeamCrest team={teamB} size="md" />
                    <span className="text-sm font-bold truncate w-full">
                      {teamB?.name ?? 'Team B'}
                    </span>
                  </div>
                </div>

                <div
                  className={`pt-3 border-t flex items-center justify-between text-xs ${
                    isLive
                      ? 'border-white/10 text-emerald-200/80'
                      : 'border-emerald-950/10 dark:border-emerald-400/10 text-slate-500 dark:text-emerald-200/70'
                  }`}
                >
                  <span className="truncate">
                    {match.venue} · {match.events.length} events
                  </span>

                  <button
                    type="button"
                    onClick={(e) => handleCopyShare(e, match)}
                    className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1.5 font-semibold shrink-0 transition-colors ${
                      isLive
                        ? 'bg-white/10 hover:bg-white/20 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 dark:bg-[#133223] text-slate-700 dark:text-emerald-100'
                    }`}
                  >
                    {copiedId === match.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5" />
                        Share
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
