import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { healthApiRouter } from "./routers/health";
import { sessionsApiRouter } from "./routers/sessions";
import { profilesApiRouter } from "@/server/api/routers/profiles";

export const appRouter = createTRPCRouter({
    health: healthApiRouter,
    sessions: sessionsApiRouter,
    profiles: profilesApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);