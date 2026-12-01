import React, {useState} from 'react';
import {
  Check,
  Edit3,
  Eye,
  Moon,
  RotateCcw,
  Share2,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {Match, Player, Team} from '../types/football';
import {buildLiveShareUrl, formatRelativeDate} from '../utils/stats';
import {TeamCrest} from './TeamCrest';

interface SettingsScreenProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  teams: Team[];
  players: Player[];
  matches: Match[];
  onUpdateMatch: (match: Match) => void;
  onDeleteMatch: (matchId: string) => void;
  onPreviewSpectator: (matchId: string) => void;
  onResetDemoData: () => void;
  onClearAllData: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  darkMode,
  onToggleDarkMode,
  teams,
  players,
  matches,
  onUpdateMatch,
  onDeleteMatch,
  onPreviewSpectator,
  onResetDemoData,
  onClearAllData,
}) => {
  const [selectedShareMatchId, setSelectedShareMatchId] = useState<string>(
    matches[0]?.id ?? '',
  );
  const [copied, setCopied] = useState(false);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editScoreA, setEditScoreA] = useState('0');
  const [editScoreB, setEditScoreB] = useState('0');
  const [editStatus, setEditStatus] = useState<'live' | 'completed'>('completed');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const shareMatch =
    matches.find((m) => m.id === selectedShareMatchId) ?? matches[0] ?? null;

  const handleCopyShareLink = async () => {
    if (!shareMatch) return;
    const url = buildLiveShareUrl(
      shareMatch,
      teamMap.get(shareMatch.teamAId),
      teamMap.get(shareMatch.teamBId),
      players,
    );
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Ignore clipboard error
    }
  };

  const openEditMatch = (match: Match) => {
    setEditingMatch(match);
    setEditTitle(match.title);
    setEditVenue(match.venue);
    setEditScoreA(String(match.scoreA));
    setEditScoreB(String(match.scoreB));
    setEditStatus(match.status);
  };

  const handleSaveMatchEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMatch) return;
    const nextA = Math.max(0, Number(editScoreA) || 0);
    const nextB = Math.max(0, Number(editScoreB) || 0);
    onUpdateMatch({
      ...editingMatch,
      title: editTitle.trim() || editingMatch.title,
      venue: editVenue.trim() || editingMatch.venue,
      scoreA: nextA,
      scoreB: nextB,
      status: editStatus,
      endedAt:
        editStatus === 'completed'
          ? editingMatch.endedAt ?? Date.now()
          : null,
      timerRunning: editStatus === 'completed' ? false : editingMatch.timerRunning,
    });
    setEditingMatch(null);
  };

  return (
    <div className="space-y-6 pb-24 md:pb-10">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Settings &amp; Match History
        </h1>
        <p className="text-sm text-slate-500 dark:text-emerald-200/70">
          Customize stadium display theme, share live links, and manage recorded fixtures
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Display & Sharing */}
        <div className="space-y-5">
          {/* Dark Mode Toggle Card */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold">Stadium Dark Mode</h2>
                <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                  Switch between floodlit night pitch and daylight chalk theme
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={darkMode}
              onClick={onToggleDarkMode}
              className={`relative w-14 h-8 rounded-full transition-colors shrink-0 ${
                darkMode ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-sm transition-transform ${
                  darkMode ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </section>

          {/* Share Live Score Link */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 space-y-4">
            <div>
              <h2 className="font-display text-xl font-bold">Share Live Score Link</h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/70 mt-0.5">
                Send a read-only live scoreboard link to friends watching from the sidelines
              </p>
            </div>

            {matches.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-emerald-200/70">
                Start or log a match first to generate a shareable scoreboard link.
              </p>
            ) : (
              <>
                <select
                  value={shareMatch?.id ?? ''}
                  onChange={(e) => setSelectedShareMatchId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                >
                  {matches.map((m) => {
                    const tA = teamMap.get(m.teamAId);
                    const tB = teamMap.get(m.teamBId);
                    return (
                      <option key={m.id} value={m.id}>
                        {m.status === 'live' ? '[LIVE] ' : ''}
                        {tA?.shortName ?? 'A'} {m.scoreA} – {m.scoreB} {tB?.shortName ?? 'B'} ({m.title})
                      </option>
                    );
                  })}
                </select>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        Copy Live Link
                      </>
                    )}
                  </button>
                  {shareMatch && (
                    <button
                      type="button"
                      onClick={() => onPreviewSpectator(shareMatch.id)}
                      className="min-h-[46px] px-4 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
                    >
                      <Eye className="w-4 h-4" />
                      Preview Spectator View
                    </button>
                  )}
                </div>
              </>
            )}
          </section>

          {/* Tournament Data Reset */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 space-y-3">
            <h2 className="font-display text-lg font-bold">Tournament Data</h2>
            <p className="text-xs text-slate-500 dark:text-emerald-200/70">
              Restore the sample local league or clear all teams and matches to start your own tournament from scratch.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={onResetDemoData}
                className="min-h-[44px] px-4 rounded-xl border border-emerald-950/15 dark:border-emerald-400/20 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-emerald-950/40"
              >
                <RotateCcw className="w-4 h-4" />
                Restore Sample League
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="min-h-[44px] px-4 rounded-xl border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-2 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-4 h-4" />
                Clear All Data
              </button>
            </div>
          </section>
        </div>

        {/* Edit / Delete Old Matches */}
        <section className="rounded-2xl bg-white dark:bg-[#0C2117] border border-emerald-950/10 dark:border-emerald-400/15 overflow-hidden">
          <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Edit or Delete Matches</h2>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-emerald-200/70">
              {matches.length} total
            </span>
          </div>

          {matches.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-emerald-200/70">
              No matches recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-emerald-950/10 dark:divide-emerald-400/10">
              {[...matches]
                .sort((a, b) => b.createdAt - a.createdAt)
                .map((match) => {
                  const tA = teamMap.get(match.teamAId);
                  const tB = teamMap.get(match.teamBId);

                  return (
                    <li
                      key={match.id}
                      className="p-4 sm:px-5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex -space-x-2 shrink-0">
                          <TeamCrest team={tA} size="xs" />
                          <TeamCrest team={tB} size="xs" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">
                            {tA?.shortName ?? 'A'}{' '}
                            <span className="font-mono-tabular">
                              {match.scoreA}–{match.scoreB}
                            </span>{' '}
                            {tB?.shortName ?? 'B'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-emerald-200/70 truncate">
                            {match.title} · {match.status === 'live' ? 'Live' : 'Final'} ·{' '}
                            {formatRelativeDate(match.endedAt ?? match.createdAt)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditMatch(match)}
                          className="min-h-[40px] px-3 rounded-lg border border-emerald-950/15 dark:border-emerald-400/20 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-emerald-950/40"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(match.id)}
                          className="min-h-[40px] min-w-[40px] rounded-lg border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 inline-flex items-center justify-center hover:bg-red-50 dark:hover:bg-red-950/40"
                          aria-label="Delete match"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
            </ul>
          )}
        </section>
      </div>

      {/* Edit Match Modal */}
      {editingMatch && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMatchEdit}
            className="w-full sm:max-w-md bg-white dark:bg-[#0C2117] rounded-t-3xl sm:rounded-2xl border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-emerald-950/10 dark:border-emerald-400/15 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Edit Match Record</h3>
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Match Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Venue</label>
                <input
                  type="text"
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {teamMap.get(editingMatch.teamAId)?.shortName ?? 'Team A'} Score
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editScoreA}
                    onChange={(e) => setEditScoreA(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl text-sm font-mono-tabular bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {teamMap.get(editingMatch.teamBId)?.shortName ?? 'Team B'} Score
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editScoreB}
                    onChange={(e) => setEditScoreB(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl text-sm font-mono-tabular bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Match Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as 'live' | 'completed')}
                  className="w-full min-h-[44px] px-3 rounded-xl text-sm bg-slate-50 dark:bg-[#07160F] border border-emerald-950/15 dark:border-emerald-400/20"
                >
                  <option value="live">Live / Ongoing</option>
                  <option value="completed">Completed (Counted in Standings)</option>
                </select>
              </div>
            </div>

            <div className="p-4 border-t border-emerald-950/10 dark:border-emerald-400/15 flex gap-3">
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                className="flex-1 min-h-[46px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-2 min-h-[46px] px-6 rounded-xl font-bold text-sm bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:text-[#04120B] text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Match Alert */}
      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0C2117] rounded-2xl p-6 border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl space-y-4">
            <h3 className="font-display text-xl font-bold">Delete This Match?</h3>
            <p className="text-sm text-slate-600 dark:text-emerald-200/80">
              All goals, assists, cards, and standings points from this fixture will be removed.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="flex-1 min-h-[44px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteMatch(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="flex-1 min-h-[44px] rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Alert */}
      {confirmClearAll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#0C2117] rounded-2xl p-6 border border-emerald-950/15 dark:border-emerald-400/20 shadow-2xl space-y-4">
            <h3 className="font-display text-xl font-bold">Clear All League Data?</h3>
            <p className="text-sm text-slate-600 dark:text-emerald-200/80">
              This removes all teams, players, and match history so you can start completely fresh.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="flex-1 min-h-[44px] rounded-xl font-semibold text-sm border border-emerald-950/15 dark:border-emerald-400/20"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClearAll(false);
                }}
                className="flex-1 min-h-[44px] rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white"
              >
                Clear Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
