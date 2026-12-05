"use client";

import { useState, type SubmitEvent } from "react";
import { api } from "@/utils/trpc/api";

type Task = {
    id: string;
    title: string;
    description: string | null;
    completed: boolean;
};

export default function TaskList() {
    const utils = api.useUtils();
    const tasks = api.tasks.getAll.useQuery();

    // After any change, refetch the list so the UI updates without a reload.
    const refresh = () => utils.tasks.getAll.invalidate();
    const createTask = api.tasks.create.useMutation({ onSuccess: refresh });
    const updateTask = api.tasks.update.useMutation({ onSuccess: refresh });
    const deleteTask = api.tasks.delete.useMutation({ onSuccess: refresh });

    // "Add task" form state
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");

    // Which task is being edited, and its draft values
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");

    const addTask = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!title.trim()) return; // title is required
        createTask.mutate(
            { title, description: description.trim() || undefined },
            {
                onSuccess: () => {
                    setTitle("");
                    setDescription("");
                },
            },
        );
    };

    const startEditing = (task: Task) => {
        setEditingId(task.id);
        setEditTitle(task.title);
        setEditDescription(task.description ?? "");
    };

    const saveEdit = (e: SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!editingId || !editTitle.trim()) return;
        updateTask.mutate(
            {
                id: editingId,
                title: editTitle,
                description: editDescription.trim() || null, // empty clears it
            },
            { onSuccess: () => setEditingId(null) },
        );
    };

    const inputClass =
        "w-full rounded-lg border border-white/70 bg-white/90 px-3 py-2 text-slate-900";
    const smallButton =
        "rounded-lg bg-white px-3 py-1 text-sm font-bold text-[#244B68] disabled:opacity-50";

    return (
        <section className="w-full rounded-2xl border border-white/70 p-4 text-white">
            <h2 className="mb-3 text-lg font-bold">Tasks</h2>

            {/* Add a task */}
            <form onSubmit={addTask} className="mb-4 space-y-2">
                <input
                    className={inputClass}
                    placeholder="Title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    maxLength={200}
                />
                <textarea
                    className={inputClass}
                    placeholder="Description (optional)"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={2000}
                />
                <button
                    type="submit"
                    className={smallButton}
                    disabled={createTask.isPending || !title.trim()}
                >
                    {createTask.isPending ? "Adding…" : "Add task"}
                </button>
            </form>

            {/* The list */}
            {tasks.isPending && <p>Loading tasks…</p>}
            {tasks.isError && <p>Could not load tasks.</p>}
            {tasks.data?.length === 0 && (
                <p className="text-white/80">No tasks yet. Add one above!</p>
            )}

            <ul className="max-h-80 space-y-2 overflow-y-auto">
                {tasks.data?.map((task) =>
                    editingId === task.id ? (
                        <li key={task.id} className="rounded-lg bg-white/10 p-2">
                            <form onSubmit={saveEdit} className="space-y-2">
                                <input
                                    className={inputClass}
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    required
                                    maxLength={200}
                                />
                                <textarea
                                    className={inputClass}
                                    rows={2}
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    maxLength={2000}
                                />
                                <div className="flex gap-2">
                                    <button type="submit" className={smallButton} disabled={updateTask.isPending}>
                                        Save
                                    </button>
                                    <button type="button" className={smallButton} onClick={() => setEditingId(null)}>
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </li>
                    ) : (
                        <li key={task.id} className="flex items-start gap-3 rounded-lg bg-white/10 p-2">
                            <input
                                type="checkbox"
                                className="mt-1 size-4"
                                checked={task.completed}
                                onChange={() =>
                                    updateTask.mutate({ id: task.id, completed: !task.completed })
                                }
                                aria-label={`Mark "${task.title}" as ${task.completed ? "not done" : "done"}`}
                            />
                            <div className="min-w-0 flex-1">
                                <p className={`break-words font-semibold ${task.completed ? "line-through opacity-60" : ""}`}>
                                    {task.title}
                                </p>
                                {task.description && (
                                    <p className="break-words text-sm text-white/80">{task.description}</p>
                                )}
                            </div>
                            <button type="button" className={smallButton} onClick={() => startEditing(task)}>
                                Edit
                            </button>
                            <button
                                type="button"
                                className={smallButton}
                                onClick={() => deleteTask.mutate({ id: task.id })}
                                disabled={deleteTask.isPending}
                            >
                                Delete
                            </button>
                        </li>
                    ),
                )}
            </ul>
        </section>
    );
}
