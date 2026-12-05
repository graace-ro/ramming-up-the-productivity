"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/utils/trpc/api";

const card = "rounded-2xl border bg-card p-4 text-card-foreground shadow-sm";
const button =
    "rounded-lg border px-3 py-1 text-sm font-semibold hover:bg-muted disabled:opacity-50";
const primaryButton =
    "rounded-lg bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground disabled:opacity-50";

export default function FriendsPage() {
    const utils = api.useUtils();

    // ---------- Search (debounced) ----------
    const [query, setQuery] = useState("");
    const [debouncedQuery, setDebouncedQuery] = useState("");

    // Wait 300 ms after the user stops typing before searching,
    // so we don't call the API on every keystroke.
    useEffect(() => {
        const id = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
        return () => window.clearTimeout(id);
    }, [query]);

    const search = api.profiles.search.useQuery(
        { username: debouncedQuery },
        { enabled: debouncedQuery.length > 0 }, // don't search for ""
    );

    // ---------- Lists ----------
    const friends = api.friends.getFriends.useQuery(undefined, { refetchInterval: 5000 });
    const requests = api.friends.getRequests.useQuery(undefined, { refetchInterval: 5000 });

    // ---------- Feedback message ----------
    const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

    // After any change, refetch every friends list (and the leaderboard,
    // since it depends on who your friends are).
    const refresh = () => {
        void utils.friends.invalidate();
        void utils.leaderboard.invalidate();
    };
    const showError = (err: { message: string }) =>
        setMessage({ text: err.message, isError: true });

    // ---------- Mutations ----------
    const sendRequest = api.friends.sendRequest.useMutation({
        onSuccess: (_row, input) => {
            setMessage({ text: `Friend request sent to ${input.username}`, isError: false });
            refresh();
        },
        onError: showError,
    });

    const acceptRequest = api.friends.acceptRequest.useMutation({
        onSuccess: refresh,
        onError: showError,
    });

    const removeFriendship = api.friends.remove.useMutation({
        onSuccess: refresh,
        onError: showError,
    });

    const busy =
        sendRequest.isPending || acceptRequest.isPending || removeFriendship.isPending;

    return (
        <main className="mx-auto w-full max-w-2xl space-y-4 p-4">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold">Friends</h1>
                <Link href="/" className={button}>
                    Back to timer
                </Link>
            </div>

            {message && (
                <p
                    role="status"
                    className={`rounded-lg px-3 py-2 text-sm ${message.isError ? "bg-red-100 text-red-900" : "bg-green-100 text-green-900"
                        }`}
                >
                    {message.text}
                </p>
            )}

            {/* ---------- Find people ---------- */}
            <section className={card}>
                <h2 className="mb-2 text-lg font-bold">Find people</h2>
                <input
                    className="w-full rounded-lg border bg-background p-2 text-foreground"
                    placeholder="Search by username…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />
                {debouncedQuery && search.isPending && <p className="mt-2 text-sm">Searching…</p>}
                {search.data?.length === 0 && (
                    <p className="mt-2 text-sm text-muted-foreground">No users found.</p>
                )}
                <ul className="mt-2 divide-y">
                    {search.data?.map((user) => (
                        <li key={user.id} className="flex items-center justify-between py-2">
                            <span>{user.username}</span>
                            <button
                                type="button"
                                className={primaryButton}
                                disabled={busy}
                                onClick={() => sendRequest.mutate({ username: user.username })}
                            >
                                Add friend
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            {/* ---------- Requests ---------- */}
            <section className={card}>
                <h2 className="mb-2 text-lg font-bold">Friend requests</h2>
                {requests.isPending && <p className="text-sm">Loading…</p>}
                {requests.isError && <p className="text-sm">Could not load requests.</p>}

                {requests.data && (
                    <>
                        <h3 className="mt-2 text-sm font-semibold text-muted-foreground">Incoming</h3>
                        {requests.data.incoming.length === 0 && <p className="text-sm">None</p>}
                        <ul className="divide-y">
                            {requests.data.incoming.map((r) => (
                                <li key={r.requesterId} className="flex items-center justify-between gap-2 py-2">
                                    <span>{r.username}</span>
                                    <div className="flex gap-2">
                                        <button
                                            type="button"
                                            className={primaryButton}
                                            disabled={busy}
                                            onClick={() => acceptRequest.mutate({ requesterId: r.requesterId })}
                                        >
                                            Accept
                                        </button>
                                        <button
                                            type="button"
                                            className={button}
                                            disabled={busy}
                                            onClick={() => removeFriendship.mutate({ userId: r.requesterId })}
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <h3 className="mt-4 text-sm font-semibold text-muted-foreground">Sent</h3>
                        {requests.data.outgoing.length === 0 && <p className="text-sm">None</p>}
                        <ul className="divide-y">
                            {requests.data.outgoing.map((r) => (
                                <li key={r.addresseeId} className="flex items-center justify-between gap-2 py-2">
                                    <span>{r.username}</span>
                                    <button
                                        type="button"
                                        className={button}
                                        disabled={busy}
                                        onClick={() => removeFriendship.mutate({ userId: r.addresseeId })}
                                    >
                                        Cancel
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </section>

            {/* ---------- Friends ---------- */}
            <section className={card}>
                <h2 className="mb-2 text-lg font-bold">Your friends</h2>
                {friends.isPending && <p className="text-sm">Loading…</p>}
                {friends.isError && <p className="text-sm">Could not load friends.</p>}
                {friends.data?.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                        No friends yet. Search for someone above!
                    </p>
                )}
                <ul className="divide-y">
                    {friends.data?.map((f) => (
                        <li key={f.id} className="flex items-center justify-between gap-2 py-2">
                            <span>
                                {f.username}
                                <span className="ml-2 text-xs text-muted-foreground">
                                    since {new Date(f.since).toLocaleDateString()}
                                </span>
                            </span>
                            <button
                                type="button"
                                className={button}
                                disabled={busy}
                                onClick={() => removeFriendship.mutate({ userId: f.id })}
                            >
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
        </main>
    );
}
