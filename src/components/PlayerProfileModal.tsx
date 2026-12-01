import React from 'react';
import {X} from 'lucide-react';
import {Match, Player, Team} from '../types/football';
import {computePlayerStats, formatRelativeDate} from '../utils/stats';
import {PlayerAvatar, TeamCrest} from './TeamCrest';

interface PlayerProfileModalProps {
  player: Player | null;
  teams: Team[];
  players: Player[];
  matches: Match[];
  onClose: () => void;
}

export const PlayerProfileModal: React.FC<PlayerProfileModalProps> = ({
  player,
  teams,
  players,
  matches,
  onClose,
}) => {
  if (!player) return null;

  const allStats = computePlayerStats(players, teams, matches);
  const summary = allStats.find((s) => s.player.id === player.id);
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const team = teamMap.get(player.teamId);

  const playerEvents = matches
    .flatMap((m) =>
      m.events
        .filter((ev) => ev.playerId === player.id || ev.assistPlayerId === player.id)
        .map((ev) => ({match: m, ev})),
    )
    .sort((a, b) => b.ev.createdAt - a.ev.createdAt);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="player-profile-name"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#0C2117] text-slate-900 dark:text-slate-100 rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-emerald-800 rounded-full mx-auto mt-3" />

        {/* Header Banner */}
        <div className="relative p-6 bg-[#072617] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <PlayerAvatar player={player} team={team} size="xl" />
            <div className="min-w-0">
              <h2
                id="player-profile-name"
                className="font-display text-2xl sm:text-3xl font-extrabold truncate"
              >
                {player.name}
              </h2>
              <div className="flex items-center gap-2 text-xs text-emerald-200/85 mt-1">
                {team && <TeamCrest team={team} size="xs" />}
                <span className="truncate">{team?.name ?? 'Free Agent'}</span>
                <span aria-hidden="true">·</span>
                <span>{player.position}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular font-bold">#{player.jerseyNumber}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center bg-white/10 hover:bg-white/20 text-white shrink-0"
            aria-label="Close player profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Key Career Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums">
                {summary?.matchesPlayed ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Matches</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                {summary?.goals ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Goals</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums">
                {summary?.assists ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Assists</p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                {summary?.yellowCards ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Yellow Cards</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums text-red-600 dark:text-red-400">
                {summary?.redCards ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Red Cards</p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15 text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                {summary?.winRate ?? 0}%
              </p>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">Win Rate</p>
            </div>
          </div>

          {player.position === 'Goalkeeper' && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-700/20 flex items-center justify-between text-sm">
              <span className="font-semibold">Goalkeeper Clean Sheets</span>
              <span className="font-display text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                {summary?.cleanSheets ?? 0}
              </span>
            </div>
          )}

          {/* Career Activity */}
          <div>
            <h3 className="font-display text-lg font-bold mb-2">Recent Highlights</h3>
            {playerEvents.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-emerald-200/70 py-3">
                No goals, assists, or cards logged for {player.name} yet.
              </p>
            ) : (
              <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10 border border-emerald-950/10 dark:border-emerald-400/15 rounded-xl overflow-hidden">
                {playerEvents.slice(0, 8).map(({match, ev}) => {
                  const tA = teamMap.get(match.teamAId);
                  const tB = teamMap.get(match.teamBId);
                  const isAssist = ev.type === 'goal' && ev.assistPlayerId === player.id;

                  return (
                    <li
                      key={ev.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {ev.minute}&apos;{' '}
                          {ev.type === 'goal'
                            ? isAssist
                              ? 'Assist'
                              : 'Goal Scored'
                            : ev.type === 'yellow_card'
                              ? 'Yellow Card'
                              : 'Red Card'}
                        </p>
                        <p className="text-slate-500 dark:text-emerald-200/65 truncate">
                          {tA?.shortName} {match.scoreA} – {match.scoreB} {tB?.shortName}
                        </p>
                      </div>
                      <span className="text-slate-400 shrink-0">
                        {formatRelativeDate(match.endedAt ?? match.createdAt)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
