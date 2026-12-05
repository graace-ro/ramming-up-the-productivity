"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";

function formatStudyTime(seconds: number) {
    const totalMinutes = Math.floor(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    return `${hours} hr ${minutes} min`;
}

export default function Leaderboard() {
    const [supabase] = useState(() => createSupabaseComponentClient());
    const [userId, setUserId] = useState<string | null>(null);
    const { data, isPending, isError } = api.leaderboard.get.useQuery();

    useEffect(() => {
        void supabase.auth.getUser().then(({ data }) => {
            setUserId(data.user?.id ?? null);
        });
    }, [supabase]);

    if (isPending) return <p className="mt-4">Loading leaderboard…</p>;
    if (isError) return <p className="mt-4">Could not load the leaderboard.</p>;

    const rows = data.leaderboard;
    const onlyMyRow = rows.length === 1 && rows[0]?.userId === userId;

    return (
        <div className="mt-4 space-y-4">
            {(rows.length === 0 || onlyMyRow) && (
                <p>
                    Add friends to compare study time.{" "}
                    <Link href="/friends" className="font-medium underline">
                        Go to Friends
                    </Link>
                </p>
            )}

            {rows.length > 0 && (
                <table className="w-full text-left text-sm">
                    <thead className="border-b">
                        <tr>
                            <th scope="col" className="p-2">Rank</th>
                            <th scope="col" className="p-2">Username</th>
                            <th scope="col" className="p-2">Study time this week</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const isMe = row.userId === userId;

                            return (
                                <tr
                                    key={row.userId}
                                    className={isMe ? "bg-muted font-semibold" : undefined}
                                >
                                    <td className="p-2">{row.rank}</td>
                                    <td className="p-2">
                                        {row.username}{isMe && " (you)"}
                                    </td>
                                    <td className="p-2">
                                        {formatStudyTime(row.totalWorkSecs)}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
}