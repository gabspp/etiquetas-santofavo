"use client";

// Campos de um item fora do catálogo (products/recipes). Sem prazo
// cadastrado pra calcular nada — nome e validade são digitados/ajustados à
// mão; conservação usa os mesmos três modos fixos do resto do app (não é
// mais texto livre — isso é o que deixa o histórico de "itens recentes"
// confiável: antes "congelada"/"-18 freezer"/etc nunca batiam entre si).

import { somarDias } from "@/lib/validade/calcular-validade";
import type { ModoConservacao } from "@/lib/validade/calcular-validade";
import { AberturaToggle } from "./abertura-toggle";
import { ModoConservacaoBotoes } from "./modo-conservacao-botoes";
import { DiasRapidos } from "./dias-rapidos";

export type ItemLivreValores = {
  nome: string;
  modo: ModoConservacao | null;
  aberto: boolean;
  dataEvento: string;
  validade: string;
};

type ItemLivreCamposProps = {
  valores: ItemLivreValores;
  onChange: (valores: ItemLivreValores) => void;
};

const inputCls =
  "w-full rounded-md border border-rule-soft bg-bg-card px-3.5 py-3 text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink";

export function ItemLivreCampos({ valores, onChange }: ItemLivreCamposProps) {
  function set<K extends keyof ItemLivreValores>(chave: K, valor: ItemLivreValores[K]) {
    onChange({ ...valores, [chave]: valor });
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-xs font-medium text-ink-soft mb-1.5">Nome do item</label>
        <input
          type="text"
          value={valores.nome}
          onChange={(e) => set("nome", e.target.value)}
          placeholder="ex: Farinha de amêndoas (novo fornecedor)"
          className={inputCls}
          autoFocus
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-ink-soft mb-1.5">Conservação</label>
        <ModoConservacaoBotoes selecionado={valores.modo} onSelecionar={(modo) => set("modo", modo)} />
      </div>

      <AberturaToggle aberto={valores.aberto} onChange={(aberto) => set("aberto", aberto)} />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-ink-soft mb-1.5">
            {valores.aberto ? "Abertura" : "Manipulação"}
          </label>
          <input
            type="date"
            value={valores.dataEvento}
            onChange={(e) => set("dataEvento", e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-ink-soft mb-1.5">Validade</label>
          <input
            type="date"
            value={valores.validade}
            min={valores.dataEvento}
            onChange={(e) => set("validade", e.target.value)}
            className={inputCls}
          />
        </div>
      </div>

      <DiasRapidos onEscolher={(dias) => set("validade", somarDias(valores.dataEvento, dias))} />
    </div>
  );
}
