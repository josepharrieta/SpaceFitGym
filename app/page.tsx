import App from '@/components/App';
import { nombreDeUsuario } from '@/lib/reglas';
import { esAdmin } from '@/lib/supabase/admin-cliente';
import { crearClienteServidor } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic'; // depende de la sesión (cookies)

export default async function Page() {
  const supabase = await crearClienteServidor();
  const user = supabase ? (await supabase.auth.getUser()).data.user : null;
  return <App usuarioInicial={user ? nombreDeUsuario(user.email) : null} adminInicial={esAdmin(user)} />;
}
