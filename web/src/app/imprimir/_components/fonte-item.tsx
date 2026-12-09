"use client";

// As três formas de começar uma etiqueta nova: buscar no catálogo (validade
// automática), tocar num item recente (do histórico de impressões livres —
// só confirma/ajusta) ou abrir um item novo em branco (primeira vez que
// esse nome aparece). Compartilhado entre /imprimir (item único) e /lista
// (em lote) — a maioria do uso é de insumos fora do catálogo, então a tela
// inicial é busca + recentes, nunca a parede inteira de produtos cadastrados.

import { useMemo, useState } from "react";
import { modosDisponiveis, MODO_LABEL } from "@/lib/validade/calcular-validade";
import type { ItemRecente } from "@/lib/etiquetas/itens-recentes";
import type { ItemCatalogo } from "@/types/models";

const GRUPO_SEM_NOME = "Outros";

type FonteItemProps = {
  itens: ItemCatalogo[];
  itensRecentes: ItemRecente[];
  onEscolherCatalogo: (item: ItemCatalogo) => void;
  onEscolherRecente: (item: ItemRecente) => void;
  /** Sem argumento: form de novo item em branco (botão "+ Novo item"). Com
   * nome: pula direto pro form já preenchido (Enter na busca). */
  onNovoLivre: (nomeInicial?: string) => void;
};

export function FonteItem({
  itens,
  itensRecentes,
  onEscolherCatalogo,
  onEscolherRecente,
  onNovoLivre,
}: FonteItemProps) {
  const [busca, setBusca] = useState("");
  const termo = busca.trim().toLowerCase();

  const recentesFiltrados = useMemo(
    () => (termo ? itensRecentes.filter((i) => i.nome.toLowerCase().includes(termo)) : itensRecentes),
    [itensRecentes, termo]
  );

  // Catálogo só aparece depois de digitar — a lista inteira de insumos
  // cadastrados não ajuda em nada na tela inicial (a maior parte do uso é
  // pra item fora do catálogo mesmo).
  const gruposCatalogo = useMemo(() => {
    if (!termo) return [];
    const filtrados = itens.filter((p) => p.nome.toLowerCase().includes(termo));
    const mapa = new Map<string, ItemCatalogo[]>();
    for (const item of filtrados) {
      const grupo = item.grupo || GRUPO_SEM_NOME;
      const lista = mapa.get(grupo) ?? [];
      lista.push(item);
      mapa.set(grupo, lista);
    }
    return Array.from(mapa.entries());
  }, [itens, termo]);

  const semResultado = gruposCatalogo.length === 0 && recentesFiltrados.length === 0;

  return (
    <div className="flex flex-col gap-4">
      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        onKeyDown={(e) => {
          // Enter com algo digitado = "nunca vi isso na lista, cria logo" —
          // pula direto pro form de novo item já com o nome. Toque continua
          // podendo escolher um item visível na lista normalmente.
          if (e.key === "Enter" && busca.trim()) {
            e.preventDefault();
            onNovoLivre(busca.trim());
          }
        }}
        placeholder="Buscar item..."
        className="w-full rounded-lg border border-rule-soft bg-bg-card px-4 py-3.5 text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink transition-colors"
      />

      <button
        type="button"
        onClick={() => onNovoLivre()}
        className="w-full min-h-[48px] rounded-lg border border-dashed border-rule px-4 py-3 text-left text-sm font-medium text-ink-soft transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.98]"
      >
        + Novo item — nunca impresso antes
      </button>

      {recentesFiltrados.length > 0 && (
        <section>
          <h2 className="text-xs uppercase tracking-widest text-ink-muted mb-2">Itens recentes</h2>
          <div className="flex flex-col gap-2">
            {recentesFiltrados.map((item) => (
              <button
                key={item.nome}
                type="button"
                onClick={() => onEscolherRecente(item)}
                className="w-full min-h-[56px] rounded-lg border border-rule-soft bg-bg-card px-4 py-3 text-left transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.98]"
              >
                <span className="block text-base font-medium text-ink leading-snug">{item.nome}</span>
                <span className="block text-xs text-ink-muted mt-0.5">
                  última vez: {item.conservacao} · {item.dias} {item.dias === 1 ? "dia" : "dias"}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {gruposCatalogo.map(([grupo, lista]) => (
        <section key={grupo}>
          <h2 className="text-xs uppercase tracking-widest text-ink-muted mb-2">{grupo}</h2>
          <div className="flex flex-col gap-2">
            {lista.map((item) => {
              const modos = modosDisponiveis(item);
              return (
                <button
                  key={`${item.origem}:${item.id}`}
                  type="button"
                  onClick={() => onEscolherCatalogo(item)}
                  className="w-full min-h-[56px] rounded-lg border border-rule-soft bg-bg-card px-4 py-3 text-left transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.98]"
                >
                  <span className="block text-base font-medium text-ink leading-snug">{item.nome}</span>
                  <span className="block text-xs text-ink-muted mt-0.5">
                    {modos.map((m) => MODO_LABEL[m]).join(" · ")}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}

      {semResultado && termo && (
        <p className="text-ink-muted text-sm text-center py-4">
          Nenhum item encontrado — toque em + Novo item acima.
        </p>
      )}
    </div>
  );
}
