/**
 * This file defines the entire database schema (all tables).
 *
 * Relations between these tables are defined separately in `relations.ts`
 * using Drizzle's `defineRelations()` API.
 *
 * To turn this file into a SQL migration in `supabase/migrations`, run:
 * ```
 * npx drizzle-kit generate
 * ```
 */

import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
  uniqueIndex,
  pgEnum,
  timestamp,
  pgPolicy
} from "drizzle-orm/pg-core";
import { authUsers, authenticatedRole, authUid } from "drizzle-orm/supabase";

/* Enums for various fields in the database. */
import { THEMES, ALARM_SOUNDS } from "@/server/models/inputs";
export const themeOption = pgEnum("theme_option", THEMES);
export const alarmOption = pgEnum("alarm_option", ALARM_SOUNDS);
export const sessionType = pgEnum("session_type", ["work", "break"]);
export const friendshipStatus = pgEnum("friendship_status", ["pending", "accepted"]);

/* Tables */
/** profiles table: one row per user; same id as the Supabase Auth user. */
export const profiles = pgTable.withRLS(
  "profiles",
  {
    id: uuid("id").primaryKey().references(() => authUsers.id, { onDelete: "cascade" }),
    username: text("username").notNull().unique(),
    theme: themeOption("theme").notNull().default("classic"),
    alarmSound: alarmOption("alarm_sound").notNull().default("bell"),
    totalWorkSecs: integer("total_work_secs").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    pgPolicy("profiles_select_authenticated", {
      for: "select",
      to: authenticatedRole,
      using: sql`true`,
    }),
    pgPolicy("profiles_insert_own", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${t.id} = ${authUid}`,
    }),
    pgPolicy("profiles_update_own", {
      for: "update",
      to: authenticatedRole,
      using: sql`${t.id} = ${authUid}`,
      withCheck: sql`${t.id} = ${authUid}`,
    }),
  ],
);

/** task table: a user's to-do items. */
export const tasks = pgTable.withRLS("tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
},
(t) => [
    pgPolicy("tasks_own_rows", {
      for: "all",
      to: authenticatedRole,
      using: sql`${t.userId} = ${authUid}`,
      withCheck: sql`${t.userId} = ${authUid}`,
    }),
  ],
);

/** session table: finished timer sessions. */
export const sessions = pgTable.withRLS(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    type: sessionType("type").notNull(),
    durationSecs: integer("duration_secs").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("sessions_duration_secs_check", sql`${t.durationSecs} > 0`), 
    pgPolicy("sessions_own_rows", {
    for: "all",
    to: authenticatedRole,
    using: sql`${t.userId} = ${authUid}`,
    withCheck: sql`${t.userId} = ${authUid}`,
  }),],
);

/** friendship table: join table linking users to users. */
export const friendships = pgTable.withRLS(
  "friendships",
  {
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    addresseeId: uuid("addressee_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    status: friendshipStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    primaryKey({ columns: [t.requesterId, t.addresseeId] }),
    check("friendships_not_self", sql`${t.requesterId} <> ${t.addresseeId}`),
    uniqueIndex("friendships_pair_unique_idx").on(sql`least(${t.requesterId}, ${t.addresseeId}), greatest(${t.requesterId}, ${t.addresseeId})`),
    pgPolicy("friendships_select_party", {
    for: "select",
    to: authenticatedRole,
    using: sql`${t.requesterId} = ${authUid} or ${t.addresseeId} = ${authUid}`,
    }),
    pgPolicy("friendships_insert_as_requester", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${t.requesterId} = ${authUid} and ${t.status} = 'pending'`,
    }),
    pgPolicy("friendships_accept_as_addressee", {
      for: "update",
      to: authenticatedRole,
      using: sql`${t.addresseeId} = ${authUid}`,
      withCheck: sql`${t.addresseeId} = ${authUid}`,
    }),
    pgPolicy("friendships_delete_party", {
      for: "delete",
      to: authenticatedRole,
      using: sql`${t.requesterId} = ${authUid} or ${t.addresseeId} = ${authUid}`,
    }),
  ],
);

