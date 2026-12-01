# Ramming up the Productivity / HeelTime

## Idea

A Pomodoro website to help students stay focused during study sessions, keep track of tasks, and foster friendly competition among peers to see who can be the most productive.

## Features

### 1. Timer
Start, pause, and reset a timer for studying or taking breaks.

- **User:** A student starting a study session.
- **Purpose:** Studying is split into chunks to prevent burnout.

### 2. Task List
Check off, add, and delete tasks from a list.

- **User:** Students planning their work.
- **Purpose:** Helps users see what's done and what's left.

### 3. Leaderboard
A productivity leaderboard against other users, based on average tasks completed per hour. Determined by friend requests.

- **User:** A student who wants to compete with friends.
- **Purpose:** Adds friendly competition to studying for motivation.

### 4. Alarm Sound
Change the sound of the alarm.

- **User:** Students using the timer.
- **Purpose:** Lets them pick an alarm they enjoy hearing during studying.

### 5. Theme
Change the theme/background image.

- **User:** Students who want to customize the site.
- **Purpose:** Lets them make the study space more enjoyable.

## Backend Technology

- **Database:** Stores users' average time and their connections/friends on the site. This information is used to construct the leaderboard.
- **Authentication:** Email and password, with the user also entering a username.
- **Storage:** Saves the user's timers, tasks, and app theme.

## Tech Stack

Next.js (App Router), Supabase (Postgres and Auth), Drizzle ORM, tRPC, Tailwind CSS and shadcn/ui. Based on the COMP 426 A05 (Oriole) starter.

## Running Locally

You need Node.js 20.9 or newer and access to the team's Supabase project.

1. Clone the repo and install dependencies:

       git clone https://github.com/graace-ro/ramming-up-the-productivity.git
       cd ramming-up-the-productivity
       npm install

2. Create your env file and fill in the Supabase values (ask a teammate, or copy them from the Supabase dashboard as described in the file):

       cp .env.example .env.local

   `.env.local` is gitignored. Never commit real keys.

3. Start the dev server and open http://localhost:3000:

       npm run dev

   You will be sent to `/login`. Sign up, and the home page should say "signed in as ...", which means Supabase Auth and tRPC both work.

   If sign-up says to confirm your email, click the link in the email, or turn off **Confirm email** under Authentication > Sign In / Providers > Email in Supabase while developing.

### Database

Tables are defined with Drizzle in `server/db/schema.ts`. To apply them to Supabase:

    npx drizzle-kit push       # sync the schema directly
    npx drizzle-kit generate   # or write SQL migrations to supabase/migrations

## Theming

Every color comes from the CSS variables in `styles/theme.css`, and components only use Tailwind classes such as `bg-primary`. To restyle the app (for example with UNC colors), change the variables there. The app name lives in `config/site.ts`.