import type { Theme, AlarmSound } from "./inputs"; 

export type Profile = {
  id: string;
  username: string;
  theme: Theme;
  alarmSound: AlarmSound;
  totalWorkSecs: number;
  createdAt: string;
};

export type UserSummary = { id: string; username: string };

export type Task = {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: string;
};

export type Session = {
  id: string;
  type: "work" | "break";
  durationSecs: number;
  createdAt: string;
};

export type Friend = { id: string; username: string; since: string };

export type FriendRequests = {
  incoming: { requesterId: string; username: string; createdAt: string }[];
  outgoing: { addresseeId: string; username: string; createdAt: string }[];
};

export type Friendship = {
  requesterId: string;
  addresseeId: string;
  status: "pending" | "accepted";
  createdAt: string;
};

export type Leaderboard = {
  leaderboard: { rank: number; userId: string; username: string; totalWorkSecs: number }[];
};
