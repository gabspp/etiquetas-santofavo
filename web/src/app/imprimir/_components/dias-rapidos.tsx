"use client";

// Atalhos de dias pra preencher validade sem abrir o calendário nativo. Só
// emite o número escolhido — quem usa decide o que fazer (somarDias numa
// data, ou direto num campo de "dias" que já é número).

type DiasRapidosProps = {
  onEscolher: (dias: number) => void;
  opcoes?: number[];
};

const PADRAO = [3, 5, 7, 30];

export function DiasRapidos({ onEscolher, opcoes = PADRAO }: DiasRapidosProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((dias) => (
        <button
          key={dias}
          type="button"
          onClick={() => onEscolher(dias)}
          className="rounded-pill border border-rule-soft px-3.5 py-2 text-sm font-medium text-ink-soft transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.96]"
        >
          +{dias} {dias === 1 ? "dia" : "dias"}
        </button>
      ))}
    </div>
  );
}
