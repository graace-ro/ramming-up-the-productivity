import { createTRPCRouter, protectedProcedure } from "../trpc";
import { db } from "@/server/db/index";
import { friendships, profiles, sessions } from "@/server/db/schema";
import { and, eq, gte, inArray, or, sql, sum } from "drizzle-orm";
import type { Leaderboard } from "@/server/models/responses";

export const leaderboardApiRouter = createTRPCRouter({
  get: protectedProcedure.query(async ({ ctx }): Promise<Leaderboard> => {
    const me = ctx.subject.id;

    const rows = await db
      .select({
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
      })
      .from(friendships)
      .where(
        and(
          eq(friendships.status, "accepted"),
          or(eq(friendships.requesterId, me), eq(friendships.addresseeId, me)),
        ),
      );

    // Start with me so a user with no friends still sees themselves.
    const ids = new Set<string>([me]);
    for (const r of rows) {
      ids.add(r.requesterId === me ? r.addresseeId : r.requesterId);
    }

    const weekStart = sql`
  date_trunc('week', now() AT TIME ZONE 'America/New_York')
  AT TIME ZONE 'America/New_York'
`;

    const people = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        totalWorkSecs: sum(sessions.durationSecs),
      })
      .from(profiles)
      .leftJoin(
        sessions,
        and(
          eq(sessions.userId, profiles.id),
          eq(sessions.type, "work"),
          gte(sessions.createdAt, weekStart),
        ),
      )
  .where(inArray(profiles.id, [...ids]))
  .groupBy(profiles.id, profiles.username);

    // Sort by total descending; ties are ordered by username.
    const sorted = people
      .map((p) => ({
        userId: p.id,
        username: p.username,
        totalWorkSecs: Number(p.totalWorkSecs ?? 0),
      }))
      .sort(
        (a, b) =>
          b.totalWorkSecs - a.totalWorkSecs ||
          a.username.localeCompare(b.username),
      );

    // Ties share a rank, and the next rank skips ahead (1, 1, 3).
    let rank = 0;
    const leaderboard = sorted.map((entry, i) => {
      if (i === 0 || entry.totalWorkSecs !== sorted[i - 1]!.totalWorkSecs) {
        rank = i + 1;
      }
      return { rank, ...entry };
    });

    return { leaderboard };
  }),
});

// restarts every week
