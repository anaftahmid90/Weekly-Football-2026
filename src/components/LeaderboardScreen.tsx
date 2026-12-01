import React, {useState} from 'react';
import {ChevronRight, Shield, Target, Trophy, Zap} from 'lucide-react';
import {Match, Player, Team} from '../types/football';
import {computePlayerStats, computeStandings} from '../utils/stats';
import {PlayerAvatar, TeamCrest} from './TeamCrest';

interface LeaderboardScreenProps {
  teams: Team[];
  players: Player[];
  matches: Match[];
  onSelectPlayer: (player: Player) => void;
}

type BoardTab = 'scorers' | 'assists' | 'clean_sheets' | 'standings';

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  teams,
  players,
  matches,
  onSelectPlayer,
}) => {
  const [tab, setTab] = useState<BoardTab>('scorers');

  const stats = computePlayerStats(players, teams, matches);
  const standings = computeStandings(teams, matches);

  const topScorers = [...stats].sort(
    (a, b) =>
      b.goals - a.goals ||
      b.assists - a.assists ||
      a.matchesPlayed - b.matchesPlayed ||
      a.player.name.localeCompare(b.player.name),
  );

  const topAssists = [...stats].sort(
    (a, b) =>
      b.assists - a.assists ||
      b.goals - a.goals ||
      a.player.name.localeCompare(b.player.name),
  );

  const goalkeepers = stats
    .filter((s) => s.player.position === 'Goalkeeper')
    .sort(
      (a, b) =>
        b.cleanSheets - a.cleanSheets ||
        a.goalsConceded - b.goalsConceded ||
        b.matchesPlayed - a.matchesPlayed,
    );

  const tabs: Array<{id: BoardTab; label: string; icon: React.ReactNode}> = [
    {id: 'scorers', label: 'Highest Scorers', icon: <Trophy className="w-4 h-4" />},
    {id: 'assists', label: 'Top Assists', icon: <Zap className="w-4 h-4" />},
    {id: 'clean_sheets', label: 'Clean Sheets', icon: <Shield className="w-4 h-4" />},
    {id: 'standings', label: 'Points Table', icon: <Target className="w-4 h-4" />},
  ];

  return (
    <div className="space-y-5 pb-24 md:pb-10">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Leaderboard &amp; Standings
        </h1>
        <p className="text-sm text-slate-500 dark:text-emerald-200/70">
          Automatic season stats updated live from every completed and ongoing match
        </p>
      </div>

      {/* Interactive Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-3.5 sm:px-4 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-[#04120B]'
                    : 'text-slate-600 dark:text-emerald-200/75 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Highest Scorers */}
      {tab === 'scorers' && (
        <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
            <span>Player</span>
            <div className="flex items-center gap-6">
              <span className="w-10 text-right">MP</span>
              <span className="w-12 text-right">Goals</span>
            </div>
          </div>

          {topScorers.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/70">
              No players registered yet. Add players in the Teams tab.
            </p>
          ) : (
            <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
              {topScorers.map((entry, index) => (
                <li key={entry.player.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(entry.player)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-emerald-950/35 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`font-mono-tabular text-sm font-bold w-5 shrink-0 ${
                          index === 0
                            ? 'text-amber-500'
                            : index < 3
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                        }`}
                      >
                        {index + 1}
                      </span>
                      <PlayerAvatar player={entry.player} team={entry.team} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold truncate">
                          {entry.player.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
                          {entry.team?.name ?? 'No Club'} · {entry.player.position}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <span className="w-10 text-right font-mono-tabular text-sm text-slate-500 dark:text-emerald-200/75">
                        {entry.matchesPlayed}
                      </span>
                      <span className="w-12 text-right font-display text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {entry.goals}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Top Assists */}
      {tab === 'assists' && (
        <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
            <span>Playmaker</span>
            <div className="flex items-center gap-6">
              <span className="w-10 text-right">MP</span>
              <span className="w-14 text-right">Assists</span>
            </div>
          </div>

          <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
            {topAssists.map((entry, index) => (
              <li key={entry.player.id}>
                <button
                  type="button"
                  onClick={() => onSelectPlayer(entry.player)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-emerald-950/35 transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-tabular text-sm font-bold w-5 shrink-0 text-slate-400">
                      {index + 1}
                    </span>
                    <PlayerAvatar player={entry.player} team={entry.team} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold truncate">
                        {entry.player.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
                        {entry.team?.name ?? 'No Club'} · {entry.goals} goals
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <span className="w-10 text-right font-mono-tabular text-sm text-slate-500 dark:text-emerald-200/75">
                      {entry.matchesPlayed}
                    </span>
                    <span className="w-14 text-right font-display text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {entry.assists}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 hidden sm:block" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Clean Sheets (Goalkeepers) */}
      {tab === 'clean_sheets' && (
        <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
            <span>Goalkeeper</span>
            <div className="flex items-center gap-5">
              <span className="w-10 text-right">GA</span>
              <span className="w-10 text-right">MP</span>
              <span className="w-12 text-right">CS</span>
            </div>
          </div>

          {goalkeepers.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/70">
              Assign the Goalkeeper position to players in the Teams tab to track Clean Sheets.
            </p>
          ) : (
            <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
              {goalkeepers.map((entry, index) => (
                <li key={entry.player.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPlayer(entry.player)}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-emerald-950/35 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono-tabular text-sm font-bold w-5 shrink-0 text-slate-400">
                        {index + 1}
                      </span>
                      <PlayerAvatar player={entry.player} team={entry.team} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold truncate">
                          {entry.player.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
                          {entry.team?.name ?? 'No Club'} · #{entry.player.jerseyNumber}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 shrink-0">
                      <span className="w-10 text-right font-mono-tabular text-sm text-slate-500 dark:text-emerald-200/75">
                        {entry.goalsConceded}
                      </span>
                      <span className="w-10 text-right font-mono-tabular text-sm text-slate-500 dark:text-emerald-200/75">
                        {entry.matchesPlayed}
                      </span>
                      <span className="w-12 text-right font-display text-2xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {entry.cleanSheets}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Points Table */}
      {tab === 'standings' && (
        <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-emerald-950/10 dark:border-emerald-400/15 text-xs font-semibold text-slate-500 dark:text-emerald-200/70">
                  <th className="py-3.5 pl-5 pr-2 w-10">#</th>
                  <th className="py-3.5 px-2">Team</th>
                  <th className="py-3.5 px-2 text-right">MP</th>
                  <th className="py-3.5 px-2 text-right">W</th>
                  <th className="py-3.5 px-2 text-right">D</th>
                  <th className="py-3.5 px-2 text-right">L</th>
                  <th className="py-3.5 px-2 text-right">GF</th>
                  <th className="py-3.5 px-2 text-right">GA</th>
                  <th className="py-3.5 px-2 text-right">GD</th>
                  <th className="py-3.5 pl-2 pr-5 text-right">PTS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10 text-sm">
                {standings.map((row, idx) => (
                  <tr
                    key={row.team.id}
                    className="hover:bg-slate-50 dark:hover:bg-emerald-950/30 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-2 font-mono-tabular font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamCrest team={row.team} size="sm" />
                        <span className="font-bold truncate">{row.team.name}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">{row.played}</td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular text-emerald-700 dark:text-emerald-400 font-semibold">
                      {row.won}
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">{row.drawn}</td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">{row.lost}</td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">{row.goalsFor}</td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">{row.goalsAgainst}</td>
                    <td className="py-3.5 px-2 text-right font-mono-tabular">
                      {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                    </td>
                    <td className="py-3.5 pl-2 pr-5 text-right font-display text-xl font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-emerald-950/10 dark:border-emerald-400/10 text-xs text-slate-500 dark:text-emerald-200/65">
            Win = 3 pts · Draw = 1 pt · Sorted by Points, Goal Difference (GD), then Goals For (GF)
          </div>
        </section>
      )}
    </div>
  );
};
