# Autenticación empresarial (SSO)

Esta app soporta login con cuentas empresariales **Google Workspace** y **Microsoft 365 / Azure AD** vía Supabase Auth. Magic link por email queda como fallback opcional.

## Restricción por dominio

La variable `ALLOWED_EMAIL_DOMAINS` (lista separada por comas) restringe qué dominios pueden loguearse.

- **Vacía** → cualquier dominio entra (modo SaaS abierto multi-tenant; cada nuevo dominio crea una nueva `organization`).
- **`"miempresa.com"`** → solo usuarios de esa empresa.
- **`"empresaA.com,empresaB.com"`** → multi-empresa explícito.

La validación corre server-side en `src/middleware.ts` después del callback de OAuth. Si el dominio no está permitido, el usuario se desloguea y vuelve a `/login?error=domain_not_allowed`.

## 1. Google Workspace

### a) Crear OAuth client en Google Cloud

1. https://console.cloud.google.com → crear proyecto "Prode WC2026".
2. APIs & Services → OAuth consent screen:
   - User type: **Internal** (si toda la empresa usa Workspace) o **External**.
   - App name, support email, dominio.
   - Scopes: `email`, `profile`, `openid`.
3. Credentials → Create Credentials → OAuth client ID:
   - Application type: **Web application**.
   - Authorized redirect URIs: `https://<TU_PROJECT>.supabase.co/auth/v1/callback`
4. Copiar **Client ID** y **Client Secret**.

### b) Configurar en Supabase

Dashboard → Authentication → Providers → Google:
- Enabled: ON
- Client ID / Client Secret: pegar los del paso anterior
- Skip nonce check: OFF (mantener seguridad)

### c) Restricción de dominio nivel Google (opcional, más estricto)

Si querés que **solo** un Workspace específico pueda hacer login (no solo cualquier cuenta Google), pasale el parámetro `hd` al OAuth:

```ts
supabase.auth.signInWithOAuth({
  provider: "google",
  options: {
    queryParams: { hd: "miempresa.com" },
    redirectTo: `${origin}/auth/callback`,
  }
});
```

Esto rechaza cuentas `@gmail.com` y otros dominios a nivel Google antes de llegar a la app.

## 2. Microsoft 365 / Azure AD

### a) Registrar app en Azure

1. https://portal.azure.com → Azure Active Directory → App registrations → New registration.
2. Name: "Prode WC2026".
3. Supported account types: **Accounts in any organizational directory (multi-tenant)** si va a usar múltiples empresas, o **Single tenant** si es solo para una empresa.
4. Redirect URI: `https://<TU_PROJECT>.supabase.co/auth/v1/callback` (Web).
5. Tras crear: copiar **Application (client) ID** y **Directory (tenant) ID**.
6. Certificates & secrets → New client secret → copiar el **Value** (no el ID).
7. API permissions → Add → Microsoft Graph → Delegated → `email`, `openid`, `profile`, `User.Read` → Grant admin consent.

### b) Configurar en Supabase

Dashboard → Authentication → Providers → Azure:
- Enabled: ON
- Application (client) ID: del paso anterior
- Secret Value: del paso anterior
- Azure Tenant URL (**SIN `/v2.0` al final** — Supabase lo agrega solo):
  - Multi-tenant: `https://login.microsoftonline.com/common`
  - Single tenant: `https://login.microsoftonline.com/<TENANT_ID>`

> ⚠️ Si ponés `/v2.0` en la Tenant URL, Supabase arma la URL de OAuth con
> `/v2.0/oauth2/v2.0/authorize` (duplicado) y Microsoft devuelve 404.

## 3. Redirect URLs en Supabase

Dashboard → Authentication → URL Configuration:
- Site URL: `https://prode2026.tudominio.com` (producción) o `http://localhost:3000` (dev)
- Redirect URLs (whitelist): agregar tanto prod como dev y previews de Vercel:
  ```
  http://localhost:3000/auth/callback
  https://prode2026.tudominio.com/auth/callback
  https://*-tuequipo.vercel.app/auth/callback
  ```

## 4. Flujo en código

```
[Login page]                       [Supabase]             [Provider]
     │                                  │                      │
     │── click "Continuar con Google" ──┤                      │
     │                                  ├── redirect to OAuth ─┤
     │                                  │                      │
     │                                  │◄── auth code ────────┤
     │◄── /auth/callback?code=... ──────┤                      │
     │                                                         │
     │── exchangeCodeForSession() ─────►                       │
     │◄── session cookie ──────────────                        │
     │                                                         │
     │── middleware: valida dominio ───►                       │
     │     ├─ OK   → redirect /dashboard                       │
     │     └─ FAIL → signOut + /login?error=domain_not_allowed │
```

## 5. Multi-tenancy

Cada empresa es una `organization` (clave: dominio del email).

- Al primer login de un usuario, si su dominio no existe, se crea la `organization` automáticamente.
- El `profile.organization_id` queda fijo desde ese momento.
- Las RLS policies de `leagues` y `predictions` filtran por `organization_id` — un usuario nunca puede ver ligas de otra empresa.

## 6. Cómo probar localmente

1. En Supabase Dashboard, agregar `http://localhost:3000/auth/callback` a Redirect URLs.
2. `cp .env.example .env.local` y completar `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. `npm run dev` → abrir http://localhost:3000/login → click Google → debería volver a `/dashboard`.

Para testear restricción de dominio sin Workspace empresarial:
```
ALLOWED_EMAIL_DOMAINS=tu-personal-domain.com
```
y loguearte con una cuenta Google bajo ese dominio.
