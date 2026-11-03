"use client";

// Cards empilhados (não <table> — fila comprida em celular vira ilegível
// numa tabela de verdade) com o que entrou na fila e o status do envio.

import { MODO_LABEL } from "@/lib/validade/calcular-validade";
import { formatarDataBR } from "@/lib/zpl/gerar-zpl";
import { type LinhaFila, type ResultadoLinha, validadePrevista } from "./types";

type FilaTabelaProps = {
  fila: LinhaFila[];
  resultados: Record<string, ResultadoLinha>;
  dataEvento: string;
  podeEditar: boolean;
  onRemover: (chave: string) => void;
};

function nomeDaLinha(linha: LinhaFila): string {
  return linha.tipo === "catalogo" ? linha.item.nome : linha.nome;
}

function StatusBadge({ resultado }: { resultado: ResultadoLinha | undefined }) {
  switch (resultado?.status) {
    case "enviando":
      return <span className="text-xs text-ink-muted">Enviando...</span>;
    case "sucesso":
      return <span className="text-xs text-brand-verde font-medium">✓ Impressa</span>;
    case "erro":
      return <span className="text-xs text-brand-rosa">{resultado.mensagem}</span>;
    default:
      return null;
  }
}

export function FilaTabela({ fila, resultados, dataEvento, podeEditar, onRemover }: FilaTabelaProps) {
  return (
    <div className="flex flex-col gap-2">
      {fila.map((linha) => {
        const resultado = resultados[linha.chave];
        const enviada = resultado?.status === "sucesso";
        return (
          <div
            key={linha.chave}
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 ${
              enviada ? "border-brand-verde/40 bg-bg-card" : "border-rule-soft bg-bg-card"
            }`}
          >
            <div className="min-w-0">
              <p className="text-base font-medium text-ink leading-snug truncate">{nomeDaLinha(linha)}</p>
              <p className="text-xs text-ink-muted mt-0.5">
                {MODO_LABEL[linha.modo]} · vence {formatarDataBR(validadePrevista(linha, dataEvento))} ·{" "}
                {linha.copias} {linha.copias === 1 ? "cópia" : "cópias"}
              </p>
              <StatusBadge resultado={resultado} />
            </div>
            <button
              type="button"
              disabled={!podeEditar}
              onClick={() => onRemover(linha.chave)}
              aria-label={`Remover ${nomeDaLinha(linha)}`}
              className="shrink-0 w-9 h-9 rounded-full border border-rule-soft text-ink-soft transition-colors hover:border-ink disabled:opacity-30"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
