/**
 * Sincroniza fixture + teams desde API-Football en una corrida única.
 *
 * Uso:
 *   npm run seed:fixture
 *
 * Requiere `.env.local` con:
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - SUPABASE_SERVICE_ROLE_KEY
 *   - API_FOOTBALL_KEY
 */
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("Falta CRON_SECRET en .env.local");
    process.exit(1);
  }

  console.log(`[seed] Llamando POST ${url}/api/sync-fixture …`);
  const res = await fetch(`${url}/api/sync-fixture`, {
    method: "POST",
    headers: { "x-cron-secret": secret },
  });
  const body = await res.json();
  if (!res.ok) {
    console.error("Falló:", body);
    process.exit(1);
  }
  console.log("OK:", body);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
