export type PlayerPosition = 'Forward' | 'Midfielder' | 'Defender' | 'Goalkeeper';

export type CrestStyle = 'shield' | 'circle' | 'diamond' | 'stripes' | 'star' | 'chevron';

export interface Team {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  crestStyle: CrestStyle;
  createdAt: number;
}

export interface Player {
  id: string;
  teamId: string;
  name: string;
  position: PlayerPosition;
  jerseyNumber: number;
  avatarUrl?: string;
}

export type MatchEventType = 'goal' | 'yellow_card' | 'red_card';

export interface MatchEvent {
  id: string;
  type: MatchEventType;
  teamId: string;
  playerId: string;
  assistPlayerId?: string;
  minute: number;
  createdAt: number;
}

export type MatchStatus = 'live' | 'completed';

export interface Match {
  id: string;
  title: string;
  venue: string;
  teamAId: string;
  teamBId: string;
  scoreA: number;
  scoreB: number;
  durationMinutes: number;
  status: MatchStatus;
  timerRunning: boolean;
  timerStartedAt: number | null;
  accumulatedMs: number;
  events: MatchEvent[];
  createdAt: number;
  endedAt: number | null;
}

export interface AppDataState {
  teams: Team[];
  players: Player[];
  matches: Match[];
  darkMode: boolean;
  updatedAt: number;
}

export interface StandingsRow {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface PlayerStatSummary {
  player: Player;
  team: Team | undefined;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  goals: number;
  assists: number;
  yellowCards: number;
  redCards: number;
  cleanSheets: number;
  goalsConceded: number;
}

export type ActiveTab = 'home' | 'matches' | 'leaderboard' | 'teams' | 'settings';
