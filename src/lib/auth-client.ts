import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

export const { signIn, signUp, signOut, useSession } = authClient;

let authRedirectPaused = false;

export function setAuthRedirectPaused(paused: boolean) {
  authRedirectPaused = paused;
}

export function isAuthRedirectPaused(): boolean {
  return authRedirectPaused;
}
