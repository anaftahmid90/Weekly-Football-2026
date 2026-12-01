import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CircleDot,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  ShieldAlert,
  Square,
  Undo2,
  X,
} from 'lucide-react';
import {Match, MatchEvent, Player, Team} from '../types/football';
import {
  buildLiveShareUrl,
  formatClock,
  getCurrentMatchMinute,
  getMatchElapsedMs,
} from '../utils/stats';
import {PlayerAvatar, TeamCrest} from './TeamCrest';

interface LiveMatchScreenProps {
  match: Match;
  teamA?: Team;
  teamB?: Team;
  players: Player[];
  spectatorMode?: boolean;
  onBack: () => void;
  onUpdateMatch: (updated: Match) => void;
  onSelectPlayer: (player: Player) => void;
}

type ModalMode =
  | null
  | {type: 'goal'; teamId: string}
  | {type: 'card'; teamId: string}
  | {type: 'confirm_reset'}
  | {type: 'confirm_end'};

export const LiveMatchScreen: React.FC<LiveMatchScreenProps> = ({
  match,
  teamA,
  teamB,
  players,
  spectatorMode = false,
  onBack,
  onUpdateMatch,
  onSelectPlayer,
}) => {
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [modal, setModal] = useState<ModalMode>(null);
  const [selectedScorerId, setSelectedScorerId] = useState<string>('');
  const [selectedAssistId, setSelectedAssistId] = useState<string>('');
  const [cardType, setCardType] = useState<'yellow_card' | 'red_card'>('yellow_card');
  const [eventMinute, setEventMinute] = useState<number>(1);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!match.timerRunning) return;
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(interval);
  }, [match.timerRunning]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const elapsedMs = getMatchElapsedMs(match, nowMs);
  const currentMinute = getCurrentMatchMinute(match, nowMs);
  const isCompleted = match.status === 'completed';

  const teamAPlayers = players.filter((p) => p.teamId === match.teamAId);
  const teamBPlayers = players.filter((p) => p.teamId === match.teamBId);
  const playerMap = new Map(players.map((p) => [p.id, p]));

  const handleToggleTimer = () => {
    if (isCompleted || spectatorMode) return;
    const timestamp = Date.now();
    setNowMs(timestamp);
    if (match.timerRunning) {
      const nextAccumulated = getMatchElapsedMs(match, timestamp);
      onUpdateMatch({
        ...match,
        timerRunning: false,
        timerStartedAt: null,
        accumulatedMs: nextAccumulated,
      });
    } else {
      onUpdateMatch({
        ...match,
        timerRunning: true,
        timerStartedAt: timestamp,
      });
    }
  };

  const handleResetTimer = () => {
    if (isCompleted || spectatorMode) return;
    onUpdateMatch({
      ...match,
      timerRunning: false,
      timerStartedAt: null,
      accumulatedMs: 0,
    });
    showToast('Match timer reset to 00:00');
  };

  const openGoalModal = (teamId: string) => {
    if (isCompleted || spectatorMode) return;
    const roster = teamId === match.teamAId ? teamAPlayers : teamBPlayers;
    setSelectedScorerId(roster[0]?.id ?? '');
    setSelectedAssistId('');
    setEventMinute(currentMinute);
    setModal({type: 'goal', teamId});
  };

  const openCardModal = (teamId: string) => {
    if (isCompleted || spectatorMode) return;
    const roster = teamId === match.teamAId ? teamAPlayers : teamBPlayers;
    setSelectedScorerId(roster[0]?.id ?? '');
    setCardType('yellow_card');
    setEventMinute(currentMinute);
    setModal({type: 'card', teamId});
  };

  const handleConfirmGoal = () => {
    if (!modal || modal.type !== 'goal' || !selectedScorerId) return;
    const newEvent: MatchEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'goal',
      teamId: modal.teamId,
      playerId: selectedScorerId,
      assistPlayerId:
        selectedAssistId && selectedAssistId !== selectedScorerId ? selectedAssistId : undefined,
      minute: Math.max(1, eventMinute),
      createdAt: Date.now(),
    };
    const isTeamA = modal.teamId === match.teamAId;
    onUpdateMatch({
      ...match,
      scoreA: isTeamA ? match.scoreA + 1 : match.scoreA,
      scoreB: !isTeamA ? match.scoreB + 1 : match.scoreB,
      events: [...match.events, newEvent],
    });
    const scorer = playerMap.get(selectedScorerId);
    setModal(null);
    showToast(`Goal logged for ${scorer?.name ?? 'Player'} (${newEvent.minute}')`);
  };

  const handleConfirmCard = () => {
    if (!modal || modal.type !== 'card' || !selectedScorerId) return;
    const newEvent: MatchEvent = {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: cardType,
      teamId: modal.teamId,
      playerId: selectedScorerId,
      minute: Math.max(1, eventMinute),
      createdAt: Date.now(),
    };
    onUpdateMatch({
      ...match,
      events: [...match.events, newEvent],
    });
    const player = playerMap.get(selectedScorerId);
    setModal(null);
    showToast(
      `${cardType === 'yellow_card' ? 'Yellow' : 'Red'} card logged for ${player?.name ?? 'Player'}`,
    );
  };

  const handleUndoLastAction = () => {
    if (isCompleted || spectatorMode || match.events.length === 0) return;
    const lastEvent = match.events[match.events.length - 1];
    const nextEvents = match.events.slice(0, -1);
    let nextScoreA = match.scoreA;
    let nextScoreB = match.scoreB;
    if (lastEvent.type === 'goal') {
      if (lastEvent.teamId === match.teamAId) nextScoreA = Math.max(0, nextScoreA - 1);
      if (lastEvent.teamId === match.teamBId) nextScoreB = Math.max(0, nextScoreB - 1);
    }
    onUpdateMatch({
      ...match,
      scoreA: nextScoreA,
      scoreB: nextScoreB,
      events: nextEvents,
    });
    const actor = playerMap.get(lastEvent.playerId);
    showToast(`Undid ${lastEvent.type.replace('_', ' ')} (${actor?.name ?? 'Player'})`);
  };

  const handleConfirmResetMatch = () => {
    onUpdateMatch({
      ...match,
      scoreA: 0,
      scoreB: 0,
      events: [],
      timerRunning: false,
      timerStartedAt: null,
      accumulatedMs: 0,
    });
    setModal(null);
    showToast('Match reset to 0–0');
  };

  const handleConfirmEndMatch = () => {
    const timestamp = Date.now();
    const finalElapsed = getMatchElapsedMs(match, timestamp);
    onUpdateMatch({
      ...match,
      status: 'completed',
      timerRunning: false,
      timerStartedAt: null,
      accumulatedMs: finalElapsed,
      endedAt: timestamp,
    });
    setModal(null);
    showToast('Match completed and stats updated');
  };

  const handleShareLink = async () => {
    const shareUrl = buildLiveShareUrl(match, teamA, teamB, players);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Live score link copied to clipboard');
      } else {
        showToast('Copy URL from address bar to share');
      }
    } catch {
      showToast('Copy URL from address bar to share');
    }
  };

  const sortedEvents = [...match.events].sort((a, b) => {
    if (b.minute !== a.minute) return b.minute - a.minute;
    return b.createdAt - a.createdAt;
  });

  const activeModalRoster =
    modal && (modal.type === 'goal' || modal.type === 'card')
      ? modal.teamId === match.teamAId
        ? teamAPlayers
        : teamBPlayers
      : [];

  const activeModalTeam =
    modal && (modal.type === 'goal' || modal.type === 'card')
      ? modal.teamId === match.teamAId
        ? teamA
        : teamB
      : undefined;

  return (
    <div className="space-y-5 pb-24 md:pb-10">
      {/* Top Action Strip */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3.5 rounded-xl inline-flex items-center gap-2 text-sm font-semibold bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 hover:bg-slate-50 dark:hover:bg-emerald-950/60 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{spectatorMode ? 'Open Full App' : 'Back'}</span>
        </button>

        <div className="text-center min-w-0 flex-1">
          <p className="text-sm font-semibold truncate">{match.title}</p>
          <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
            {match.venue} · {match.durationMinutes} min match
          </p>
        </div>

        <button
          type="button"
          onClick={handleShareLink}
          className="min-h-[44px] px-3.5 rounded-xl inline-flex items-center gap-2 text-sm font-semibold bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 hover:bg-slate-50 dark:hover:bg-emerald-950/60 transition-colors whitespace-nowrap shrink-0"
        >
          <Share2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          <span className="hidden sm:inline">Share Live</span>
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-emerald-800 text-white text-sm font-medium flex items-center justify-between shadow-md"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            {toast}
          </span>
        </div>
      )}

      {/* Floodlit Stadium Scoreboard Card */}
      <section className="relative overflow-hidden rounded-3xl bg-[#072617] text-white border border-emerald-400/20 shadow-xl">
        <div
          className="absolute inset-0 opacity-25 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url('/src/assets/images/stadium_hero_turf_1796130884302.jpg')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#04180E]/85 via-[#072617]/90 to-[#04180E]/95 pointer-events-none" />

        <div className="relative p-5 sm:p-8 space-y-6">
          {/* Status + Timer Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide">
              {match.status === 'live' ? (
                <>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      match.timerRunning ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-emerald-300">
                    {match.timerRunning ? 'LIVE IN PLAY' : 'LIVE · PAUSED'}
                  </span>
                  <span aria-hidden="true" className="text-white/30">
                    ·
                  </span>
                  <span className="text-white/80 font-mono-tabular">{currentMinute}&apos;</span>
                </>
              ) : (
                <span className="text-emerald-200">FULL TIME · FINAL RESULT</span>
              )}
            </div>

            <div className="font-mono-tabular text-xs text-emerald-200/80">
              Regulation: {match.durationMinutes}:00
            </div>
          </div>

          {/* Main Scoreboard Grid */}
          <div className="grid grid-cols-3 items-center gap-2 sm:gap-6 py-2">
            {/* Team A */}
            <div className="flex flex-col items-center text-center gap-2.5 min-w-0">
              <TeamCrest team={teamA} size="lg" />
              <div className="min-w-0 w-full">
                <p className="font-display text-lg sm:text-2xl font-bold leading-tight truncate">
                  {teamA?.name ?? 'Team A'}
                </p>
                <p className="text-xs text-emerald-200/70">Home</p>
              </div>
            </div>

            {/* Center Score + Clock */}
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex items-center justify-center gap-2 sm:gap-4 font-display font-extrabold text-5xl sm:text-7xl tracking-tight tabular-nums leading-none">
                <span>{match.scoreA}</span>
                <span className="text-emerald-400/70 text-3xl sm:text-5xl">-</span>
                <span>{match.scoreB}</span>
              </div>

              <div className="mt-3 px-3.5 py-1.5 rounded-xl bg-black/40 border border-white/10 font-mono-tabular text-lg sm:text-2xl font-bold tracking-wider text-emerald-300">
                {formatClock(elapsedMs)}
              </div>
            </div>

            {/* Team B */}
            <div className="flex flex-col items-center text-center gap-2.5 min-w-0">
              <TeamCrest team={teamB} size="lg" />
              <div className="min-w-0 w-full">
                <p className="font-display text-lg sm:text-2xl font-bold leading-tight truncate">
                  {teamB?.name ?? 'Team B'}
                </p>
                <p className="text-xs text-emerald-200/70">Away</p>
              </div>
            </div>
          </div>

          {/* Timer Controls */}
          {!isCompleted && !spectatorMode && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleToggleTimer}
                className={`min-h-[48px] px-6 rounded-xl font-semibold text-sm inline-flex items-center gap-2 transition-transform active:scale-[0.98] ${
                  match.timerRunning
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                }`}
              >
                {match.timerRunning ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    Pause Timer
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    {elapsedMs > 0 ? 'Resume Timer' : 'Start Timer'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetTimer}
                className="min-h-[48px] px-4 rounded-xl font-semibold text-sm bg-white/10 hover:bg-white/20 text-white inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Timer
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Live Scoring Controls (Huge Thumb Targets) */}
      {!isCompleted && !spectatorMode && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Team A Action Pad */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamCrest team={teamA} size="sm" />
                <span className="font-display text-lg font-bold truncate">
                  {teamA?.name ?? 'Team A'}
                </span>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-slate-500 dark:text-emerald-200/70">
                {match.scoreA} goals
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openGoalModal(match.teamAId)}
                className="min-h-[56px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] font-bold text-base inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.97]"
              >
                <Plus className="w-5 h-5" />
                Goal
              </button>
              <button
                type="button"
                onClick={() => openCardModal(match.teamAId)}
                className="min-h-[56px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#133223] dark:hover:bg-[#18412D] text-slate-900 dark:text-white font-bold text-base inline-flex items-center justify-center gap-2 border border-emerald-950/10 dark:border-emerald-400/15 transition-transform active:scale-[0.97]"
              >
                <Square className="w-4 h-4 fill-amber-400 text-amber-500" />
                + Card
              </button>
            </div>
          </div>

          {/* Team B Action Pad */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamCrest team={teamB} size="sm" />
                <span className="font-display text-lg font-bold truncate">
                  {teamB?.name ?? 'Team B'}
                </span>
              </div>
              <span className="font-mono-tabular text-sm font-bold text-slate-500 dark:text-emerald-200/70">
                {match.scoreB} goals
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openGoalModal(match.teamBId)}
                className="min-h-[56px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] font-bold text-base inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.97]"
              >
                <Plus className="w-5 h-5" />
                Goal
              </button>
              <button
                type="button"
                onClick={() => openCardModal(match.teamBId)}
                className="min-h-[56px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-[#133223] dark:hover:bg-[#18412D] text-slate-900 dark:text-white font-bold text-base inline-flex items-center justify-center gap-2 border border-emerald-950/10 dark:border-emerald-400/15 transition-transform active:scale-[0.97]"
              >
                <Square className="w-4 h-4 fill-amber-400 text-amber-500" />
                + Card
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Crucial Error-Fixing & End Match Bar */}
      {!isCompleted && !spectatorMode && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={match.events.length === 0}
            onClick={handleUndoLastAction}
            className="min-h-[48px] px-4 rounded-xl font-semibold text-sm bg-white dark:bg-[#0C2117] border border-emerald-950/15 dark:border-emerald-400/20 text-slate-800 dark:text-emerald-100 hover:bg-slate-50 dark:hover:bg-emerald-950/50 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            Undo Last Action
          </button>

          <button
            type="button"
            onClick={() => setModal({type: 'confirm_reset'})}
            className="min-h-[48px] px-4 rounded-xl font-semibold text-sm bg-white dark:bg-[#0C2117] border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Match (0-0)
          </button>

          <button
            type="button"
            onClick={() => setModal({type: 'confirm_end'})}
            className="min-h-[48px] px-4 rounded-xl font-semibold text-sm bg-[#0B3B24] hover:bg-[#082D1B] dark:bg-white dark:hover:bg-emerald-50 text-white dark:text-[#04120B] inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" />
            End Match &amp; Save Stats
          </button>
        </section>
      )}

      {/* Match Timeline / Commentary Feed */}
      <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
        <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
          <h3 className="font-display text-xl font-bold">Match Commentary &amp; Timeline</h3>
          <span className="text-xs font-mono-tabular text-slate-500 dark:text-emerald-200/70">
            {match.events.length} {match.events.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {sortedEvents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/70">
            No goals or cards logged yet. Tap <strong className="text-emerald-700 dark:text-emerald-400">+ Goal</strong> or <strong className="text-slate-700 dark:text-white">+ Card</strong> as play unfolds.
          </div>
        ) : (
          <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
            {sortedEvents.map((ev) => {
              const evTeam = ev.teamId === match.teamAId ? teamA : teamB;
              const actor = playerMap.get(ev.playerId);
              const assister = ev.assistPlayerId ? playerMap.get(ev.assistPlayerId) : undefined;

              return (
                <li
                  key={ev.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400 w-9 shrink-0">
                      {ev.minute}&apos;
                    </span>

                    {ev.type === 'goal' && (
                      <CircleDot className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    {ev.type === 'yellow_card' && (
                      <span
                        className="w-3.5 h-5 rounded-[3px] bg-amber-400 border border-amber-600/40 shrink-0"
                        title="Yellow Card"
                      />
                    )}
                    {ev.type === 'red_card' && (
                      <span
                        className="w-3.5 h-5 rounded-[3px] bg-red-600 border border-red-800/40 shrink-0"
                        title="Red Card"
                      />
                    )}

                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {ev.type === 'goal' && (
                          <>
                            Goal by{' '}
                            {actor ? (
                              <button
                                type="button"
                                onClick={() => onSelectPlayer(actor)}
                                className="underline decoration-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-300"
                              >
                                {actor.name}
                              </button>
                            ) : (
                              'Player'
                            )}
                            {assister && (
                              <span className="font-normal text-slate-600 dark:text-emerald-200/80">
                                , Assist by{' '}
                                <button
                                  type="button"
                                  onClick={() => onSelectPlayer(assister)}
                                  className="underline decoration-emerald-500/40 hover:text-emerald-700 dark:hover:text-emerald-300"
                                >
                                  {assister.name}
                                </button>
                              </span>
                            )}
                          </>
                        )}
                        {ev.type === 'yellow_card' && (
                          <>
                            Yellow Card —{' '}
                            {actor ? (
                              <button
                                type="button"
                                onClick={() => onSelectPlayer(actor)}
                                className="underline decoration-amber-500/50"
                              >
                                {actor.name}
                              </button>
                            ) : (
                              'Player'
                            )}
                          </>
                        )}
                        {ev.type === 'red_card' && (
                          <>
                            Red Card —{' '}
                            {actor ? (
                              <button
                                type="button"
                                onClick={() => onSelectPlayer(actor)}
                                className="underline decoration-red-500/50"
                              >
                                {actor.name}
                              </button>
                            ) : (
                              'Player'
                            )}
                          </>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-emerald-200/65">
                        {evTeam?.name ?? 'Team'}
                      </p>
                    </div>
                  </div>

                  <TeamCrest team={evTeam} size="xs" />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Goal Scorer & Assist Modal */}
      {modal && modal.type === 'goal' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#0C2117] rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-emerald-800 rounded-full mx-auto mt-3" />
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <TeamCrest team={activeModalTeam} size="sm" />
                <div>
                  <h3 className="font-display text-xl font-bold">
                    Log Goal · {activeModalTeam?.shortName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                    Select scorer and optional assist
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-emerald-900/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              {/* Minute Control */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15">
                <span className="text-sm font-semibold">Match Minute</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEventMinute((m) => Math.max(1, m - 1))}
                    className="w-10 h-10 rounded-lg bg-white dark:bg-[#0C2117] border border-emerald-950/15 dark:border-emerald-400/20 font-bold"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-mono-tabular font-bold text-base text-emerald-700 dark:text-emerald-400">
                    {eventMinute}&apos;
                  </span>
                  <button
                    type="button"
                    onClick={() => setEventMinute((m) => m + 1)}
                    className="w-10 h-10 rounded-lg bg-white dark:bg-[#0C2117] border border-emerald-950/15 dark:border-emerald-400/20 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Goal Scorer Picker */}
              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-2">
                  Goal Scorer
                </p>
                {activeModalRoster.length === 0 ? (
                  <p className="text-sm text-amber-600 dark:text-amber-300">
                    No players in this squad yet. Add players in the Teams tab.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {activeModalRoster.map((p) => {
                      const active = selectedScorerId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedScorerId(p.id);
                            if (selectedAssistId === p.id) setSelectedAssistId('');
                          }}
                          className={`min-h-[48px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                            active
                              ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-[#04120B] dark:border-emerald-500'
                              : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600'
                          }`}
                        >
                          <PlayerAvatar player={p} team={activeModalTeam} size="sm" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">{p.name}</p>
                            <p
                              className={`text-[11px] truncate ${
                                active
                                  ? 'text-emerald-100 dark:text-[#062416]'
                                  : 'text-slate-500 dark:text-emerald-200/70'
                              }`}
                            >
                              {p.position}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assist Picker */}
              {activeModalRoster.length > 1 && (
                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-2">
                    Assist By (Optional)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedAssistId('')}
                      className={`min-h-[44px] px-3 rounded-xl border text-sm font-semibold text-left transition-colors ${
                        selectedAssistId === ''
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-950 dark:border-white'
                          : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15'
                      }`}
                    >
                      Solo Goal / No Assist
                    </button>
                    {activeModalRoster
                      .filter((p) => p.id !== selectedScorerId)
                      .map((p) => {
                        const active = selectedAssistId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedAssistId(p.id)}
                            className={`min-h-[44px] px-3 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                              active
                                ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-[#04120B] dark:border-emerald-500'
                                : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600'
                            }`}
                          >
                            <span className="font-mono-tabular text-xs font-bold opacity-80">
                              #{p.jerseyNumber}
                            </span>
                            <span className="text-sm font-medium truncate">{p.name}</span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-emerald-950/10 dark:border-emerald-400/15 flex gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex-1 min-h-[48px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedScorerId}
                onClick={handleConfirmGoal}
                className="flex-2 min-h-[48px] px-6 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-[#04120B] disabled:opacity-40"
              >
                Confirm Goal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card Modal */}
      {modal && modal.type === 'card' && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-[#0C2117] rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="sm:hidden w-10 h-1.5 bg-slate-300 dark:bg-emerald-800 rounded-full mx-auto mt-3" />
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <TeamCrest team={activeModalTeam} size="sm" />
                <div>
                  <h3 className="font-display text-xl font-bold">
                    Log Card · {activeModalTeam?.shortName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                    Select card type and player
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-emerald-900/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setCardType('yellow_card')}
                  className={`min-h-[52px] rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-2.5 transition-colors ${
                    cardType === 'yellow_card'
                      ? 'bg-amber-400 text-slate-950 border-amber-500'
                      : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15'
                  }`}
                >
                  <span className="w-3.5 h-5 rounded-[3px] bg-amber-400 border border-amber-700/40" />
                  Yellow Card
                </button>
                <button
                  type="button"
                  onClick={() => setCardType('red_card')}
                  className={`min-h-[52px] rounded-xl border font-bold text-sm inline-flex items-center justify-center gap-2.5 transition-colors ${
                    cardType === 'red_card'
                      ? 'bg-red-600 text-white border-red-700'
                      : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15'
                  }`}
                >
                  <span className="w-3.5 h-5 rounded-[3px] bg-red-600 border border-red-900/40" />
                  Red Card
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-[#07160F] border border-emerald-950/10 dark:border-emerald-400/15">
                <span className="text-sm font-semibold">Match Minute</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEventMinute((m) => Math.max(1, m - 1))}
                    className="w-10 h-10 rounded-lg bg-white dark:bg-[#0C2117] border border-emerald-950/15 dark:border-emerald-400/20 font-bold"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-mono-tabular font-bold text-base">
                    {eventMinute}&apos;
                  </span>
                  <button
                    type="button"
                    onClick={() => setEventMinute((m) => m + 1)}
                    className="w-10 h-10 rounded-lg bg-white dark:bg-[#0C2117] border border-emerald-950/15 dark:border-emerald-400/20 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600 dark:text-emerald-200/80 mb-2">
                  Player
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {activeModalRoster.map((p) => {
                    const active = selectedScorerId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedScorerId(p.id)}
                        className={`min-h-[48px] px-3 py-2 rounded-xl border text-left flex items-center gap-2.5 transition-colors ${
                          active
                            ? 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-500 dark:text-[#04120B] dark:border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#07160F] border-emerald-950/10 dark:border-emerald-400/15 hover:border-emerald-600'
                        }`}
                      >
                        <span className="font-mono-tabular text-xs font-bold">#{p.jerseyNumber}</span>
                        <span className="text-sm font-semibold truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-emerald-950/10 dark:border-emerald-400/15 flex gap-3">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex-1 min-h-[48px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedScorerId}
                onClick={handleConfirmCard}
                className="flex-2 min-h-[48px] px-6 rounded-xl font-bold text-sm bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-950 text-white disabled:opacity-40"
              >
                Confirm Card
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Match Confirmation Alert */}
      {modal && modal.type === 'confirm_reset' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0C2117] rounded-2xl p-6 border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <ShieldAlert className="w-6 h-6 shrink-0" />
              <h3 className="font-display text-xl font-bold">Reset Match to 0–0?</h3>
            </div>
            <p className="text-sm text-slate-600 dark:text-emerald-200/80">
              This will clear all goals, assists, cards, and reset the match clock back to 00:00. This cannot be undone.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex-1 min-h-[44px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Keep Match
              </button>
              <button
                type="button"
                onClick={handleConfirmResetMatch}
                className="flex-1 min-h-[44px] rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white"
              >
                Reset 0–0
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End Match Confirmation Alert */}
      {modal && modal.type === 'confirm_end' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0C2117] rounded-2xl p-6 border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl space-y-4">
            <h3 className="font-display text-xl font-bold">End Match &amp; Save Final Result?</h3>
            <p className="text-sm text-slate-600 dark:text-emerald-200/80">
              Final score{' '}
              <strong className="font-mono-tabular text-slate-900 dark:text-white">
                {teamA?.shortName} {match.scoreA} – {match.scoreB} {teamB?.shortName}
              </strong>{' '}
              will be recorded to the Points Table, Top Scorers, Assists, and Clean Sheets leaderboards.
            </p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex-1 min-h-[44px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={handleConfirmEndMatch}
                className="flex-1 min-h-[44px] rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white"
              >
                Finish &amp; Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
