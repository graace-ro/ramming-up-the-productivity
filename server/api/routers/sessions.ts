import { createTRPCRouter, protectedProcedure } from "../trpc";
import { db } from "@/server/db";
import { sessions } from "@/server/db/schema";
import { CreateSessionInput } from "@/server/models/inputs";
import { and, desc, eq, sum } from "drizzle-orm";

export const sessionsApiRouter = createTRPCRouter({
    totalStudyTime: protectedProcedure.query(async ({ ctx }) => {
    const [result] = await db
        .select({ total: sum(sessions.durationSecs) })
        .from(sessions)
        .where(
            and(
                eq(sessions.userId, ctx.subject.id),
                eq(sessions.type, "work"),
            ),
        );

    return { totalWorkSecs: Number(result?.total ?? 0) };
}),
    recent: protectedProcedure.query(async ({ ctx }) => {
    const rows = await db
        .select({
            id: sessions.id,
            type: sessions.type,
            durationSecs: sessions.durationSecs,
            createdAt: sessions.createdAt,
        })
        .from(sessions)
        .where(eq(sessions.userId, ctx.subject.id))
        .orderBy(desc(sessions.createdAt))
        .limit(10);

    return rows.map((session) => ({
        ...session,
        createdAt: session.createdAt.toISOString(),
    }));
}),
    create: protectedProcedure
        .input(CreateSessionInput)
        .mutation(async ({ ctx, input }) => {
            await db.insert(sessions).values({
                userId: ctx.subject.id,
                type: input.type,
                durationSecs: input.durationSecs,
            });

            return { success: true };
        }),
});