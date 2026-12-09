"use client";

// Seletor de conservação em 3 botões fixos — usado no caminho "item livre"
// (sem prazo cadastrado, então sem contagem de dias no botão, diferente do
// ConservacaoPicker de catálogo). Compartilhado entre /imprimir e /lista: os
// mesmos três modos, pra bater com o histórico de "itens recentes" de forma
// confiável (texto livre variava: "congelada", "-18 freezer" etc.).

import { MODO_LABEL, type ModoConservacao } from "@/lib/validade/calcular-validade";

const MODOS_TODOS: ModoConservacao[] = ["ambiente", "refrigerado", "congelado"];

type ModoConservacaoBotoesProps = {
  selecionado: ModoConservacao | null;
  onSelecionar: (modo: ModoConservacao) => void;
};

export function ModoConservacaoBotoes({ selecionado, onSelecionar }: ModoConservacaoBotoesProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      {MODOS_TODOS.map((modo) => {
        const ativo = selecionado === modo;
        return (
          <button
            key={modo}
            type="button"
            onClick={() => onSelecionar(modo)}
            className={`flex-1 min-h-[52px] rounded-lg border px-4 py-2.5 text-base font-medium transition-[transform,border-color,background-color] focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.98] ${
              ativo
                ? "bg-ink text-bg border-ink"
                : "bg-bg text-ink border-rule-soft hover:border-ink"
            }`}
          >
            {MODO_LABEL[modo]}
          </button>
        );
      })}
    </div>
  );
}
