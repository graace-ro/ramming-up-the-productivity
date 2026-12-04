import { createTRPCRouter, protectedProcedure } from "../trpc";
import { db } from "@/server/db/index";
import { friendships, profiles } from "@/server/db/schema";
import { and, eq, inArray, or } from "drizzle-orm";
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

    const people = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        totalWorkSecs: profiles.totalWorkSecs,
      })
      .from(profiles)
      .where(inArray(profiles.id, [...ids]));

    // Sort by total descending; ties are ordered by username.
    const sorted = people
      .map((p) => ({
        userId: p.id,
        username: p.username,
        totalWorkSecs: p.totalWorkSecs,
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