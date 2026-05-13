# Plan de arquitectura — Prode Mundial 2026

## 1. Objetivo

Aplicación web para que empresas armen ligas internas de pronósticos del Mundial 2026 (USA · México · Canadá, 11 jun – 19 jul 2026). El producto se distribuye por liga: una empresa crea una liga privada, comparte el código de invitación con sus empleados, y todos juegan entre sí con la misma identidad visual del Mundial.

## 2. Decisiones técnicas

### 2.1 Stack

- **Next.js 15 (App Router) + TypeScript.** Server Components para renderizar fixture, predicciones y tabla en el server (mejor SEO, mejor performance mobile, menos JS al cliente). Server Actions para mutaciones (cargar predicción, crear liga).
- **Supabase** como backend integrado:
  - **Postgres** con Row Level Security (RLS) — el cliente puede leer/escribir directo sin backend custom.
  - **Auth** con OAuth Google y Azure AD, magic link como fallback.
  - **Realtime** (Fase 2) — suscripciones a `matches` y `scores` para tabla en vivo.
- **Tailwind CSS** + componentes propios. Paleta del Mundial 2026 (cyan/magenta/lima sobre fondo oscuro).
- **API-Football** como fuente de verdad para fixture, equipos, eventos y resultados. League ID `1` (World Cup), season `2026`.
- **Vercel** para deploy. Cron jobs nativos de Vercel para sincronización periódica.

### 2.2 ¿Por qué Supabase vs backend propio?

- RLS permite delegar autorización a Postgres y exponer la DB directo al cliente con seguridad. Menos código que mantener.
- Auth con SSO empresarial out-of-the-box (Google Workspace y Azure AD).
- Realtime sin servidor adicional para la Fase 2.
- Free tier alcanza para una empresa mediana (<10k usuarios, <500MB DB).

### 2.3 ¿Por qué API-Football?

- Cobertura confirmada del Mundial 2026 desde el sorteo.
- Datos: fixture completo, eventos en vivo (goles, tarjetas, cambios), alineaciones, estadísticas por partido y jugador.
- Plan gratuito: 100 req/día — suficiente para sync por cron cada hora fuera de días de partido, y cada 30s durante partidos en vivo el plan pago ($19/mes).
- Alternativa evaluada: Sportmonks (cara), TheSportsDB (datos en vivo inconsistentes).

## 3. Modelo de datos

```
organizations (1)─────< (N) league
                              │
                              │ (N)
                              ▼
                       league_members (N) >─────── (1) profile (auth.user)
                                                          │
                                                          │ (N)
                                                          ▼
                                                    predictions (N) >── (1) matches
                                                                              │
                                                                              │ (N,N)
                                                                              ▼
                                                                            teams
```

- `organizations` — empresa (dominio email = clave). Auto-creada al login si no existe.
- `profiles` — extiende `auth.users` con nombre display, avatar, organization_id.
- `leagues` — liga dentro de una organización. Tiene `join_code` y `scoring_config` JSONB.
- `league_members` — usuario ↔ liga con rol (owner / member).
- `teams` — 48 selecciones del Mundial (id viene de API-Football).
- `matches` — 104 partidos (48 grupos + 16vos + 8vos + cuartos + semis + 3°/4° + final = 104). Incluye estado (`scheduled`, `live`, `finished`), goles, fase.
- `predictions` — predicción de un usuario sobre un partido (home_goals, away_goals, locked_at).
- `scores` — vista materializada o tabla agregada con puntaje por usuario por liga.

Schema SQL completo en `supabase/migrations/`.

## 4. Flujos críticos

### 4.1 Login empresarial

1. Usuario hace click en "Continuar con Google" o "Continuar con Microsoft".
2. Supabase Auth redirige al provider, vuelve con tokens.
3. Middleware (`src/middleware.ts`) intercepta callback, valida que el email pertenezca a un dominio permitido (`ALLOWED_EMAIL_DOMAINS`).
4. Si el dominio es nuevo, crea `organization` con `domain = email.split("@")[1]`.
5. Crea `profile` linkeada a la org.
6. Redirige a `/dashboard`.

