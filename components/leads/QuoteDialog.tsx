"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LeadForm } from "@/components/leads/LeadForm";

type QuoteDialogProps = {
  produtoId?: string;
  produtoNome?: string;
  varianteNome?: string;
  triggerLabel?: string;
};

export function QuoteDialog({
  produtoId,
  produtoNome,
  varianteNome,
  triggerLabel = "Solicitar orçamento",
}: QuoteDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Solicitar orçamento</DialogTitle>
        </DialogHeader>
        <LeadForm
          produtoId={produtoId}
          produtoNome={produtoNome}
          varianteNome={varianteNome}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
