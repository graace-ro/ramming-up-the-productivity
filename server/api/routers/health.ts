/**
 * Small router used to check that tRPC is wired up end to end.
 * Feature routers (profiles, tasks, sessions, friends, leaderboard) get
 * their own files next to this one and are registered in `root.ts`.
 */

import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";

export const healthApiRouter = createTRPCRouter({
    /** Public: returns `{ ok: true }` so you can test the API without logging in. */
    ping: publicProcedure.query(() => ({ ok: true, time: new Date() })),

    /** Protected: returns the signed-in user's id, or UNAUTHORIZED. */
    whoami: protectedProcedure.query(({ ctx }) => ({ userId: ctx.subject.id })),
});