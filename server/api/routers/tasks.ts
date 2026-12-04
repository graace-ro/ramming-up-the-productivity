import { createTRPCRouter, protectedProcedure } from "../trpc";
import { db } from "@/server/db/index";
import { tasks } from "@/server/db/schema";
import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import {
  CreateTaskInput,
  IdInput,
  UpdateTaskInput,
} from "@/server/models/inputs";
import type { Task } from "@/server/models/responses";

/** Maps a Drizzle row to the Task response shape. */
function toTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    completed: row.completed,
    createdAt: row.createdAt.toISOString(),
  };
}

export const tasksApiRouter = createTRPCRouter({
  getAll: protectedProcedure.query(async ({ ctx }): Promise<Task[]> => {
    const rows = await db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, ctx.subject.id))
      .orderBy(desc(tasks.createdAt));

    return rows.map(toTask);
  }),

  create: protectedProcedure
    .input(CreateTaskInput)
    .mutation(async ({ ctx, input }): Promise<Task> => {
      const [row] = await db
        .insert(tasks)
        .values({
          userId: ctx.subject.id, // from the auth context, never from client input
          title: input.title,
          description: input.description,
        })
        .returning();

      if (!row) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Could not create task",
        });
      }
      return toTask(row);
    }),

  update: protectedProcedure
    .input(UpdateTaskInput)
    .mutation(async ({ ctx, input }): Promise<Task> => {
      const { id, ...patch } = input;

      const [row] = await db
        .update(tasks)
        .set(patch) // undefined fields are skipped; description: null clears it
        .where(and(eq(tasks.id, id), eq(tasks.userId, ctx.subject.id)))
        .returning();

      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
      return toTask(row);
    }),

  delete: protectedProcedure
    .input(IdInput)
    .mutation(async ({ ctx, input }): Promise<{ success: true }> => {
      const [row] = await db
        .delete(tasks)
        .where(and(eq(tasks.id, input.id), eq(tasks.userId, ctx.subject.id)))
        .returning({ id: tasks.id });

      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found" });
      return { success: true };
    }),
});