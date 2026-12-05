import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { healthApiRouter } from "./routers/health";
import { sessionsApiRouter } from "./routers/sessions";
import { leaderboardApiRouter } from "./routers/leaderboard";
import { profilesApiRouter } from "@/server/api/routers/profiles";
import { friendsApiRouter } from "@/server/api/routers/friends";

export const appRouter = createTRPCRouter({
    health: healthApiRouter,
    sessions: sessionsApiRouter,
    leaderboard: leaderboardApiRouter,
    profiles: profilesApiRouter,
    friends: friendsApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);