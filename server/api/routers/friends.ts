import { createTRPCRouter, protectedProcedure } from "../trpc";
import { db } from "@/server/db/index";
import { friendships, profiles } from "@/server/db/schema";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, or } from "drizzle-orm";
import {
  AcceptRequestInput,
  RemoveFriendInput,
  SendRequestInput,
} from "@/server/models/inputs";
import type {
  Friend,
  FriendRequests,
  Friendship,
} from "@/server/models/responses";

/** Maps a Drizzle row to the Friendship response shape. */
function toFriendship(row: typeof friendships.$inferSelect): Friendship {
  return {
    requesterId: row.requesterId,
    addresseeId: row.addresseeId,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

/** True if the error is a Postgres unique violation (code 23505). */
function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

/** Matches a friendship row between two users, in either direction. */
function betweenUsers(a: string, b: string) {
  return or(
    and(eq(friendships.requesterId, a), eq(friendships.addresseeId, b)),
    and(eq(friendships.requesterId, b), eq(friendships.addresseeId, a)),
  );
}

export const friendsApiRouter = createTRPCRouter({
  getFriends: protectedProcedure.query(async ({ ctx }): Promise<Friend[]> => {
    const me = ctx.subject.id;

    // Join to the *other* person's profile, whichever side of the row they're on.
    const rows = await db
      .select({
        id: profiles.id,
        username: profiles.username,
        since: friendships.createdAt,
      })
      .from(friendships)
      .innerJoin(
        profiles,
        or(
          and(eq(friendships.requesterId, me), eq(profiles.id, friendships.addresseeId)),
          and(eq(friendships.addresseeId, me), eq(profiles.id, friendships.requesterId)),
        ),
      )
      .where(
        and(
          eq(friendships.status, "accepted"),
          or(eq(friendships.requesterId, me), eq(friendships.addresseeId, me)),
        ),
      )
      .orderBy(profiles.username);

    return rows.map((r) => ({
      id: r.id,
      username: r.username,
      since: r.since.toISOString(),
    }));
  }),

  getRequests: protectedProcedure.query(async ({ ctx }): Promise<FriendRequests> => {
    const me = ctx.subject.id;

    const [incoming, outgoing] = await Promise.all([
      db
        .select({
          requesterId: friendships.requesterId,
          username: profiles.username,
          createdAt: friendships.createdAt,
        })
        .from(friendships)
        .innerJoin(profiles, eq(profiles.id, friendships.requesterId))
        .where(and(eq(friendships.addresseeId, me), eq(friendships.status, "pending")))
        .orderBy(desc(friendships.createdAt)),

      db
        .select({
          addresseeId: friendships.addresseeId,
          username: profiles.username,
          createdAt: friendships.createdAt,
        })
        .from(friendships)
        .innerJoin(profiles, eq(profiles.id, friendships.addresseeId))
        .where(and(eq(friendships.requesterId, me), eq(friendships.status, "pending")))
        .orderBy(desc(friendships.createdAt)),
    ]);

    return {
      incoming: incoming.map((r) => ({
        requesterId: r.requesterId,
        username: r.username,
        createdAt: r.createdAt.toISOString(),
      })),
      outgoing: outgoing.map((r) => ({
        addresseeId: r.addresseeId,
        username: r.username,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }),

  sendRequest: protectedProcedure
    .input(SendRequestInput)
    .mutation(async ({ ctx, input }): Promise<Friendship> => {
      const me = ctx.subject.id;

      const [target] = await db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.username, input.username))
        .limit(1);

      if (!target) throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      if (target.id === me) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You can't send a friend request to yourself",
        });
      }

      const [existing] = await db
        .select({ status: friendships.status })
        .from(friendships)
        .where(betweenUsers(me, target.id))
        .limit(1);

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message:
            existing.status === "accepted"
              ? "You are already friends"
              : "A friend request already exists",
        });
      }

      try {
        const [row] = await db
          .insert(friendships)
          .values({ requesterId: me, addresseeId: target.id })
          .returning();

        if (!row) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Could not send request",
          });
        }
        return toFriendship(row);
      } catch (err) {
        // Two requests racing past the check above: the pair unique index catches it.
        if (isUniqueViolation(err)) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A friend request already exists",
          });
        }
        throw err;
      }
    }),

  acceptRequest: protectedProcedure
    .input(AcceptRequestInput)
    .mutation(async ({ ctx, input }): Promise<Friendship> => {
      const [row] = await db
        .update(friendships)
        .set({ status: "accepted" })
        .where(
          and(
            eq(friendships.requesterId, input.requesterId),
            eq(friendships.addresseeId, ctx.subject.id), // only the addressee can accept
            eq(friendships.status, "pending"),
          ),
        )
        .returning();

      if (!row) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Friend request not found" });
      }
      return toFriendship(row);
    }),

  remove: protectedProcedure
    .input(RemoveFriendInput)
    .mutation(async ({ ctx, input }): Promise<{ success: true }> => {
      const [row] = await db
        .delete(friendships)
        .where(betweenUsers(ctx.subject.id, input.userId))
        .returning({ requesterId: friendships.requesterId });

      if (!row) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Friendship not found" });
      }
      return { success: true };
    }),
});