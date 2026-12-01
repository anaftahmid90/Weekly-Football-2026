import {
  Match,
  Player,
  PlayerStatSummary,
  StandingsRow,
  Team,
} from '../types/football';

export function getMatchElapsedMs(match: Match, nowMs: number = Date.now()): number {
  if (match.timerRunning && match.timerStartedAt !== null) {
    return Math.max(0, match.accumulatedMs + (nowMs - match.timerStartedAt));
  }
  return Math.max(0, match.accumulatedMs);
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getCurrentMatchMinute(match: Match, nowMs: number = Date.now()): number {
  const elapsedMs = getMatchElapsedMs(match, nowMs);
  const rawMinute = Math.floor(elapsedMs / 60000) + 1;
  return Math.max(1, rawMinute);
}

export function computeStandings(teams: Team[], matches: Match[]): StandingsRow[] {
  const table = new Map<string, StandingsRow>();

  for (const team of teams) {
    table.set(team.id, {
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }

  for (const match of matches) {
    if (match.status !== 'completed') continue;
    const rowA = table.get(match.teamAId);
    const rowB = table.get(match.teamBId);
    if (!rowA || !rowB) continue;

    rowA.played += 1;
    rowB.played += 1;
    rowA.goalsFor += match.scoreA;
    rowA.goalsAgainst += match.scoreB;
    rowB.goalsFor += match.scoreB;
    rowB.goalsAgainst += match.scoreA;

    if (match.scoreA > match.scoreB) {
      rowA.won += 1;
      rowA.points += 3;
      rowB.lost += 1;
    } else if (match.scoreB > match.scoreA) {
      rowB.won += 1;
      rowB.points += 3;
      rowA.lost += 1;
    } else {
      rowA.drawn += 1;
      rowB.drawn += 1;
      rowA.points += 1;
      rowB.points += 1;
    }
  }

  const rows = Array.from(table.values()).map((row) => ({
    ...row,
    goalDifference: row.goalsFor - row.goalsAgainst,
  }));

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference) return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.name.localeCompare(b.team.name);
  });

  return rows;
}

export function computePlayerStats(
  players: Player[],
  teams: Team[],
  matches: Match[],
): PlayerStatSummary[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const completedMatches = matches.filter((m) => m.status === 'completed');

  return players.map((player) => {
    let matchesPlayed = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let cleanSheets = 0;
    let goalsConceded = 0;

    for (const match of completedMatches) {
      const isTeamA = match.teamAId === player.teamId;
      const isTeamB = match.teamBId === player.teamId;
      if (!isTeamA && !isTeamB) continue;

      matchesPlayed += 1;
      const teamGoals = isTeamA ? match.scoreA : match.scoreB;
      const oppGoals = isTeamA ? match.scoreB : match.scoreA;

      if (teamGoals > oppGoals) wins += 1;
      else if (teamGoals < oppGoals) losses += 1;
      else draws += 1;

      if (player.position === 'Goalkeeper') {
        goalsConceded += oppGoals;
        if (oppGoals === 0) {
          cleanSheets += 1;
        }
      }
    }

    let goals = 0;
    let assists = 0;
    let yellowCards = 0;
    let redCards = 0;

    for (const match of matches) {
      for (const ev of match.events) {
        if (ev.type === 'goal') {
          if (ev.playerId === player.id) goals += 1;
          if (ev.assistPlayerId === player.id) assists += 1;
        } else if (ev.type === 'yellow_card' && ev.playerId === player.id) {
          yellowCards += 1;
        } else if (ev.type === 'red_card' && ev.playerId === player.id) {
          redCards += 1;
        }
      }
    }

    const winRate = matchesPlayed > 0 ? Math.round((wins / matchesPlayed) * 100) : 0;

    return {
      player,
      team: teamMap.get(player.teamId),
      matchesPlayed,
      wins,
      draws,
      losses,
      winRate,
      goals,
      assists,
      yellowCards,
      redCards,
      cleanSheets,
      goalsConceded,
    };
  });
}

export function formatRelativeDate(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function encodeShareSnapshot(
  match: Match,
  teamA: Team | undefined,
  teamB: Team | undefined,
  players: Player[],
): string {
  const relevantPlayers = players.filter(
    (p) => p.teamId === match.teamAId || p.teamId === match.teamBId,
  );
  const payload = {
    match,
    teams: [teamA, teamB].filter(Boolean),
    players: relevantPlayers,
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeShareSnapshot(encoded: string): {
  match: Match;
  teams: Team[];
  players: Player[];
} | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json);
    if (parsed && parsed.match && Array.isArray(parsed.teams) && Array.isArray(parsed.players)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export function buildLiveShareUrl(
  match: Match,
  teamA: Team | undefined,
  teamB: Team | undefined,
  players: Player[],
): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('live', match.id);
  url.searchParams.set('snap', encodeShareSnapshot(match, teamA, teamB, players));
  return url.toString();
}
