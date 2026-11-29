import { sql } from "drizzle-orm";
import { timestamptz } from "drizzle-orm/gel-core";
import {
  boolean,
  check,
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
  pgEnum,
  timestamp
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

export const themeEnum = pgEnum("theme", ["classic", "dark", "ocean", "forest", "sunset"]);
export const alarmEnum = pgEnum("alarmSound", ["ring", "chime", "digital", "birds", "gong"]);
export const sessionEnum = pgEnum("sessionType", ["work", "break"]);
export const friendsipEnum = pgEnum("friendshipStatus", ["accepted", "declined", "pending"]);

/** user table. */
export const usersTable = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    username: text("username").notNull().unique("users_username_key"),
    theme: themeEnum("theme_option").notNull().default("classic"),
    alarmSound: alarmEnum("alarm_sound").notNull().default("ring"),
    totalWorkSeconds: integer("total_work_seconds").notNull().default(0),
    createdAt: timestamp("created_at", {withTimezone: true}).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: "users_id_fkey",
      columns: [t.id],
      foreignColumns: [authUsers.id],
    }),
  ],
).enableRLS();


/** task table. */
export const tasksTable = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => usersTable.id),
  title: text("title").notNull(),
  description: text("description"),
  completed: boolean("completed").notNull().default(false),
  createdAt: timestamp("created_at", {withTimezone: true}).notNull().defaultNow(),
}).enableRLS();

/** session table. */
export const sessionTable = pgTable(
  "session",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id),
    type: sessionEnum("session_type").notNull(),
    durationSeconds: integer("duration_secs").notNull(),
    createdAt: timestamp("created_at", {withTimezone: true}).notNull().defaultNow(),
  },
  (t) => [
    check("session_duration_seconds_check", sql`${t.durationSeconds} > 0`),
  ],
).enableRLS();

/** friendship table. */
export const friendshipTable = pgTable(
  "friendship",
  {
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => usersTable.id),
    addresseeId: uuid("addressee_id")
      .notNull()
      .references(() => usersTable.id),
    status: friendsipEnum("friendship_status").notNull().default("pending"),
    createdAt: timestamp("created_at", {withTimezone: true}).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.requesterId, t.addresseeId] }),
    check("friendship_status_check", sql`${t.status} in ('pending', 'accepted')`),
    check("friendship_different_users_check", sql`${t.requesterId} <> ${t.addresseeId}`),
  ],
).enableRLS();

