import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

/** user table. */
export const usersTable = pgTable(
  "users",
  {
    id: uuid("id").primaryKey(),
    username: text("username").notNull().unique("users_username_key"),
    alarmSound: text("alarm_sound").notNull().default("ring"),
    theme: text("theme").notNull().default("light"),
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
  description: text("description").notNull(),
  completed: boolean("completed").notNull().default(false),
}).enableRLS();

/** session table. */
export const sessionTable = pgTable(
  "session",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => usersTable.id),
    durationSeconds: integer("duration_seconds").notNull(),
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
    status: text("status").notNull().default("pending"),
  },
  (t) => [
    primaryKey({ columns: [t.requesterId, t.addresseeId] }),
    check("friendship_status_check", sql`${t.status} in ('pending', 'accepted')`),
    check("friendship_different_users_check", sql`${t.requesterId} <> ${t.addresseeId}`),
  ],
).enableRLS();

