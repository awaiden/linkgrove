import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { api } from "@/lib/api";
import { setAuthRedirectPaused, signUp } from "@/lib/auth-client";
import { validateUsernameFormat } from "../../../shared/schemas";

export const Route = createFileRoute("/_auth/sign-up")({
  validateSearch: (search: Record<string, unknown>): { username?: string } => ({
    username: typeof search.username === "string" ? search.username : undefined,
  }),
  component: SignUpPage,
});

type AvailabilityState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; normalized: string }
  | { status: "unavailable"; reason: string };

function SignUpPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const search = Route.useSearch();

  const [username, setUsername] = useState(
    search.username ? search.username.trim().toLowerCase() : "",
  );
  const [availability, setAvailability] = useState<AvailabilityState>({ status: "idle" });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setAvailability({ status: "idle" });
      return;
    }

    const formatCheck = validateUsernameFormat(trimmed);
    if (!formatCheck.valid) {
      setAvailability({
        status: "unavailable",
        reason: formatCheck.reason ?? "Invalid username",
      });
      return;
    }

    let cancelled = false;
    setAvailability({ status: "checking" });
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await api.api.public["check-username"].$get({
            query: { username: formatCheck.normalized },
          });
          if (cancelled) return;
          if (!res.ok) {
            setAvailability({ status: "idle" });
            return;
          }
          const data = await res.json();
          if (cancelled) return;
          if (data.available) {
            setAvailability({ status: "available", normalized: data.normalized });
          } else {
            setAvailability({
              status: "unavailable",
              reason: data.reason ?? "Username is already taken",
            });
          }
        } catch {
          if (!cancelled) setAvailability({ status: "idle" });
        }
      })();
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const formatCheck = validateUsernameFormat(username);
    if (!formatCheck.valid) {
      setError(formatCheck.reason ?? "Please choose a valid username.");
      return;
    }

    setLoading(true);
    setAuthRedirectPaused(true);

    try {
      const checkRes = await api.api.public["check-username"].$get({
        query: { username: formatCheck.normalized },
      });
      if (checkRes.ok) {
        const checkData = await checkRes.json();
        if (!checkData.available) {
          setError(checkData.reason ?? "That username is already taken.");
          return;
        }
      }

      const { error: signUpError } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (signUpError) {
        setError(signUpError.message ?? "Failed to create account.");
        return;
      }

      const claimRes = await api.api.profile.claim.$post({
        json: {
          username: formatCheck.normalized,
          displayName: name.trim(),
        },
      });

      if (!claimRes.ok) {
        const claimErr = (await claimRes.json().catch(() => ({}))) as { error?: string };
        toast.error(claimErr.error ?? "Account created, please claim your handle inside Studio.");
      } else {
        toast.success(`Claimed /${formatCheck.normalized}! Welcome to Linkgrove.`);
      }

      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      setAuthRedirectPaused(false);
      void navigate({ to: "/dashboard" });
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setAuthRedirectPaused(false);
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Claim your Linkgrove</CardTitle>
        <CardDescription>
          Pick your public handle and create your studio account in seconds.
        </CardDescription>
      </CardHeader>
      <form onSubmit={(e) => void handleSubmit(e)}>
        <CardContent className="space-y-4">
          {error && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="username">Public handle</Label>
            <div className="flex items-center rounded-lg border border-input bg-transparent focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30">
              <span className="shrink-0 border-r border-border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground select-none">
                linkgrove/
              </span>
              <input
                id="username"
                type="text"
                placeholder="yourname"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                required
                minLength={3}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect="off"
                className="h-9 w-full min-w-0 bg-transparent px-2.5 py-1 text-base outline-none placeholder:text-muted-foreground md:text-sm"
              />
            </div>
            {availability.status === "checking" && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Checking availability...
              </p>
            )}
            {availability.status === "available" && (
              <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-3.5" />/{availability.normalized} is available!
              </p>
            )}
            {availability.status === "unavailable" && (
              <p className="flex items-center gap-1.5 text-xs text-destructive">
                <XCircle className="size-3.5" />
                {availability.reason}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Display name</Label>
            <Input
              id="name"
              type="text"
              placeholder="Alex Rivera"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={60}
              autoComplete="name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3 pt-4">
          <Button
            type="submit"
            className="w-full"
            disabled={loading || availability.status === "unavailable"}
          >
            {loading ? "Creating studio..." : "Create my Linkgrove"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              to="/sign-in"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
