import { createClient } from "@supabase/supabase-js";
import * as dotenv from "dotenv";
import path from "path";

// Scripts standalone (fora do Next.js) não têm acesso a `next/headers`, então não
// dá pra usar lib/supabase-server.ts aqui — client puro com a service role key,
// que ignora RLS (necessário pra popular categorias/produtos em lote).
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  throw new Error(
    "Faltam NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY em .env.local"
  );
}

export const supabaseAdmin = createClient(url, serviceKey);
