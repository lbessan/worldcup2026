# Prode Mundial 2026

Aplicación web para que empresas armen ligas internas de pronósticos del Mundial 2026 (USA · México · Canadá, 11 de junio al 19 de julio de 2026).

## Características

**Fase 1 (actual)**
- Login empresarial con Google Workspace y Microsoft 365 (SSO via Supabase Auth)
- Restricción de login por dominio corporativo configurable
- Crear ligas privadas por empresa, invitar empleados por link/código
- Ver fixture completo del Mundial 2026 (64 partidos, 48 selecciones, 12 sedes)
- Cargar pronósticos hasta el cierre de cada partido (resultado + marcador exacto)
- Tabla de posiciones por liga
- UI con identidad visual oficial FIFA 2026 (paleta cyan/magenta/lima, tipografía bold)
- Responsive mobile-first

**Fase 2 (próxima)**
- Scoring en vivo durante partidos (Supabase Realtime)
- Tabla de la liga actualizada al instante
- Módulo de noticias de jugadores convocados
- Notificaciones push (recordatorio de pronóstico, partido empezando)
- Estadísticas: goleadores, mejor jugador, fase de eliminación

## Stack

| Capa | Tecnología |
|---|---|
| Frontend | Next.js 15 (App Router) + TypeScript + Tailwind CSS |
| UI | Componentes propios + shadcn/ui (Radix) |
| Backend | Next.js Route Handlers + Server Actions |
| DB / Auth / Realtime | Supabase (Postgres) |
| Datos del Mundial | API-Football (api-football.com) |
| Hosting | Vercel + Supabase Cloud |

## Estructura

```
prode/
├── src/
│   ├── app/                     # Rutas Next.js (App Router)
│   │   ├── (auth)/login/        # Pantalla de login
│   │   ├── (app)/               # Layout protegido
│   │   │   ├── dashboard/
│   │   │   ├── fixture/         # Fixture completo + cargar predicciones
│   │   │   ├── ligas/           # Listado, crear, unirse, tabla
│   │   │   └── perfil/
│   │   ├── api/
│   │   │   ├── sync-fixture/    # Cron: sincroniza fixture de API-Football
│   │   │   └── sync-results/    # Cron: actualiza resultados + recalcula scores
│   │   └── layout.tsx
│   ├── components/              # Componentes UI reutilizables
│   ├── lib/
│   │   ├── supabase/            # Clients server / client / middleware
│   │   ├── api-football/        # Wrapper API-Football
│   │   └── scoring/             # Lógica de puntaje
│   └── types/
├── supabase/
│   └── migrations/              # Schema SQL versionado
├── public/                      # Assets oficiales WC2026 (logos, bandera)
└── docs/                        # PLAN.md, SCORING.md, AUTH.md
```

## Sistema de puntaje (default)

| Acierto | Puntos |
|---|---|
| Resultado correcto (1/X/2) | 3 |
| Marcador exacto | 7 (5 extra sobre el resultado) |
| Diferencia de goles correcta (no marcador exacto) | 4 |
| Acertar al campeón (al cierre de la fase de grupos) | 20 bonus |

Configurable por liga.

## Setup local

```bash
# 1. Clonar e instalar
npm install

# 2. Variables de entorno (copiar .env.example a .env.local y completar)
cp .env.example .env.local

# 3. Levantar Supabase local (opcional) o usar proyecto cloud
npx supabase start
npx supabase db push

# 4. Cargar fixture inicial
npm run seed:fixture

# 5. Dev server
npm run dev
```

## Documentación

- [PLAN.md](docs/PLAN.md) — Arquitectura completa, decisiones, roadmap
- [docs/AUTH.md](docs/AUTH.md) — Configuración SSO Google Workspace + Microsoft 365
- [docs/SCORING.md](docs/SCORING.md) — Algoritmo de scoring detallado
- [supabase/migrations/](supabase/migrations/) — Schema de la base
