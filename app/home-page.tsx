"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api } from "@/utils/trpc/api";
import { Nunito } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import Leaderboard from "@/components/leaderboard";
import TaskList from "@/components/task-list";

const nunito = Nunito({ subsets: ["latin"] });

const themeBackgrounds = {
    classic: "bg-[#7BAFD4]",
    dark: "bg-slate-900",
    ocean: "bg-[#155E75]",
    forest: "bg-[#285943]",
    sunset: "bg-[#8C4537]",
};
const defaultTimerSeconds = {
    work: 25 * 60,
    break: 5 * 60,
};

const bellSound = "/sounds/gentle_bell.mp3";
const carolinaSound = "/sounds/new_carolina.mp3";
const alarmPresets: Record<string, { label: string; path: string } | undefined> = {
    bell: { label: "Bell", path: "/sounds/bell.mp3" },
    chime: { label: "Chime", path: "/sounds/chime.mp3" },
    digital: { label: "Digital", path: "/sounds/digital.mp3" },
    birds: { label: "Birds", path: "/sounds/bird.mp3" },
    gong: { label: "Gong", path: "/sounds/gong.mp3" },
    carolina: { label: "Carolina Song", path: carolinaSound },
};

const timerButtonClass =
    "min-w-32 rounded-xl border-0 bg-white px-6 py-3 text-lg font-extrabold text-[#244B68] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50";

type TimerMode = keyof typeof defaultTimerSeconds;

