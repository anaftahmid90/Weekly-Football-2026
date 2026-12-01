import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  Play,
  Trophy,
  Users,
} from 'lucide-react';
import {Match, Player, Team} from '../types/football';
import {
  computePlayerStats,
  computeStandings,
  formatClock,
  formatRelativeDate,
  getMatchElapsedMs,
} from '../utils/stats';
import {PlayerAvatar, TeamCrest} from './TeamCrest';

interface HomeScreenProps {
  teams: Team[];
  players: Player[];
  matches: Match[];
  onStartNewMatch: () => void;
  onOpenMatch: (matchId: string) => void;
  onOpenLeaderboard: () => void;
  onSelectPlayer: (player: Player) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  teams,
  players,
  matches,
  onStartNewMatch,
  onOpenMatch,
  onOpenLeaderboard,
  onSelectPlayer,
}) => {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const liveMatches = matches
    .filter((m) => m.status === 'live')
    .sort((a, b) => b.createdAt - a.createdAt);
  const recentMatches = matches
    .filter((m) => m.status === 'completed')
    .sort((a, b) => (b.endedAt ?? b.createdAt) - (a.endedAt ?? a.createdAt));

  const standings = computeStandings(teams, matches);
  const playerStats = computePlayerStats(players, teams, matches);
  const topScorer = [...playerStats].sort(
    (a, b) => b.goals - a.goals || b.assists - a.assists,
  )[0];
  const totalGoals = matches.reduce((sum, m) => sum + m.scoreA + m.scoreB, 0);

  return (
    <div className="space-y-6 pb-24 md:pb-10">
      {/* Stadium Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#072617] text-white border border-emerald-400/20 shadow-lg">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{
            backgroundImage: `url('/src/assets/images/stadium_hero_turf_1796130884302.jpg')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#04180E]/95 via-[#062416]/85 to-[#062416]/60" />

        <div className="relative p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <p className="text-xs font-semibold tracking-wider text-emerald-300">
              Matchday Command Center
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.02] text-balance">
              Score Every Kick, Card &amp; Clean Sheet Live.
            </h1>
            <p className="text-sm sm:text-base text-emerald-100/80 max-w-lg leading-relaxed">
              Run local friendlies and weekend tournaments with instant pitch-side scoring, live links, and automatic standings.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs sm:text-sm text-emerald-100/80">
              <span>
                <strong className="font-mono-tabular text-white text-base">{matches.length}</strong>{' '}
                Matches
              </span>
              <span aria-hidden="true" className="text-emerald-400/40">
                ·
              </span>
              <span>
                <strong className="font-mono-tabular text-white text-base">{totalGoals}</strong>{' '}
                Goals Logged
              </span>
              <span aria-hidden="true" className="text-emerald-400/40">
                ·
              </span>
              <span>
                <strong className="font-mono-tabular text-white text-base">{teams.length}</strong>{' '}
                Clubs
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onStartNewMatch}
              className="w-full sm:w-auto min-h-[54px] px-7 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-[#04120B] font-bold text-base inline-flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-950/40 transition-transform active:scale-[0.98] whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              Start New Match
            </button>
          </div>
        </div>
      </section>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Live / Ongoing Matches */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                Live &amp; Ongoing Matches
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-emerald-200/70">
                {liveMatches.length} active
              </span>
            </div>

            {liveMatches.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold">No live matches on the pitch right now</p>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/70 mt-0.5">
                    Tap Start New Match to set up Team A vs Team B and start the clock.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onStartNewMatch}
                  className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  New Match
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {liveMatches.map((match) => {
                  const teamA = teamMap.get(match.teamAId);
                  const teamB = teamMap.get(match.teamBId);
                  const elapsed = formatClock(getMatchElapsedMs(match));

                  return (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => onOpenMatch(match.id)}
                      className="w-full text-left p-5 rounded-2xl bg-[#0B301E] text-white border border-emerald-400/25 hover:border-emerald-400/50 transition-all shadow-sm group"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-emerald-200/80 mb-3">
                        <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              match.timerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                            }`}
                          />
                          {match.timerRunning ? 'LIVE' : 'PAUSED'} · {elapsed} / {match.durationMinutes}m
                        </span>
                        <span className="truncate">{match.title}</span>
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <TeamCrest team={teamA} size="sm" />
                          <span className="font-display text-lg sm:text-xl font-bold truncate">
                            {teamA?.name ?? 'Team A'}
                          </span>
                        </div>

                        <div className="text-center font-display text-3xl sm:text-4xl font-extrabold tabular-nums">
                          {match.scoreA} <span className="text-emerald-400/70">-</span> {match.scoreB}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 min-w-0">
                          <span className="font-display text-lg sm:text-xl font-bold truncate text-right">
                            {teamB?.name ?? 'Team B'}
                          </span>
                          <TeamCrest team={teamB} size="sm" />
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-emerald-200/75">
                        <span className="truncate">{match.venue}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-300 group-hover:translate-x-0.5 transition-transform">
                          Open Live Scorer <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recent Match Results */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold tracking-tight">
                Recent Match Results
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-emerald-200/70">
                {recentMatches.length} played
              </span>
            </div>

            {recentMatches.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 text-sm text-slate-500 dark:text-emerald-200/70">
                Completed matches will appear here once you end a live game.
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 divide-y divide-emerald-950/10 dark:divide-emerald-400/10 overflow-hidden">
                {recentMatches.slice(0, 6).map((match) => {
                  const teamA = teamMap.get(match.teamAId);
                  const teamB = teamMap.get(match.teamBId);

                  return (
                    <button
                      key={match.id}
                      type="button"
                      onClick={() => onOpenMatch(match.id)}
                      className="w-full text-left p-4 sm:px-5 hover:bg-slate-50 dark:hover:bg-emerald-950/35 transition-colors flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/70">
                        <span className="truncate">
                          {match.title} · {match.durationMinutes}m
                        </span>
                        <span className="shrink-0">
                          {formatRelativeDate(match.endedAt ?? match.createdAt)}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 items-center gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <TeamCrest team={teamA} size="xs" />
                          <span
                            className={`text-sm sm:text-base truncate ${
                              match.scoreA > match.scoreB
                                ? 'font-bold text-slate-900 dark:text-white'
                                : 'font-medium text-slate-700 dark:text-emerald-100/85'
                            }`}
                          >
                            {teamA?.name ?? 'Team A'}
                          </span>
                        </div>

                        <div className="text-center font-display text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {match.scoreA} – {match.scoreB}
                        </div>

                        <div className="flex items-center justify-end gap-2 min-w-0">
                          <span
                            className={`text-sm sm:text-base truncate text-right ${
                              match.scoreB > match.scoreA
                                ? 'font-bold text-slate-900 dark:text-white'
                                : 'font-medium text-slate-700 dark:text-emerald-100/85'
                            }`}
                          >
                            {teamB?.name ?? 'Team B'}
                          </span>
                          <TeamCrest team={teamB} size="xs" />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Standings & Golden Boot Snapshot */}
        <aside className="space-y-5">
          {/* Top Scorer Spotlight */}
          {topScorer && (
            <div className="p-5 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold">Golden Boot Leader</h3>
                <Trophy className="w-4 h-4 text-amber-500" />
              </div>

              <button
                type="button"
                onClick={() => onSelectPlayer(topScorer.player)}
                className="w-full flex items-center gap-3.5 text-left group"
              >
                <PlayerAvatar player={topScorer.player} team={topScorer.team} size="lg" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-base truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                    {topScorer.player.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
                    {topScorer.team?.name ?? 'Free Agent'} · #{topScorer.player.jerseyNumber}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3 text-xs font-mono-tabular">
                    <span>
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {topScorer.goals}
                      </strong>{' '}
                      Goals
                    </span>
                    <span>
                      <strong>{topScorer.assists}</strong> Assists
                    </span>
                    <span>
                      <strong>{topScorer.matchesPlayed}</strong> MP
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            </div>
          )}

          {/* Mini League Standings */}
          <div className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Points Table</h3>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 min-h-[32px]"
              >
                Full Table <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {standings.length === 0 ? (
              <div className="p-5 text-xs text-slate-500 dark:text-emerald-200/70 flex items-center gap-2">
                <Users className="w-4 h-4" />
                Add teams to view tournament standings.
              </div>
            ) : (
              <div className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
                <div className="px-5 py-2 grid grid-cols-12 text-[11px] font-semibold text-slate-500 dark:text-emerald-200/60">
                  <span className="col-span-6">Club</span>
                  <span className="col-span-2 text-right">MP</span>
                  <span className="col-span-2 text-right">GD</span>
                  <span className="col-span-2 text-right">PTS</span>
                </div>
                {standings.slice(0, 5).map((row, idx) => (
                  <div
                    key={row.team.id}
                    className="px-5 py-3 grid grid-cols-12 items-center text-sm"
                  >
                    <div className="col-span-6 flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-xs text-slate-400 w-3.5 shrink-0">
                        {idx + 1}
                      </span>
                      <TeamCrest team={row.team} size="xs" />
                      <span className="font-semibold truncate">{row.team.shortName}</span>
                    </div>
                    <span className="col-span-2 text-right font-mono-tabular text-xs text-slate-600 dark:text-emerald-200/80">
                      {row.played}
                    </span>
                    <span className="col-span-2 text-right font-mono-tabular text-xs text-slate-600 dark:text-emerald-200/80">
                      {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                    </span>
                    <span className="col-span-2 text-right font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                      {row.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
