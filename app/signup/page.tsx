/**
 * This is the signup page of the application, allowing users to register.
 *
 * @author Ajay Gandecha <agandecha@unc.edu>
 * @license MIT
 * @see https://comp426-25f.github.io/
 */

"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { siteConfig } from "@/config/site";
import { createSupabaseComponentClient } from "@/utils/supabase/clients/component";
import { api } from "@/utils/trpc/api";
import { AtSign, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {Username} from "@/server/models/inputs";

export default function SignUpPage() {
  // Create necessary hooks for clients and providers.
  const router = useRouter();
  const supabase = createSupabaseComponentClient();
  const apiUtils = api.useUtils();

  // Create states for each field in the form.
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const {mutate: create} = api.profiles.create.useMutation();

  // Sign up, log in and log out ticket: validate the username
  // (3 to 30 characters, not taken) and call `profiles.create` after
  // Supabase Auth succeeds, so every user gets a row in `profiles`.
  // For now the username is saved in the Supabase user metadata.
  const signUp = async () => {
    const parsed = Username.safeParse(username);
    if (!parsed.success) {
      window.alert(parsed.error.issues[0]?.message ?? "Invalid username");
      return;
    }
    setSubmitting(true);
    try{
      const { available } = await apiUtils.profiles.usernameAvailable.fetch({
      username: parsed.data,
      });
      if (!available) {
        window.alert("That username is already taken");
        return;
      }

      const { error } = await supabase.auth.
      signUp({
        email: email,
        password: password,
        options: { data: { username: parsed.data } },
      });

      if (error) {
        window.alert(error.message);
        return;
      }

      create({username: parsed.data}, {
        onSuccess: () =>{
          apiUtils.invalidate();
          router.push("/");
        },
        onError: (err) =>{
          window.alert(err.message);
        }
      });
    }
    finally{
      setSubmitting(false);
    }
    
  };

  return (
    <div className="bg-background flex min-h-[calc(100svh-164px)] flex-col items-center justify-center gap-6 p-6 md:p-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col items-center gap-2">
              <a
                href="#"
                className="flex flex-col items-center gap-2 font-medium"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-md">
                  <Timer className="size-6" />
                </div>
              </a>
              <h1 className="text-xl font-bold">Welcome to {siteConfig.name}!</h1>
              <div className="text-center text-sm">
                Already have an account?{" "}
                <Link href="/login" className="underline underline-offset-4">
                  Log in here!
                </Link>
              </div>
            </div>
            <div className="flex flex-col gap-6">
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="m@example.com"
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="username">Username</Label>
                <div className="relative">
                  <AtSign className="absolute top-2.5 left-2 h-4 w-4" />
                  <Input
                    className="pl-8"
                    id="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="ramses"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button className="w-full" onClick={signUp}>
                Sign Up
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
