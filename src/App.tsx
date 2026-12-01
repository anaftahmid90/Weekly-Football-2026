import {useCallback, useEffect, useState} from 'react';
import {
  Calendar,
  Home,
  Play,
  Settings,
  Shield,
  Trophy,
} from 'lucide-react';
import {HomeScreen} from './components/HomeScreen';
import {LeaderboardScreen} from './components/LeaderboardScreen';
import {LiveMatchScreen} from './components/LiveMatchScreen';
import {MatchesScreen} from './components/MatchesScreen';
import {PlayerProfileModal} from './components/PlayerProfileModal';
import {SettingsScreen} from './components/SettingsScreen';
import {StartMatchModal} from './components/StartMatchModal';
import {TeamsScreen} from './components/TeamsScreen';
import {createInitialSeedState} from './data/seedData';
import {ActiveTab, AppDataState, Match, Player, Team} from './types/football';
import {decodeShareSnapshot} from './utils/stats';

const STORAGE_KEY = 'touchline_football_state_v1';

function loadInitialState(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDataState;
      if (
        parsed &&
        Array.isArray(parsed.teams) &&
        Array.isArray(parsed.players) &&
        Array.isArray(parsed.matches)
      ) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse failure
  }
  return createInitialSeedState();
}

export default function App() {
  const [state, setState] = useState<AppDataState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [spectatorMatchId, setSpectatorMatchId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('live');
  });
  const [spectatorBundle, setSpectatorBundle] = useState<{
    match: Match;
    teams: Team[];
    players: Player[];
  } | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const snap = params.get('snap');
    return snap ? decodeShareSnapshot(snap) : null;
  });

  const [startModalOpen, setStartModalOpen] = useState(false);
  const [profilePlayer, setProfilePlayer] = useState<Player | null>(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  // Persist to localStorage & sync to Express backend
  const persistState = useCallback((next: AppDataState, force = false) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    fetch(`/api/state${force ? '?force=true' : ''}`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(next),
    }).catch(() => {
      // Offline / dev-only fallback is localStorage
    });
  }, []);

  // Hydrate newer state from server on boot (non-blocking)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : null))
      .then((remote: AppDataState | null) => {
        if (cancelled) return;
        if (remote && Array.isArray(remote.matches) && remote.updatedAt > state.updatedAt) {
          setState(remote);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
          } catch {
            // Ignore
          }
        } else {
          persistState(state);
        }
      })
      .catch(() => {
        // Ignore network errors
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Spectator Live Polling
  useEffect(() => {
    if (!spectatorMatchId) return;
    let active = true;

    const pullLive = () => {
      fetch(`/api/live/${encodeURIComponent(spectatorMatchId)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data || !data.match) return;
          setSpectatorBundle({
            match: data.match,
            teams: data.teams,
            players: data.players,
          });
        })
        .catch(() => {
          // Keep snapshot bundle if offline
        });
    };

    pullLive();
    const timer = window.setInterval(pullLive, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [spectatorMatchId]);

  const commitState = (updater: (prev: AppDataState) => AppDataState, force = false) => {
    setState((prev) => {
      const next = {
        ...updater(prev),
        updatedAt: Date.now(),
      };
      persistState(next, force);
      return next;
    });
  };

  const handleCreateMatch = (payload: {
    teamAId: string;
    teamBId: string;
    durationMinutes: number;
    title: string;
    venue: string;
  }) => {
    const newMatch: Match = {
      id: `match-${Date.now()}`,
      title: payload.title,
      venue: payload.venue,
      teamAId: payload.teamAId,
      teamBId: payload.teamBId,
      scoreA: 0,
      scoreB: 0,
      durationMinutes: payload.durationMinutes,
      status: 'live',
      timerRunning: true,
      timerStartedAt: Date.now(),
      accumulatedMs: 0,
      events: [],
      createdAt: Date.now(),
      endedAt: null,
    };
    commitState((prev) => ({
      ...prev,
      matches: [newMatch, ...prev.matches],
    }));
    setStartModalOpen(false);
    setActiveMatchId(newMatch.id);
  };

  const handleUpdateMatch = (updated: Match) => {
    commitState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => (m.id === updated.id ? updated : m)),
    }));
  };

  const handleDeleteMatch = (matchId: string) => {
    commitState((prev) => ({
      ...prev,
      matches: prev.matches.filter((m) => m.id !== matchId),
    }));
    if (activeMatchId === matchId) setActiveMatchId(null);
  };

  const handleSaveTeam = (team: Team) => {
    commitState((prev) => {
      const exists = prev.teams.some((t) => t.id === team.id);
      return {
        ...prev,
        teams: exists
          ? prev.teams.map((t) => (t.id === team.id ? team : t))
          : [...prev.teams, team],
      };
    });
  };

  const handleDeleteTeam = (teamId: string) => {
    commitState((prev) => ({
      ...prev,
      teams: prev.teams.filter((t) => t.id !== teamId),
      players: prev.players.filter((p) => p.teamId !== teamId),
    }));
  };

  const handleSavePlayer = (player: Player) => {
    commitState((prev) => {
      const exists = prev.players.some((p) => p.id === player.id);
      return {
        ...prev,
        players: exists
          ? prev.players.map((p) => (p.id === player.id ? player : p))
          : [...prev.players, player],
      };
    });
  };

  const handleDeletePlayer = (playerId: string) => {
    commitState((prev) => ({
      ...prev,
      players: prev.players.filter((p) => p.id !== playerId),
    }));
  };

  const handleResetDemoData = () => {
    const fresh = {
      ...createInitialSeedState(),
      darkMode: state.darkMode,
      updatedAt: Date.now(),
    };
    setState(fresh);
    persistState(fresh, true);
    setActiveMatchId(null);
  };

  const handleClearAllData = () => {
    const empty: AppDataState = {
      teams: [],
      players: [],
      matches: [],
      darkMode: state.darkMode,
      updatedAt: Date.now(),
    };
    setState(empty);
    persistState(empty, true);
    setActiveMatchId(null);
  };

  const exitSpectatorMode = () => {
    setSpectatorMatchId(null);
    setSpectatorBundle(null);
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, '', url.toString());
  };

  // Spectator view resolution
  const spectatorMatch = spectatorMatchId
    ? state.matches.find((m) => m.id === spectatorMatchId) ?? spectatorBundle?.match ?? null
    : null;
  const spectatorTeams =
    spectatorMatch && state.matches.some((m) => m.id === spectatorMatch.id)
      ? state.teams
      : spectatorBundle?.teams ?? state.teams;
  const spectatorPlayers =
    spectatorMatch && state.matches.some((m) => m.id === spectatorMatch.id)
      ? state.players
      : spectatorBundle?.players ?? state.players;

  const activeMatch = activeMatchId
    ? state.matches.find((m) => m.id === activeMatchId) ?? null
    : null;

  const navItems: Array<{id: ActiveTab; label: string; icon: React.ReactNode}> = [
    {id: 'home', label: 'Home', icon: <Home className="w-5 h-5" />},
    {id: 'matches', label: 'Matches', icon: <Calendar className="w-5 h-5" />},
    {id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-5 h-5" />},
    {id: 'teams', label: 'Teams', icon: <Shield className="w-5 h-5" />},
    {id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" />},
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveMatchId(null);
    setActiveTab(tab);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Desktop 3-Zone Top Bar & Compact Mobile Top Bar */}
      <header className="sticky top-0 z-30 h-13 md:h-16 bg-white/90 dark:bg-[#06120C]/90 backdrop-blur-md border-b border-emerald-950/10 dark:border-emerald-400/15">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element wordmark */}
          <button
            type="button"
            onClick={() => {
              if (spectatorMatchId) exitSpectatorMode();
              handleNavClick('home');
            }}
            className="font-display text-2xl font-extrabold tracking-tight text-emerald-800 dark:text-emerald-400 whitespace-nowrap shrink-0"
          >
            Touchline
          </button>

          {/* Zone 2: Concise single-line navigation links (Desktop) */}
          {!spectatorMatchId && (
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-emerald-100/75"
            >
              {navItems.map((item) => {
                const isActive = !activeMatch && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-white font-semibold'
                        : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            {spectatorMatchId ? (
              <button
                type="button"
                onClick={exitSpectatorMode}
                className="min-h-[38px] px-4 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white whitespace-nowrap shrink-0"
              >
                Open Scorer
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStartModalOpen(true)}
                className="min-h-[38px] md:min-h-[42px] px-4 rounded-xl text-xs md:text-sm font-bold bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start Match</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {spectatorMatch ? (
          <LiveMatchScreen
            match={spectatorMatch}
            teamA={spectatorTeams.find((t) => t.id === spectatorMatch.teamAId)}
            teamB={spectatorTeams.find((t) => t.id === spectatorMatch.teamBId)}
            players={spectatorPlayers}
            spectatorMode
            onBack={exitSpectatorMode}
            onUpdateMatch={() => {}}
            onSelectPlayer={(p) => setProfilePlayer(p)}
          />
        ) : activeMatch ? (
          <LiveMatchScreen
            match={activeMatch}
            teamA={state.teams.find((t) => t.id === activeMatch.teamAId)}
            teamB={state.teams.find((t) => t.id === activeMatch.teamBId)}
            players={state.players}
            onBack={() => setActiveMatchId(null)}
            onUpdateMatch={handleUpdateMatch}
            onSelectPlayer={(p) => setProfilePlayer(p)}
          />
        ) : (
          <>
            {activeTab === 'home' && (
              <HomeScreen
                teams={state.teams}
                players={state.players}
                matches={state.matches}
                onStartNewMatch={() => setStartModalOpen(true)}
                onOpenMatch={(id) => setActiveMatchId(id)}
                onOpenLeaderboard={() => setActiveTab('leaderboard')}
                onSelectPlayer={(p) => setProfilePlayer(p)}
              />
            )}
            {activeTab === 'matches' && (
              <MatchesScreen
                teams={state.teams}
                players={state.players}
                matches={state.matches}
                onStartNewMatch={() => setStartModalOpen(true)}
                onOpenMatch={(id) => setActiveMatchId(id)}
              />
            )}
            {activeTab === 'leaderboard' && (
              <LeaderboardScreen
                teams={state.teams}
                players={state.players}
                matches={state.matches}
                onSelectPlayer={(p) => setProfilePlayer(p)}
              />
            )}
            {activeTab === 'teams' && (
              <TeamsScreen
                teams={state.teams}
                players={state.players}
                matches={state.matches}
                onSaveTeam={handleSaveTeam}
                onDeleteTeam={handleDeleteTeam}
                onSavePlayer={handleSavePlayer}
                onDeletePlayer={handleDeletePlayer}
                onSelectPlayer={(p) => setProfilePlayer(p)}
              />
            )}
            {activeTab === 'settings' && (
              <SettingsScreen
                darkMode={state.darkMode}
                onToggleDarkMode={() =>
                  commitState((prev) => ({...prev, darkMode: !prev.darkMode}))
                }
                teams={state.teams}
                players={state.players}
                matches={state.matches}
                onUpdateMatch={handleUpdateMatch}
                onDeleteMatch={handleDeleteMatch}
                onPreviewSpectator={(matchId) => setSpectatorMatchId(matchId)}
                onResetDemoData={handleResetDemoData}
                onClearAllData={handleClearAllData}
              />
            )}
          </>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (5 Tabs, <=15% sticky viewport height) */}
      {!spectatorMatchId && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/95 dark:bg-[#06120C]/95 backdrop-blur-md border-t border-emerald-950/10 dark:border-emerald-400/15 grid grid-cols-5 items-center"
        >
          {navItems.map((item) => {
            const isActive = !activeMatch && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                    : 'text-slate-500 dark:text-emerald-200/60'
                }`}
              >
                {item.icon}
                <span className="text-[10px] tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Modals */}
      <StartMatchModal
        isOpen={startModalOpen}
        teams={state.teams}
        onClose={() => setStartModalOpen(false)}
        onCreateMatch={handleCreateMatch}
      />

      <PlayerProfileModal
        player={profilePlayer}
        teams={state.teams}
        players={state.players}
        matches={state.matches}
        onClose={() => setProfilePlayer(null)}
      />
    </div>
  );
}
