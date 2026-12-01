import React, {useState} from 'react';
import {Edit3, Plus, Trash2, UserPlus, Users, X} from 'lucide-react';
import {
  CrestStyle,
  Match,
  Player,
  PlayerPosition,
  Team,
} from '../types/football';
import {computePlayerStats, computeStandings} from '../utils/stats';
import {PlayerAvatar, TeamCrest} from './TeamCrest';

interface TeamsScreenProps {
  teams: Team[];
  players: Player[];
  matches: Match[];
  onSaveTeam: (team: Team) => void;
  onDeleteTeam: (teamId: string) => void;
  onSavePlayer: (player: Player) => void;
  onDeletePlayer: (playerId: string) => void;
  onSelectPlayer: (player: Player) => void;
}

const COLOR_SWATCHES = [
  {primary: '#0E7A45', secondary: '#FFFFFF', label: 'Stadium Emerald'},
  {primary: '#1E293B', secondary: '#38BDF8', label: 'Midnight Sky'},
  {primary: '#B45309', secondary: '#FEF3C7', label: 'Amber Gold'},
  {primary: '#B91C1C', secondary: '#FFFFFF', label: 'Crimson Red'},
  {primary: '#1D4ED8', secondary: '#FFFFFF', label: 'Royal Blue'},
  {primary: '#6D28D9', secondary: '#F5F3FF', label: 'Violet Club'},
];

const CREST_STYLES: CrestStyle[] = ['shield', 'circle', 'diamond', 'stripes', 'star', 'chevron'];
const POSITIONS: PlayerPosition[] = ['Forward', 'Midfielder', 'Defender', 'Goalkeeper'];

