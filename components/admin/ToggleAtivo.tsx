"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

export function ToggleAtivo({ produtoId, ativo }: { produtoId: string; ativo: boolean }) {
  const router = useRouter();
  const [checked, setChecked] = useState(ativo);

  async function handleChange(value: boolean) {
    setChecked(value);
    const supabase = createClient();
    const { error } = await supabase.from("produtos").update({ ativo: value }).eq("id", produtoId);
    if (error) {
      toast.error("Não deu pra atualizar");
      setChecked(!value);
      return;
    }
    router.refresh();
  }

  return (
    <Checkbox checked={checked} onCheckedChange={(v) => handleChange(v === true)} />
  );
}
