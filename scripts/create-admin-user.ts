import { supabaseAdmin } from "./supabase-admin";

function randomPassword() {
  return (
    Math.random().toString(36).slice(2, 8) +
    Math.random().toString(36).slice(2, 8).toUpperCase() +
    "!9"
  );
}

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Uso: npx tsx scripts/create-admin-user.ts <email>");
    process.exit(1);
  }

  const password = randomPassword();
  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    console.error("ERRO:", error.message);
    process.exit(1);
  }

  console.log("Usuário criado:", data.user?.email);
  console.log("SENHA_TEMPORARIA:", password);
}

main();
