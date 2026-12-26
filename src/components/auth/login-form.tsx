"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { authenticate } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginForm() {
    const [errorMessage, dispatch, isPending] = useActionState(authenticate, undefined);

    return (
        <form action={dispatch} className="space-y-5">
            <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" name="email" autoComplete="username" className="h-11" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" name="password" autoComplete="current-password" className="h-11" required minLength={6} />
            </div>
            <div aria-live="polite">
                {errorMessage && (
                    <p className="rounded-md bg-destructive-soft px-3 py-2.5 text-sm text-destructive">{errorMessage}</p>
                )}
            </div>
            <Button className="h-11 w-full text-base" type="submit" disabled={isPending}>
                {isPending && <Loader2 className="animate-spin" />} Sign in
            </Button>
        </form>
    );
}
