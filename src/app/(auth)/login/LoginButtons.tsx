"use client";

import { use, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const ERRORS: Record<string, string> = {
  domain_not_allowed:
    "Tu dominio de email no está autorizado para esta instancia. Hablá con tu admin.",
  oauth_failed: "No pudimos completar el login. Probá de nuevo.",
};

export function LoginButtons({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = use(searchParams);
  const [loading, setLoading] = useState<"google" | "azure" | null>(null);

  const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED !== "false";
  const azureEnabled  = process.env.NEXT_PUBLIC_AUTH_AZURE_ENABLED  !== "false";

  async function signIn(provider: "google" | "azure") {
    setLoading(provider);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: provider === "azure" ? "email openid profile User.Read" : undefined,
      },
    });
    if (error) {
      setLoading(null);
      window.location.href = "/login?error=oauth_failed";
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-lg border border-wc-magenta/30 bg-wc-magenta/10 text-wc-magenta text-sm px-3 py-2">
          {ERRORS[error] ?? "Hubo un error inesperado."}
        </div>
      )}

      {googleEnabled && (
        <button
          onClick={() => signIn("google")}
          disabled={loading !== null}
          className="wc-btn-ghost w-full justify-center py-3"
        >
          <GoogleIcon />
          {loading === "google" ? "Redirigiendo…" : "Continuar con Google"}
        </button>
      )}

      {azureEnabled && (
        <button
          onClick={() => signIn("azure")}
          disabled={loading !== null}
          className="wc-btn-ghost w-full justify-center py-3"
        >
          <MicrosoftIcon />
          {loading === "azure" ? "Redirigiendo…" : "Continuar con Microsoft"}
        </button>
      )}
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.4-1.7 4.2-5.5 4.2-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.5 14.7 2.5 12 2.5 6.7 2.5 2.5 6.8 2.5 12.1S6.7 21.7 12 21.7c6.9 0 9.5-4.8 9.5-7.4 0-.5 0-.9-.1-1.3H12z"/>
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
      <path fill="#F25022" d="M11.4 11.4H2V2h9.4z"/>
      <path fill="#7FBA00" d="M22 11.4h-9.4V2H22z"/>
      <path fill="#00A4EF" d="M11.4 22H2v-9.4h9.4z"/>
      <path fill="#FFB900" d="M22 22h-9.4v-9.4H22z"/>
    </svg>
  );
}