export default function HomePage() {
    const { data, error, isLoading } = api.health.whoami.useQuery();
    const studyTime = api.sessions.totalStudyTime.useQuery();
    const options = api.profiles.getOptions.useQuery();
    const profile = api.profiles.getMine.useQuery();
    const utils = api.useUtils();
    const updateProfile = api.profiles.update.useMutation();
    const theme = profile.data?.theme ?? "classic";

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
    const savedAlarmId = profile.data?.alarmSound ?? "bell";
    const alarmSound = alarmPresets[savedAlarmId]?.path ?? bellSound;
    const alarmPreview = useRef<HTMLAudioElement | null>(null);
    const [settingsError, setSettingsError] = useState("");
    const [settingsMessage, setSettingsMessage] = useState("");
    useEffect(() => {
        if (!settingsMessage) return;

        const timeoutId = window.setTimeout(() => {
            setSettingsMessage("");
        }, 3000);

        return () => window.clearTimeout(timeoutId);
    }, [settingsMessage]);
    const settingsDialog = useRef<HTMLDialogElement>(null);
    const leaderboardDialog = useRef<HTMLDialogElement>(null);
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

    function stopAlarmPreview() {
        alarmPreview.current?.pause();
        alarmPreview.current = null;
    }

    function previewAlarm(path: string) {
        stopAlarmPreview();

        const audio = new Audio(path);
        alarmPreview.current = audio;

        void audio.play().catch((error) => {
            console.error("Could not play the alarm preview:", error);
        });
    }

    async function saveSettings(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();

        const form = new FormData(event.currentTarget);
        const selectedTheme = options.data?.themes.find(
            (option) => option === form.get("theme"),
        );

        if (!selectedTheme) return;

        try {
            const savedProfile = await updateProfile.mutateAsync({
                username: String(form.get("username") ?? ""),
                theme: selectedTheme,
            });

            utils.profiles.getMine.setData(undefined, savedProfile);
        } catch (error) {
            setSettingsError(
                error instanceof Error ? error.message : "Could not save settings.",
            );
            return;
        }

        const nextTimerSeconds = {
            work: Number(form.get("workMinutes")) * 60,
            break: Number(form.get("breakMinutes")) * 60,
        };

        if (nextTimerSeconds[mode] !== timerSeconds[mode]) {
            setEndsAt(null);
            setSecondsLeft(nextTimerSeconds[mode]);
        }

        setTimerSeconds(nextTimerSeconds);
        setSettingsMessage("Settings saved.");
        settingsDialog.current?.close();
    }

    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    return (
        <div
            data-timer-page
            className={`${nunito.className} flex min-h-[calc(100dvh-4rem)] w-full flex-col items-center p-4 ${themeBackgrounds[theme]}`}
        >
            <div className="mb-3 flex w-full max-w-2xl flex-wrap justify-end gap-2">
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
                <button
                    type="button"
                    className={timerButtonClass}
                    onClick={() => leaderboardDialog.current?.showModal()}
                >
                    Leaderboard
                </button>

                <Link href="/friends" className={`${timerButtonClass} text-center`}>

                    Friends

                </Link>

            </div>
            {settingsMessage && (
                <p role="status" className="mb-3 rounded-lg bg-white px-3 py-2 text-slate-900">
                    {settingsMessage}
                </p>
            )}
            <dialog
                ref={leaderboardDialog}
                aria-labelledby="leaderboard-title"
                className="fixed inset-0 m-auto max-h-[80dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border bg-background p-4 text-foreground shadow-xl backdrop:bg-black/50"
            >
                <div className="flex items-center justify-between gap-2">
                    <h2 id="leaderboard-title" className="text-xl font-bold">
                        Leaderboard
                    </h2>
                    <button
                        type="button"
                        className="rounded-lg border px-3 py-1"
                        onClick={() => leaderboardDialog.current?.close()}
                    >
                        Close
                    </button>
                </div>

                <Leaderboard />
            </dialog>
            <dialog
                ref={settingsDialog}
                onClose={stopAlarmPreview}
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
                        Username
                        <input
                            key={profile.data?.username}
                            name="username"
                            defaultValue={profile.data?.username ?? ""}
                            required
                            className="rounded-lg border bg-background p-2"
                        />
                    </label>

                    <label className="grid gap-1 text-sm">
                        Theme
                        <select
                            key={profile.data?.theme ?? "classic"}
                            name="theme"
                            defaultValue={profile.data?.theme ?? "classic"}
                            className="rounded-lg border bg-background p-2"
                        >
                            {options.data?.themes.map((theme) => (
                                <option key={theme} value={theme}>
                                    {theme === "classic" ? "UNC Classic" : theme}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="grid gap-1 text-sm">
                        Alarm sound
                        <select
                            key={savedAlarmId}
                            name="alarmSound"
                            defaultValue={savedAlarmId}
                            onChange={(event) => {
                                const preset = alarmPresets[event.currentTarget.value];
                                if (preset) previewAlarm(preset.path);
                            }}
                            className="rounded-lg border bg-background p-2"
                        >
                            {options.data?.alarm_sounds.map((id) => {
                                const preset = alarmPresets[id];

                                return preset ? (
                                    <option key={id} value={id}>
                                        {preset.label}
                                    </option>
                                ) : null;
                            })}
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
                            className={`rounded-lg px-4 py-2 text-white ${mode === "work"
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
                            className={`rounded-lg px-4 py-2 text-white ${mode === "break"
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
                    {/* Timer display and controls */}
                    <p className="pt-2 text-center text-6xl font-extrabold tabular-nums text-white drop-shadow-sm sm:text-9xl">
                        {minutes.toString().padStart(2, "0")}:
                        {seconds.toString().padStart(2, "0")}
                    </p>

                    <div className="flex flex-wrap justify-center gap-3 pb-3 pt-2">
                        {/* start/pause button */}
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
            <div className="mt-3 flex w-full max-w-2xl flex-col items-center gap-4 sm:flex-row sm:items-end">
                <div className="relative sm:w-52 h-[clamp(6rem,18dvh,11rem)] w-full max-w-xs shrink-0">
                    <Image
                        src="/clear_ram.png"
                        alt="Ram sitting at a desk"
                        fill
                        sizes="(max-width: 560px) calc(100vw - 48px), 512px"
                        className="object-contain"
                    />
                </div>
                <div className="w-full sm:flex-1">
                    <TaskList />
                </div>
            </div>
        </div>
    );
}