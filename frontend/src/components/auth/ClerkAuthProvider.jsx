import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClerkProvider, Show, UserButton, useAuth } from "@clerk/react";
import { LogOut } from "lucide-react";

const appearance = { variables: { colorPrimary: "#dc2626" } };
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const LOCAL_TOKEN_KEY = "ad_admin_token";

const AppAuthContext = createContext({
  mode: "local_otp",
  isLoaded: false,
  isSignedIn: false,
  userEmail: "",
  smtpConfigured: false,
  adminEmailHint: "arresteddaylightsign@gmail.com",
  getToken: async () => "",
  completeLocalLogin: () => {},
  signOut: async () => {},
});

export function useAppAuth() {
  return useContext(AppAuthContext);
}

export function AuthSignedIn({ children }) {
  const { mode, isLoaded, isSignedIn } = useAppAuth();
  if (!isLoaded) return null;
  if (mode === "clerk") {
    return <Show when="signed-in">{children}</Show>;
  }
  return isSignedIn ? <>{children}</> : null;
}

export function AuthSignedOut({ children }) {
  const { mode, isLoaded, isSignedIn } = useAppAuth();
  if (!isLoaded) return null;
  if (mode === "clerk") {
    return <Show when="signed-out">{children}</Show>;
  }
  return !isSignedIn ? <>{children}</> : null;
}

export function AuthUserBadge() {
  const { mode, userEmail, signOut } = useAppAuth();
  const navigate = useNavigate();

  if (mode === "clerk") {
    return (
      <Show when="signed-in">
        <UserButton />
      </Show>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {userEmail && (
        <span className="hidden sm:inline text-xs px-3 py-1.5 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
          {userEmail}
        </span>
      )}
      <button
        type="button"
        onClick={async () => {
          await signOut();
          navigate("/");
        }}
        data-testid="owner-signout-button"
        className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white transition-colors"
      >
        <LogOut size={15} />
        Sign out
      </button>
    </div>
  );
}

function ClerkAuthBridge({ children }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useAuth();
  return (
    <AppAuthContext.Provider
      value={{
        mode: "clerk",
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        userEmail: "",
        smtpConfigured: true,
        adminEmailHint: "arresteddaylightsign@gmail.com",
        getToken,
        completeLocalLogin: () => {},
        signOut,
      }}
    >
      {children}
    </AppAuthContext.Provider>
  );
}

function LocalOtpAuthProvider({ config, children }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [token, setToken] = useState(() => {
    try {
      return window.sessionStorage.getItem(LOCAL_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  });

  useEffect(() => {
    let cancelled = false;
    const checkSession = async () => {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(`${BACKEND_URL}/api/local-auth/me`, {
          headers,
          credentials: "include",
        });
        if (!cancelled && res.ok) {
          const data = await res.json();
          setIsSignedIn(true);
          setUserEmail(data.email || config.admin_email_hint || "");
        } else if (!cancelled) {
          setIsSignedIn(false);
          setUserEmail("");
          if (token) {
            setToken("");
            try {
              window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
            } catch {}
          }
        }
      } catch {
        if (!cancelled) {
          setIsSignedIn(false);
          setUserEmail("");
        }
      } finally {
        if (!cancelled) setIsLoaded(true);
      }
    };
    checkSession();
    return () => {
      cancelled = true;
    };
  }, [token, config.admin_email_hint]);

  const getToken = useCallback(async () => token, [token]);

  const completeLocalLogin = useCallback((newToken, email) => {
    try {
      window.sessionStorage.setItem(LOCAL_TOKEN_KEY, newToken);
    } catch {}
    setToken(newToken);
    setUserEmail(email || "");
    setIsSignedIn(true);
    setIsLoaded(true);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch(`${BACKEND_URL}/api/local-auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {}
    try {
      window.sessionStorage.removeItem(LOCAL_TOKEN_KEY);
    } catch {}
    setToken("");
    setUserEmail("");
    setIsSignedIn(false);
  }, []);

  return (
    <AppAuthContext.Provider
      value={{
        mode: "local_otp",
        isLoaded,
        isSignedIn,
        userEmail,
        smtpConfigured: Boolean(config.smtp_configured),
        adminEmailHint: config.admin_email_hint || "arresteddaylightsign@gmail.com",
        getToken,
        completeLocalLogin,
        signOut,
      }}
    >
      {children}
    </AppAuthContext.Provider>
  );
}

export default function ClerkAuthProvider({ children }) {
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async (attempt = 0) => {
      try {
        const res = await fetch(`${BACKEND_URL}/api/clerk/config`);
        if (res.ok) {
          const cfg = await res.json();
          if (!cancelled) setConfig(cfg);
          return;
        }
      } catch {}
      if (cancelled) return;
      if (attempt >= 8) return setUnavailable(true);
      setTimeout(() => load(attempt + 1), 1000);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (unavailable) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center shadow-sm">
          <p className="text-slate-700 font-medium mb-2">
            Could not reach the authentication backend.
          </p>
          <p className="text-sm text-slate-500">
            Make sure the FastAPI server is running on {BACKEND_URL} and refresh the page.
          </p>
        </div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-slate-500 text-sm">Loading authentication...</p>
      </div>
    );
  }

  if (config.enabled) {
    return (
      <ClerkProvider
        publishableKey={config.publishable_key}
        proxyUrl={config.proxy_url || undefined}
        appearance={appearance}
        routerPush={(to) => navigate(to)}
        routerReplace={(to) => navigate(to, { replace: true })}
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/admin"
        signUpFallbackRedirectUrl="/admin"
        afterSignOutUrl="/"
      >
        <ClerkAuthBridge>{children}</ClerkAuthBridge>
      </ClerkProvider>
    );
  }

  return <LocalOtpAuthProvider config={config}>{children}</LocalOtpAuthProvider>;
}
