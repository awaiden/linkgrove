import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { isAuthRedirectPaused, useSession } from "@/lib/auth-client";

export const Route = createFileRoute("/_auth")({
  component: AuthLayout,
});

function AuthLayout() {
  const { data: session, isPending } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPending && session && !isAuthRedirectPaused()) {
      void navigate({ to: "/dashboard" });
    }
  }, [isPending, session, navigate]);

  return (
    <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center py-8">
      <div className="w-full max-w-md">
        <Outlet />
      </div>
    </div>
  );
}
