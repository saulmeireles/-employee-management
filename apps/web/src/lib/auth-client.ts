import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Usa o proxy do Vite (/api/auth → localhost:3000), então o cookie fica
  // no domínio do frontend e não há CORS.
  baseURL: window.location.origin,
});

export const { useSession, signIn, signOut, signUp } = authClient;