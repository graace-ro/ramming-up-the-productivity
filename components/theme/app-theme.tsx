/**
 * Applies the signed-in user's saved theme (profiles.theme) to the whole app
 * by setting `data-app-theme` on <html>. The colors live in `styles/theme.css`.
 * Signed-out pages (login, sign up) use the default "classic" theme.
 */

"use client";

import { useEffect, useState } from "react";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";

export default function AppTheme() {
    const [supabase] = useState(() => createSupabaseComponentClient());
    const [signedIn, setSignedIn] = useState(false);

    useEffect(() => {
        void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) =>
            setSignedIn(!!session),
        );
        return () => listener.subscription.unsubscribe();
    }, [supabase]);

    // Same query as the header and profile dialog, so React Query shares the
    // cached result, and saving a new theme updates this right away.
    const { data: profile } = api.profiles.getMine.useQuery(undefined, {
        enabled: signedIn,
    });
    const theme = (signedIn && profile?.theme) || "classic";

    useEffect(() => {
        document.documentElement.dataset.appTheme = theme;
    }, [theme]);

    return null;
}
