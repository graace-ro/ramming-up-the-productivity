"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/utils/trpc/api";
import { Nunito } from "next/font/google";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";

const nunito = Nunito({ subsets: ["latin"] });

const defaultTimerSeconds = {
    work: 25 * 60,
    break: 5 * 60,
};

const bellSound = "/sounds/gentle_bell.mp3";
const carolinaSound = "/sounds/new_carolina.mp3";

const timerButtonClass =
    "min-w-32 rounded-xl border-0 bg-white px-6 py-3 text-lg font-extrabold text-[#244B68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50";

type TimerMode = keyof typeof defaultTimerSeconds;

export default function HomePage() {
    const { data, error, isLoading } = api.health.whoami.useQuery();
    const studyTime = api.sessions.totalStudyTime.useQuery();

const { mutate: saveSession } = api.sessions.create.useMutation({
    onSuccess: (_result, session) => {
    void recentSessions.refetch();

    if (session.type === "work") {
        void studyTime.refetch();
    }
},
    onError: (error) => {
        console.error("Could not save the session:", error.message);
    },
});
    const [mode, setMode] = useState<TimerMode>("work");
    const [timerSeconds, setTimerSeconds] = useState(defaultTimerSeconds);
    const [secondsLeft, setSecondsLeft] = useState(defaultTimerSeconds.work);
    const [endsAt, setEndsAt] = useState<number | null>(null);
    const [alarmSound, setAlarmSound] = useState(bellSound);
    const settingsDialog = useRef<HTMLDialogElement>(null);
    const settingsForm = useRef<HTMLFormElement>(null);
    const durationSecs = timerSeconds[mode];
    const recentSessions = api.sessions.recent.useQuery();

    useEffect(() => {
        if (endsAt === null) return;

        const intervalId = window.setInterval(() => {
            const remaining = Math.max(
                0,
                Math.ceil((endsAt - Date.now()) / 1000),
            );

            setSecondsLeft(remaining);
if (remaining === 0) {
                window.clearInterval(intervalId);
                setEndsAt(null);

                const alarm = new Audio(alarmSound);
                void alarm.play().catch((error) => {
                    console.error("Could not play the alarm:", error);
                });

                saveSession({ type: mode, durationSecs });
            }
        }, 250);

        return () => window.clearInterval(intervalId);
    }, [endsAt, alarmSound, mode, durationSecs, saveSession]);
    function selectMode(nextMode: TimerMode) {
        if (nextMode === mode) return;

        setMode(nextMode);
        setEndsAt(null);
        setSecondsLeft(timerSeconds[nextMode]);
    }

    function startOrPause() {
        if (endsAt === null) {
            setEndsAt(Date.now() + secondsLeft * 1000);
            return;
        }

        const remaining = Math.ceil((endsAt - Date.now()) / 1000);
        if (remaining <= 0) return;

        setSecondsLeft(remaining);
        setEndsAt(null);
    }

    function resetTimer() {
        setEndsAt(null);
        setSecondsLeft(timerSeconds[mode]);
    }

    function saveSettings(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const form = new FormData(event.currentTarget);
        const nextTimerSeconds = {
            work: Number(form.get("workMinutes")) * 60,
            break: Number(form.get("breakMinutes")) * 60,
        };

        if (nextTimerSeconds[mode] !== timerSeconds[mode]) {
            setEndsAt(null);
            setSecondsLeft(nextTimerSeconds[mode]);
        }

        setTimerSeconds(nextTimerSeconds);
        setAlarmSound(String(form.get("alarmSound")));
        settingsDialog.current?.close();
    }

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    return (
        <div
            data-timer-page
            className={`${nunito.className} flex min-h-screen w-full flex-col items-center bg-[#7BAFD4] p-6 md:p-10`}
        >
            <div className="mb-3 flex w-full max-w-2xl justify-end">
                <button
                    type="button"
                    className={timerButtonClass}
                    onClick={() => {
                        settingsForm.current?.reset();
                        settingsDialog.current?.showModal();
                    }}
                >
                    Settings
                </button>
            </div>

            <dialog
                ref={settingsDialog}
                aria-labelledby="timer-settings-title"
                className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
            >
                <form ref={settingsForm} onSubmit={saveSettings} className="space-y-5">
                    <h2 id="timer-settings-title" className="text-xl font-bold">
                        Timer settings
                    </h2>

                    <div className="grid grid-cols-2 gap-4">
                        <label className="grid gap-1 text-sm">
                            Pomodoro (min)
                            <input
                                name="workMinutes"
                                type="number"
                                min={1}
                                max={240}
                                required
                                defaultValue={timerSeconds.work / 60}
                                className="w-full rounded-lg border bg-background p-2"
                            />
                        </label>

                        <label className="grid gap-1 text-sm">
                            Short Break (min)
                            <input
                                name="breakMinutes"
                                type="number"
                                min={1}
                                max={240}
                                required
                                defaultValue={timerSeconds.break / 60}
                                className="w-full rounded-lg border bg-background p-2"
                            />
                        </label>
                    </div>

                    <label className="grid gap-1 text-sm">
                        Alarm sound
                        <select
                            key={alarmSound}
                            name="alarmSound"
                            defaultValue={alarmSound}
                            className="rounded-lg border bg-background p-2"
                        >
                            <option value={bellSound}>Bell</option>
                            <option value={carolinaSound}>Carolina Song</option>
                        </select>
                    </label>

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            className="rounded-lg border px-4 py-2"
                            onClick={() => settingsDialog.current?.close()}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-foreground px-4 py-2 text-background"
                        >
                            Save
                        </button>
                    </div>
                </form>
            </dialog>

            <Card className="w-full max-w-2xl rounded-2xl border border-white/70 bg-transparent text-white shadow-none">
                <CardHeader>
                    <div className="flex flex-wrap justify-center gap-2">
                        <button
                            type="button"
                            aria-pressed={mode === "work"}
                            className={`rounded-lg px-4 py-2 text-white ${
                                mode === "work"
                                    ? "bg-[#4C7AA0] font-bold"
                                    : "hover:bg-white/10"
                            }`}
                            onClick={() => selectMode("work")}
                        >
                            Pomodoro
                        </button>

                        <button
                            type="button"
                            aria-pressed={mode === "break"}
                            className={`rounded-lg px-4 py-2 text-white ${
                                mode === "break"
                                    ? "bg-[#4C7AA0] font-bold"
                                    : "hover:bg-white/10"
                            }`}
                            onClick={() => selectMode("break")}
                        >
                            Short Break
                        </button>
                    </div>
                </CardHeader>

                <CardContent className="space-y-2">
                    <p className="pt-8 text-center text-6xl font-extrabold tabular-nums text-white drop-shadow-sm sm:text-9xl">
                        {minutes.toString().padStart(2, "0")}:
                        {seconds.toString().padStart(2, "0")}
                    </p>

                    <div className="flex flex-wrap justify-center gap-3 pb-8 pt-4">
                        <button
                            type="button"
                            className={timerButtonClass}
                            onClick={startOrPause}
                            disabled={secondsLeft === 0}
                        >
                            {endsAt === null ? "Start" : "Pause"}
                        </button>

                        <button
                            type="button"
                            className={timerButtonClass}
                            onClick={resetTimer}
                        >
                            Restart
                        </button>
                    </div>
                    <p className="text-center text-sm font-bold text-[#244B68]">
    Total study time:{" "}
    {studyTime.isPending
        ? "Loading…"
        : studyTime.isError
            ? "Unavailable"
            : `${Math.floor(studyTime.data.totalWorkSecs / 60)} min`}
</p>
                </CardContent>
            </Card>
            <details className="mt-6 w-full max-w-2xl bg-transparent p-5 text-white">
                <summary className="cursor-pointer text-lg font-bold">
                    Recent sessions
                </summary>

                {recentSessions.isPending && <p>Loading sessions…</p>}
                {recentSessions.isError && <p>Could not load sessions.</p>}
                {recentSessions.data?.length === 0 && <p>No completed sessions yet.</p>}

                <ul className="divide-y divide-slate-200">
                    {recentSessions.data?.map((session) => {
                        const minutes = Math.floor(session.durationSecs / 60);
                        const seconds = session.durationSecs % 60;
                        const length = seconds ? `${minutes} min ${seconds} sec` : `${minutes} min`;

                        return (
                            <li key={session.id} className="flex flex-wrap justify-between gap-2 py-3">
                                <span>
                                    {session.type === "work" ? "Pomodoro" : "Short Break"} · {length}
                                </span>
                                <time dateTime={session.createdAt}>
                                    {new Date(session.createdAt).toLocaleDateString()}
                                </time>
                            </li>
                        );
                    })}
                </ul>
            </details>
            <div className="relative mt-12 h-64 w-full max-w-xs sm:h-80">
                <Image
                    src="/clear_ram.png"
                    alt="Ram sitting at a desk"
                    fill
                    sizes="320px"
                    className="object-contain"
                />
            </div>
        </div>
    );
}