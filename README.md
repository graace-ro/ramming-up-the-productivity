# Ramming Up the Productivity

A Pomodoro study website for UNC students: focus in timed sessions, keep a task list next to the timer, and compete with friends on a weekly study-time leaderboard, with Ramses keeping you company.

**Live app:** https://ramming-up-the-productivity.vercel.app/

COMP 426 final project (Fall 2026), built by Grace Rothwell, Ashna Shah, and Saleha Ijaz.

## Features

### 1. Pomodoro timer
Start, pause and restart a work timer (25 min by default) or a short break (5 min by default). Lengths can be changed in Timer settings. The timer is based on timestamps, so it stays accurate when the tab is in the background. When a timer finishes, the alarm plays and the session is saved.

- **Who it's for:** a student starting a study session.
- **Why:** studying in chunks helps prevent burnout.

### 2. Task list
Add tasks (title plus optional description), check them off, edit them and delete them, right next to the timer. Changes show up without reloading the page.

- **Who it's for:** students planning their work.
- **Why:** shows what's done and what's left.

### 3. Friends
Search for other users by username, send friend requests, accept or reject incoming requests, cancel sent requests and remove friends.

- **Who it's for:** students who want to study alongside their friends.
- **Why:** makes tracking study time social.

### 4. Leaderboard
Ranks you and your accepted friends by work-session time this week (weeks start Monday, Eastern time). Ties share a rank.

- **Who it's for:** a student who wants some friendly competition.
- **Why:** competition adds motivation.

### 5. Alarm sounds and themes
Pick an alarm sound (bell, chime, digital, birds, gong or the Carolina song) with a preview, and a theme (UNC Classic, Dark, Ocean, Forest or Sunset) that applies across the app.

- **Who it's for:** students who want to personalize their study space.
- **Why:** an alarm and colors you like make studying more pleasant.

## Tech stack

- **Next.js 16** (App Router, React 19, TypeScript)
- **tRPC 11** with **React Query** for the API (the "Option 2: tRPC" design from our schema/API doc)
- **Supabase**: Postgres database and Supabase Auth (email and password)
- **Drizzle ORM** for the schema, queries and migrations
- **Zod** for input validation
- **Tailwind CSS 4** and **shadcn/ui**, **lucide-react** icons
- Deployed on **Vercel**

## How it works

- **Auth:** sign up, log in and log out call Supabase Auth directly. After sign up, `profiles.create` adds the user's profile row with their username. Pages call `requireUser()` and send signed-out users to `/login`. Every tRPC procedure except `profiles.getOptions` and `profiles.usernameAvailable` is a `protectedProcedure`, which rejects calls with no session and always uses the signed-in user's id from the session.
- **Database:** four tables (`profiles`, `tasks`, `sessions`, `friendships`) defined in `server/db/schema.ts`.
  - `tasks` and `sessions` are many-to-one with `profiles`.
  - `friendships` is the many-to-many join between users.
  - A Postgres trigger (`sessions_add_work_time`) adds each finished work session's length to `profiles.total_work_secs`.

## Project structure

```
app/                 Pages: / (timer), /friends, /login, /signup, and the tRPC route
components/          Header, task list, leaderboard, shadcn/ui components, theme
server/api/routers/  tRPC routers: profiles, tasks, sessions, friends, leaderboard
server/db/           Drizzle schema, relations and database client
server/models/       Zod input schemas and output types
supabase/migrations/ SQL migrations (tables, enums, work-time trigger)
styles/              Tailwind setup and theme colors
public/sounds/       Alarm sound files
```

## Running locally

You need Node.js 20.9 or newer and a Supabase project.

1. Clone the repo and install dependencies:

       git clone https://github.com/graace-ro/ramming-up-the-productivity.git
       cd ramming-up-the-productivity
       npm install

2. Create your env file and fill in the Supabase values:

       cp .env.example .env.local

   | Variable | Where to find it |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API keys (publishable / anon key) |
   | `DATABASE_URL` | Supabase > Connect > **Transaction pooler** connection string (port 6543) |

   `.env.local` is gitignored. Never commit real keys.

3. Set up your Supabase project (only once, see "Database Setup" below if it's a new one).

4. Start the dev server and open http://localhost:3000:

       npm run dev

   You will be sent to `/login`. Create an account on the sign-up page.

### Database Setup

To run the app against a brand-new Supabase project:

1. Create a project at supabase.com and put its URL, publishable key and connection string in `.env.local` (see the table above).

2. Create the tables, enums and trigger. In the Supabase SQL Editor, run each migration.sql in `supabase/migrations/`, in order (oldest folder first):
    - `20261202001851_create_tables`: enums, the four tables, keys and constraints
    - `20261204072639_flippant_groot`: adds the carolina alarm sound
    - `20261205040438_work_time_trigger`: the trigger that updates profiles.total_work_secs

Alternatively, `npx drizzle-kit push` creates the tables and enums from `server/db/schema.ts`. It can't create the trigger, which is plain SQL, so run migration 3 in the SQL Editor afterwards.

3. Turn off email confirmation (required). Go to Authentication > Sign In / Providers > Email and **turn off Confirm email**. The sign-up page creates your profile right after Supabase Auth signs you up, which needs a session immediately. With confirmation on, there's no session yet, so the profile isn't created and the app can't load your data.

The trigger is plain SQL (`supabase/migrations/*_work_time_trigger/migration.sql`), so `push` does not create it. Run that file in the SQL editor.

## Deployment

The app is deployed on Vercel from the `main` branch.

- The same three environment variables are set in the Vercel project (Settings > Environment Variables), with `DATABASE_URL` set to the transaction pooler URL.
- The Vercel URL is in Supabase > Authentication > URL Configuration as the Site URL and as a redirect URL (`https://ramming-up-the-productivity.vercel.app/**`).

## Theming

Colors come from the CSS variables in `styles/theme.css`. Each user's saved theme sets `data-app-theme` on `<html>`, which switches the variables for every page. Components use Tailwind classes such as `bg-primary` and `text-foreground` instead of hard-coded colors. The app name lives in `config/site.ts`.