import type { Theme, AlarmSound } from "./inputs"; 

type Profile = {
  id: string;
  username: string;
  theme: Theme;
  alarmSound: AlarmSound;
  totalWorkSecs: number;
  createdAt: string;
};

type UserSummary = { id: string; username: string };

type Task = {
  id: string;
  title: string;
  description: string | null;
  completed: boolean;
  createdAt: string;
};

type Session = {
  id: string;
  type: "work" | "break";
  durationSecs: number;
  createdAt: string;
};

type Friend = { id: string; username: string; since: string };

type FriendRequests = {
  incoming: { requesterId: string; username: string; createdAt: string }[];
  outgoing: { addresseeId: string; username: string; createdAt: string }[];
};

type Friendship = {
  requesterId: string;
  addresseeId: string;
  status: "pending" | "accepted";
  createdAt: string;
};

type Leaderboard = {
  leaderboard: { rank: number; userId: string; username: string; totalWorkSecs: number }[];
};
