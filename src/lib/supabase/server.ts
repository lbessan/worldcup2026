import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

type CookieToSet = { name: string; value: string; options: CookieOptions };

/**
 * Cliente Supabase para Server Components, Server Actions y Route Handlers.
 * Lee/escribe cookies de sesión a través del store de Next.
 *
 * Nota: por ahora sin tipos generados. Cuando tengamos `supabase gen types`
 * conectado, agregar el genérico <Database> a las dos llamadas de abajo.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Components no pueden escribir cookies; el middleware
            // se encarga del refresh de sesión así que es seguro ignorarlo.
          }
        },
      },
    }
  );
}

/**
 * Cliente con service_role — bypassea RLS. Usar SOLO en route handlers
 * server-side seguros (crons, webhooks). Nunca exponer al cliente.
 */
import { createClient as createSbClient } from "@supabase/supabase-js";

export function createAdminClient() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY no está configurada");
  }
  return createSbClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
}
