/**
 * Placeholder for the timer page of the application. This page is displayed to users after they log in and serves as the main entry point to the app's features.
 */

"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { api } from "@/utils/trpc/api";

export default function HomePage() {
    const { data, error, isLoading } = api.health.whoami.useQuery();

    return (
        <div className="flex flex-col items-center p-6 md:p-10">
            <Card className="w-full max-w-md">
                <CardHeader>
                    <CardTitle>{siteConfig.name}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground space-y-2 text-sm">
                    <p>{siteConfig.description}</p>
                    <p>
                        API check:{" "}
                        {isLoading
                            ? "loading..."
                            : error
                                ? `error (${error.message})`
                                : `signed in as ${data?.userId}`}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}