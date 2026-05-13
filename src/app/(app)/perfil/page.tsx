import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select(`
      display_name, email, avatar_url,
      organization:organization_id ( display_name, domain )
    `)
    .eq("id", user!.id)
    .single();

  const org = (profile as any)?.organization;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-black">Perfil</h1>

      <div className="wc-card p-6 flex items-center gap-4">
        {profile?.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={profile.avatar_url} alt="" className="size-16 rounded-full border border-white/10" />
        ) : (
          <div className="size-16 rounded-full bg-wc-gradient" />
        )}
        <div>
          <div className="text-lg font-bold">{profile?.display_name ?? profile?.email}</div>
          <div className="text-sm text-white/50">{profile?.email}</div>
          {org && (
            <div className="text-xs text-white/40 mt-1">
              {org.display_name} · <span className="font-mono">{org.domain}</span>
            </div>
          )}
        </div>
      </div>

      <form action={signOut}>
        <button className="wc-btn-ghost w-full justify-center text-wc-magenta">
          <LogOut size={16} /> Cerrar sesión
        </button>
      </form>
    </div>
  );
}
