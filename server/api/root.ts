/**
 * Primary tRPC router. Register each feature router here.
 *
 * Based on the COMP 426 A05 (Oriole) starter by Ajay Gandecha (MIT).
 */

import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { healthApiRouter } from "./routers/health";
import { profilesApiRouter } from "@/server/api/routers/profiles";

/** Primary router for the API server. */
export const appRouter = createTRPCRouter({
  health: healthApiRouter,
  profiles: profilesApiRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);

