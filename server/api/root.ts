import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { healthApiRouter } from "./routers/health";
import { sessionsApiRouter } from "./routers/sessions";
import { leaderboardApiRouter } from "./routers/leaderboard";
import { profilesApiRouter } from "@/server/api/routers/profiles";
import { friendsApiRouter } from "@/server/api/routers/friends";
import { tasksApiRouter } from "@/server/api/routers/tasks";

export const appRouter = createTRPCRouter({
    health: healthApiRouter,
    sessions: sessionsApiRouter,
    leaderboard: leaderboardApiRouter,
    profiles: profilesApiRouter,
    friends: friendsApiRouter,
    tasks: tasksApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);