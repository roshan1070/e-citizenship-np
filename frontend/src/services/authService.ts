import { api } from "./api";
import type { AuthUser } from "../types";

interface SessionResponse {
  session: { id: string; userId: string } | null;
  user: (AuthUser & { [key: string]: unknown }) | null;
}

interface SocialSignInResponse {
  url: string;
  redirect: boolean;
}

export const authService = {
  async register(name: string, email: string, password: string) {
    return api.post("/api/auth/sign-up/email", { name, email, password });
  },

  async login(email: string, password: string) {
    return api.post("/api/auth/sign-in/email", { email, password });
  },

  /**
   * Kicks off the "Continue with Google" flow. Better Auth returns a Google
   * consent-screen URL rather than redirecting itself (we called it via
   * fetch, not a real navigation), so we do the redirect ourselves. Google
   * sends the browser back to BETTER_AUTH_URL/api/auth/callback/google,
   * which sets the session cookie and then redirects on to callbackURL.
   */
  async loginWithGoogle(callbackURL = "/citizen/dashboard") {
    const res = await api.post<SocialSignInResponse>("/api/auth/sign-in/social", {
      provider: "google",
      callbackURL,
    });
    if (res?.url) window.location.href = res.url;
  },

  async logout() {
    return api.post("/api/auth/sign-out");
  },

  async getSession(): Promise<AuthUser | null> {
    try {
      const res = await api.get<SessionResponse>("/api/auth/get-session");
      if (!res?.user) return null;
      return {
        id: res.user.id,
        name: res.user.name,
        email: res.user.email,
        role: (res.user.role as AuthUser["role"]) ?? "CITIZEN",
      };
    } catch {
      return null;
    }
  },
};