Detalle en [AUTH.md](AUTH.md).

### 4.2 Crear y unirse a una liga

- Crear: usuario logueado → `/ligas/nueva` → form (nombre, scoring config opcional) → server action inserta `leagues` + agrega owner a `league_members` → genera `join_code` aleatorio de 8 chars.
- Unirse: `/ligas/unirse` → input `join_code` → busca liga, valida org_id == usuario.org_id → inserta `league_members`.

### 4.3 Cargar predicción

- `/fixture` muestra partidos agrupados por jornada/fase.
- Cada partido es un `<PredictionCard>` con dos inputs numéricos (local / visitante).
- Bloqueo: la predicción se cierra a partir del kickoff (`now() >= match.kickoff_at` ⇒ campo `locked_at` se setea).
- RLS impide UPDATE después de `locked_at`.

### 4.4 Sincronización con API-Football

- **Cron `/api/sync-fixture`** (diario): trae fixture completo, upsert en `matches`. Protegido con `CRON_SECRET`.
- **Cron `/api/sync-results`** (Fase 2, cada minuto durante partidos): trae fixtures `live`/`finished` del día, actualiza goles y status, dispara recalculo de scores.

## 5. Identidad visual

FIFA presentó la marca oficial del Mundial 2026 en mayo de 2024. Características:
- Tipografía bold sans-serif (la oficial "Solar" no es de uso público; usamos Inter como sustituto cercano).
- Paleta: cyan eléctrico (`#00C2FF`), magenta (`#FF2A7F`), lima (`#C6FF3D`), naranja (`#FF7A1A`), fondo oscuro azul casi negro (`#0B0F1F`).
- Gradiente diagonal cyan→magenta→naranja como background hero.
- Logo y emblema oficiales se hostean en `public/wc2026/` (descargados de digitalhub.fifa.com — uso editorial permitido en contextos no comerciales; revisar licencia antes de deploy productivo).

## 6. Roadmap

### Fase 1 — Pre-Mundial (esta entrega)
- [x] Esqueleto Next.js + Supabase + Tailwind
- [x] Schema SQL con RLS
- [x] Auth Google + Microsoft + validación de dominio
- [x] Dashboard / Fixture / Ligas
- [x] Cargar predicciones con bloqueo por kickoff
- [x] Sync de fixture desde API-Football

### Fase 2 — Durante el Mundial (jun–jul 2026)
- [ ] Sync de resultados en vivo cada 1 min
- [ ] Recalculo automático de scores
- [ ] Tabla de posiciones en realtime (Supabase Realtime)
- [ ] Página de detalle de partido con eventos (goles, cambios, tarjetas)
- [ ] Noticias de jugadores convocados (RSS de medios deportivos + filtro por equipo)
- [ ] Notificaciones push (recordar predicción, partido empezando)
- [ ] Pronóstico de campeón + goleador (puntos bonus al final de grupos)

### Fase 3 — Post-Mundial
- [ ] Stats personales (% acierto, racha, ranking histórico)
- [ ] Multi-torneo (Copa América, Eurocopa siguiente)

## 7. Despliegue

```
Vercel ──┐
         ├── connect repo
         ├── set env vars (.env.example)
         └── deploy

Supabase ──┐
           ├── create project
           ├── Authentication > Providers > Google + Azure
           ├── push migrations (supabase db push)
           └── Vercel Cron > /api/sync-fixture daily
```

## 8. Costos estimados

| Servicio | Plan | $/mes |
|---|---|---|
| Vercel | Hobby (suficiente para fase 1) | 0 |
| Supabase | Free (hasta 50k MAU, 500MB DB) | 0 |
| API-Football | Pro (10k req/día, partidos en vivo) | 19 |
| Dominio | .com | ~1 |
| **Total** | | **~$20/mes** |

Si una empresa tiene más de 50k empleados o el tráfico despega, Supabase Pro: +$25.