export const TeamsScreen: React.FC<TeamsScreenProps> = ({
  teams,
  players,
  matches,
  onSaveTeam,
  onDeleteTeam,
  onSavePlayer,
  onDeletePlayer,
  onSelectPlayer,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id ?? '');
  const [teamModal, setTeamModal] = useState<Team | 'new' | null>(null);
  const [playerModal, setPlayerModal] = useState<{
    mode: 'new' | 'edit';
    teamId: string;
    player?: Player;
  } | null>(null);

  // Team Form State
  const [teamName, setTeamName] = useState('');
  const [teamShort, setTeamShort] = useState('');
  const [primaryColor, setPrimaryColor] = useState(COLOR_SWATCHES[0].primary);
  const [secondaryColor, setSecondaryColor] = useState(COLOR_SWATCHES[0].secondary);
  const [crestStyle, setCrestStyle] = useState<CrestStyle>('shield');

  // Player Form State
  const [playerName, setPlayerName] = useState('');
  const [playerPosition, setPlayerPosition] = useState<PlayerPosition>('Forward');
  const [playerJersey, setPlayerJersey] = useState('10');

  const activeTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const standings = computeStandings(teams, matches);
  const standingsMap = new Map(standings.map((s) => [s.team.id, s]));
  const playerStats = computePlayerStats(players, teams, matches);
  const statMap = new Map(playerStats.map((s) => [s.player.id, s]));

  const openNewTeam = () => {
    setTeamName('');
    setTeamShort('');
    setPrimaryColor(COLOR_SWATCHES[0].primary);
    setSecondaryColor(COLOR_SWATCHES[0].secondary);
    setCrestStyle('shield');
    setTeamModal('new');
  };

  const openEditTeam = (team: Team) => {
    setTeamName(team.name);
    setTeamShort(team.shortName);
    setPrimaryColor(team.primaryColor);
    setSecondaryColor(team.secondaryColor);
    setCrestStyle(team.crestStyle);
    setTeamModal(team);
  };

  const handleTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const cleanShort =
      teamShort.trim().toUpperCase().slice(0, 3) ||
      teamName.trim().slice(0, 3).toUpperCase();
    const saved: Team =
      teamModal && teamModal !== 'new'
        ? {
            ...teamModal,
            name: teamName.trim(),
            shortName: cleanShort,
            primaryColor,
            secondaryColor,
            crestStyle,
          }
        : {
            id: `team-${Date.now()}`,
            name: teamName.trim(),
            shortName: cleanShort,
            primaryColor,
            secondaryColor,
            crestStyle,
            createdAt: Date.now(),
          };
    onSaveTeam(saved);
    setSelectedTeamId(saved.id);
    setTeamModal(null);
  };

  const openNewPlayer = (teamId: string) => {
    setPlayerName('');
    setPlayerPosition('Forward');
    const existingNums = new Set(
      players.filter((p) => p.teamId === teamId).map((p) => p.jerseyNumber),
    );
    let nextNum = 1;
    while (existingNums.has(nextNum) && nextNum < 99) nextNum += 1;
    setPlayerJersey(String(nextNum));
    setPlayerModal({mode: 'new', teamId});
  };

  const openEditPlayer = (player: Player) => {
    setPlayerName(player.name);
    setPlayerPosition(player.position);
    setPlayerJersey(String(player.jerseyNumber));
    setPlayerModal({mode: 'edit', teamId: player.teamId, player});
  };

  const handlePlayerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerModal || !playerName.trim()) return;
    const num = Math.max(1, Math.min(99, Number(playerJersey) || 1));
    const saved: Player =
      playerModal.mode === 'edit' && playerModal.player
        ? {
            ...playerModal.player,
            name: playerName.trim(),
            position: playerPosition,
            jerseyNumber: num,
          }
        : {
            id: `player-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            teamId: playerModal.teamId,
            name: playerName.trim(),
            position: playerPosition,
            jerseyNumber: num,
          };
    onSavePlayer(saved);
    setPlayerModal(null);
  };

  const activeRoster = activeTeam
    ? players
        .filter((p) => p.teamId === activeTeam.id)
        .sort((a, b) => a.jerseyNumber - b.jerseyNumber)
    : [];

  return (
    <div className="space-y-5 pb-24 md:pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight">
            Teams &amp; Squads
          </h1>
          <p className="text-sm text-slate-500 dark:text-emerald-200/70">
            Create custom clubs, customize kit crests, and manage friend rosters
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTeam}
          className="min-h-[46px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Create Team
        </button>
      </div>

      {teams.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 text-center space-y-3">
          <Users className="w-8 h-8 mx-auto text-emerald-700 dark:text-emerald-400" />
          <p className="font-bold text-base">No teams created yet</p>
          <p className="text-sm text-slate-500 dark:text-emerald-200/70">
            Create your first two squads to start scoring matches.
          </p>
          <button
            type="button"
            onClick={openNewTeam}
            className="min-h-[44px] px-5 rounded-xl bg-emerald-700 text-white font-semibold text-sm"
          >
            Create First Team
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Team Selector List */}
          <div className="space-y-2.5">
            {teams.map((team) => {
              const isSelected = activeTeam?.id === team.id;
              const rosterCount = players.filter((p) => p.teamId === team.id).length;
              const row = standingsMap.get(team.id);

              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => setSelectedTeamId(team.id)}
                  className={`w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-[#0B301E] text-white border-emerald-400/35'
                      : 'bg-white dark:bg-[#0C2117] border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600/40'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TeamCrest team={team} size="md" />
                    <div className="min-w-0">
                      <p className="font-display text-lg font-bold truncate">{team.name}</p>
                      <p
                        className={`text-xs truncate ${
                          isSelected
                            ? 'text-emerald-200/80'
                            : 'text-slate-500 dark:text-emerald-200/70'
                        }`}
                      >
                        {rosterCount} players · {row?.won ?? 0}W {row?.drawn ?? 0}D {row?.lost ?? 0}L
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono-tabular text-xs font-bold shrink-0 ${
                      isSelected ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {row?.points ?? 0} pts
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Team Roster Panel */}
          {activeTeam && (
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
              <div className="p-5 border-b border-emerald-950/10 dark:border-emerald-400/15 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <TeamCrest team={activeTeam} size="lg" />
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-extrabold truncate">
                      {activeTeam.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                      Code: {activeTeam.shortName} · {activeRoster.length} squad members
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditTeam(activeTeam)}
                    className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold border border-emerald-950/15 dark:border-emerald-400/20 inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-emerald-950/50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Team
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTeam(activeTeam.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 inline-flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/40"
                    aria-label={`Delete ${activeTeam.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewPlayer(activeTeam.id)}
                    className="min-h-[44px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <UserPlus className="w-4 h-4" />
                    Add Player
                  </button>
                </div>
              </div>

              {activeRoster.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm font-semibold">No players in {activeTeam.name} yet</p>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                    Add your friends with their position and jersey number.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
                  {activeRoster.map((player) => {
                    const pStat = statMap.get(player.id);
                    return (
                      <li
                        key={player.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectPlayer(player)}
                          className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
                        >
                          <PlayerAvatar player={player} team={activeTeam} size="md" />
                          <div className="min-w-0">
                            <p className="text-sm sm:text-base font-bold truncate">
                              {player.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                              #{player.jerseyNumber} · {player.position} ·{' '}
                              <span className="font-mono-tabular">
                                {pStat?.goals ?? 0}G / {pStat?.assists ?? 0}A
                              </span>
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPlayer(player)}
                            className="min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-emerald-200/70 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-emerald-900/40"
                            aria-label={`Edit ${player.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePlayer(player.id)}
                            className="min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                            aria-label={`Remove ${player.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create/Edit Team Modal */}
      {teamModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleTeamSubmit}
            className="w-full sm:max-w-md bg-white dark:bg-[#0C2117] rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">
                {teamModal === 'new' ? 'Create New Team' : 'Edit Team'}
              </h3>
              <button
                type="button"
                onClick={() => setTeamModal(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-center py-2">
                <TeamCrest
                  team={{
                    id: 'preview',
                    name: teamName || 'Club',
                    shortName: teamShort || teamName.slice(0, 3) || 'FC',
                    primaryColor,
                    secondaryColor,
                    crestStyle,
                    createdAt: 0,
                  }}
                  size="xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Team Name</label>
                  <input
                    type="text"
                    required
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="e.g. Greenvale FC"
                    className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">3-Letter Code</label>
                  <input
                    type="text"
                    maxLength={3}
                    value={teamShort}
                    onChange={(e) => setTeamShort(e.target.value.toUpperCase())}
                    placeholder="GVL"
                    className="w-full min-h-[44px] px-3 rounded-xl text-sm font-mono-tabular uppercase bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Kit Colors</label>
                <div className="grid grid-cols-6 gap-2">
                  {COLOR_SWATCHES.map((swatch) => {
                    const active = primaryColor === swatch.primary;
                    return (
                      <button
                        key={swatch.primary}
                        type="button"
                        onClick={() => {
                          setPrimaryColor(swatch.primary);
                          setSecondaryColor(swatch.secondary);
                        }}
                        title={swatch.label}
                        className={`h-10 rounded-xl border-2 transition-transform ${
                          active
                            ? 'border-slate-900 dark:border-white scale-105'
                            : 'border-transparent'
                        }`}
                        style={{backgroundColor: swatch.primary}}
                      />
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2">Crest Shape</label>
                <div className="grid grid-cols-3 gap-2">
                  {CREST_STYLES.map((style) => (
                    <button
                      key={style}
                      type="button"
                      onClick={() => setCrestStyle(style)}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold capitalize border ${
                        crestStyle === style
                          ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-[#04120B]'
                          : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15'
                      }`}
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-emerald-950/10 dark:border-emerald-400/15 flex gap-3">
              <button
                type="button"
                onClick={() => setTeamModal(null)}
                className="flex-1 min-h-[46px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-2 min-h-[46px] px-6 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white"
              >
                Save Team
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add/Edit Player Modal */}
      {playerModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handlePlayerSubmit}
            className="w-full sm:max-w-md bg-white dark:bg-[#0C2117] rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">
                {playerModal.mode === 'new' ? 'Add Friend to Squad' : 'Edit Player'}
              </h3>
              <button
                type="button"
                onClick={() => setPlayerModal(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Player Name</label>
                <input
                  type="text"
                  required
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Rahim Ahmed"
                  className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Position</label>
                  <select
                    value={playerPosition}
                    onChange={(e) => setPlayerPosition(e.target.value as PlayerPosition)}
                    className="w-full min-h-[44px] px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  >
                    {POSITIONS.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Jersey #</label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={playerJersey}
                    onChange={(e) => setPlayerJersey(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-xl text-sm font-mono-tabular bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-emerald-950/10 dark:border-emerald-400/15 flex gap-3">
              <button
                type="button"
                onClick={() => setPlayerModal(null)}
                className="flex-1 min-h-[46px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-2 min-h-[46px] px-6 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white"
              >
                Save Player
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
