/**
 * Route for the Friends page (`/friends`).
 *
 * Server Component: redirects signed-out users to /login, then renders the
 * interactive friends page.
 */

import FriendsPage from "./friends-page";
import { requireUser } from "@/utils/supabase/auth";

export default async function Page() {
    await requireUser();
    return <FriendsPage />;
}
