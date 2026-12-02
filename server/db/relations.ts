/**
 * This file defines all of the relations between the tables in our database
 * schema using Drizzle's `defineRelations()` API (Relational Queries v2).
 *
 * Unlike the table definitions in `schema.ts`, relations do *not* change the
 * structure of the database. Instead, they tell Drizzle how tables connect so
 * that we can use the relational query API (`db.query.<table>.findMany(...)`)
 * to load nested data with `with: { ... }` and filter on related tables in
 * `where: { ... }`.
 *
 * All relations live in one place:
 * - `r.one.<table>({ from, to })` defines a relation to *one* row of another table.
 * - `r.many.<table>({ from, to })` defines a relation to *many* rows of another table.
 * - `.through(...)` defines a many-to-many relation that goes through a junction table.
 * - `alias` disambiguates multiple relations between the same pair of tables.
 */

import { defineRelations } from "drizzle-orm";
import * as schema from "./schema";

export const relations = defineRelations(schema, (r) => ({
    profiles: {
        tasks: r.many.tasks({
            from: r.profiles.id,
            to: r.tasks.userId,
        }),
        sessions: r.many.sessions({
            from: r.profiles.id,
            to: r.sessions.userId,
        }),
        requested: r.many.profiles({
            from: r.profiles.id.through(r.friendships.requesterId),
            to: r.profiles.id.through(r.friendships.addresseeId),
            alias: "requested",
        }),
        recieved: r.many.profiles({
            from: r.profiles.id.through(r.friendships.addresseeId),
            to: r.profiles.id.through(r.friendships.requesterId),
            alias: "recieved",
        }),
    },
    tasks: {
        owner: r.one.profiles({
            from: r.tasks.userId,
            to: r.profiles.id,
            optional: false,
        }),
    },
    sessions: {
        owner: r.one.profiles({
            from: r.sessions.userId,
            to: r.profiles.id,
            optional: false,
        }),
    },
    friendships: {
        requester: r.one.profiles({
            from: r.friendships.requesterId,
            to: r.profiles.id,
            optional: false,
        }),
        addressee: r.one.profiles({
            from: r.friendships.addresseeId,
            to: r.profiles.id,
            optional: false,
        }),
    },
}));