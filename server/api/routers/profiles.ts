import { createTRPCRouter, protectedProcedure, publicProcedure } from "../trpc";
import { Profile } from "@/server/models/responses";
import { db } from "@/server/db/index";
import { profiles } from "@/server/db/schema";
import { TRPCError } from "@trpc/server";
import { eq, and, ilike, ne } from 'drizzle-orm'
import {
  ALARM_SOUNDS,
  THEMES,
  SearchUsersInput,
  CreateProfileInput,
  UpdateProfileInput,
  UsernameAvailableInput
} from "@/server/models/inputs";
import type { UserSummary } from "@/server/models/responses";

const SEARCH_LIMIT = 10;

/** Maps a Drizzle row to the Profile response shape. */
function toProfile(row: typeof profiles.$inferSelect): Profile {
  return {
    id: row.id,
    username: row.username,
    theme: row.theme,
    alarmSound: row.alarmSound,
    totalWorkSecs: Math.floor(row.totalWorkSecs / 60),
    createdAt: row.createdAt.toISOString(),
  };
}

/** True if the error is a Postgres unique violation (code 23505). */
function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}

export const profilesApiRouter = createTRPCRouter({
  getOptions: publicProcedure.query(() => ({
    themes: [...THEMES],
    alarm_sounds: [...ALARM_SOUNDS],
  })),

  getMine: protectedProcedure.query(async ({ ctx }): Promise<Profile> => {
    const [row] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, ctx.subject.id))
      .limit(1);

    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found" });
    return toProfile(row);
  }),

  create: protectedProcedure
  .input(CreateProfileInput)
  .mutation(async ({ ctx, input }): Promise<Profile> => {
    try {
      const [row] = await db
        .insert(profiles)
        .values({
          id: ctx.subject.id, // always from the auth context, never from client input
          username: input.username,
        })
        .returning();

      if (!row) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Could not create profile" });
      return toProfile(row);
    } catch (err) {
      if (isUniqueViolation(err)) {
        // 23505 covers both a taken username and a profile that already exists for this user
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username is already taken, or you already have a profile",
        });
      }
      throw err;
    }
  }),

  update: protectedProcedure
    .input(UpdateProfileInput)
    .mutation(async ({ ctx, input }): Promise<Profile> => {
      try {
        const [row] = await db
          .update(profiles)
          .set({
            username: input.username,
            theme: input.theme,
            alarmSound: input.alarmSound,
          })
          .where(eq(profiles.id, ctx.subject.id))
          .returning();

        if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Profile not found" });
        return toProfile(row);
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new TRPCError({ code: "CONFLICT", message: "Username is already taken" });
        }
        throw err;
      }
    }),

  search: protectedProcedure
    .input(SearchUsersInput)
    .query(async ({ ctx, input }): Promise<UserSummary[]> => {
      // Escape LIKE wildcards so "_" and "%" in the input match literally.
      const escaped = input.username.replace(/[\\%_]/g, "\\$&");

      return db
        .select({ id: profiles.id, username: profiles.username })
        .from(profiles)
        .where(
          and(
            ilike(profiles.username, `${escaped}%`),
            ne(profiles.id, ctx.subject.id),
          ),
        )
        .orderBy(profiles.username)
        .limit(SEARCH_LIMIT);
    }),
    usernameAvailable: publicProcedure
      .input(UsernameAvailableInput)
      .query(async ({ input }) => {
        const [row] = await db
          .select({ id: profiles.id })
          .from(profiles)
          .where(eq(profiles.username, input.username))
          .limit(1);
        return { available: !row };
      }),
});