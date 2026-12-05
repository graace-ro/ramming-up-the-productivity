/**
 * Header component appearing at the top of all pages.
 *
 * @author Ajay Gandecha <agandecha@unc.edu>
 * @license MIT
 * @see https://comp426-25f.github.io/
 */

"use client";

import { LogOut, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { siteConfig } from "@/config/site";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";
import { useQueryClient } from "@tanstack/react-query";


export default function Header() {
  const [supabase] = useState(() => createSupabaseComponentClient());
  const router = useRouter();
  const apiUtils = api.useUtils();
  const [signedIn, setSignedIn] = useState(false);
  const { data: profile } = api.profiles.getMine.useQuery(undefined, {
  enabled: signedIn,
});
  const queryClient = useQueryClient();       


  // Track the Supabase session so the header updates on login and logout.
  useEffect(() => {
  supabase.auth.getSession().then(({ data }) => {
    setSignedIn(!!data.session);
  });

  const { data: listener } = supabase.auth.onAuthStateChange(
    (_event, session) => {
      setSignedIn(!!session);
    },
  );

  return () => listener.subscription.unsubscribe();
}, [supabase]);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      window.alert(error.message);
      return;
    }
    queryClient.clear();                         // just use it here
    router.push("/login");
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-2 px-3 pt-3">
      <Link href="/" className="flex items-center gap-3">
        <Timer className="text-primary h-6 w-6" />
        <p className="text-lg font-bold">{siteConfig.shortName}</p>
      </Link>
      <div className="flex items-center gap-3">
        <ModeToggle />
        {signedIn && profile?.username && (
  <span className="text-sm font-medium">{profile.username}</span>
)}
        {signedIn && (
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut /> Log out
          </Button>
        )}
      </div>
    </header>
  );
}