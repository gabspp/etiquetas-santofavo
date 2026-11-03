"use client";

// Confirma/ajusta o item escolhido antes de entrar na fila. Catálogo: nome
// fixo, dias é sobreposição opcional (em branco = prazo automático).
// Livre/novo: nome editável, dias sempre obrigatório (não existe prazo
// cadastrado pra calcular). Conservação usa os mesmos três modos nos dois
// casos — item livre aqui não é mais texto solto, é um dos três, pra bater
// com o histórico de "itens recentes" de forma confiável.

import {
  MODO_LABEL,
  modosDisponiveis,
  type ModoConservacao,
  type PrazosConservacao,
} from "@/lib/validade/calcular-validade";
import { formatarDataBR } from "@/lib/zpl/gerar-zpl";
import { ConservacaoPicker } from "@/app/imprimir/_components/conservacao-picker";
import { QtyStepper } from "@/app/imprimir/_components/qty-stepper";
import { validadePrevista, type Rascunho } from "./types";

const DIAS_POR_MODO: Record<ModoConservacao, keyof PrazosConservacao> = {
  ambiente: "dias_ambiente",
  refrigerado: "dias_refrigerado",
  congelado: "dias_congelado",
};

const MODOS_TODOS: ModoConservacao[] = ["ambiente", "refrigerado", "congelado"];

const inputCls =
  "w-full rounded-md border border-rule-soft bg-bg-card px-3.5 py-3 text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink";

type LinhaFormProps = {
  rascunho: Rascunho;
  dataEvento: string;
  onChange: (rascunho: Rascunho) => void;
  onAdicionar: () => void;
  onCancelar: () => void;
};

export function LinhaForm({ rascunho, dataEvento, onChange, onAdicionar, onCancelar }: LinhaFormProps) {
  // Narrado em cada ramo (em vez de um `pronta: boolean` solto) para o
  // TypeScript enxergar que `modo`/`dias` não são nulos ali dentro.
  const validade =
    rascunho.tipo === "catalogo"
      ? rascunho.modo != null
        ? validadePrevista(
            { tipo: "catalogo", item: rascunho.item, modo: rascunho.modo, diasOverride: rascunho.diasOverride },
            dataEvento
          )
        : null
      : rascunho.nome.trim() !== "" && rascunho.modo != null && rascunho.dias != null && rascunho.dias >= 0
        ? validadePrevista({ tipo: "livre", dias: rascunho.dias }, dataEvento)
        : null;
  const pronta = validade != null;

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-ink bg-bg-card p-4">
      {rascunho.tipo === "catalogo" ? (
        <>
          <p className="text-base font-medium text-ink">{rascunho.item.nome}</p>
          <ConservacaoPicker
            modos={modosDisponiveis(rascunho.item)}
            prazos={rascunho.item}
            selecionado={rascunho.modo}
            onSelecionar={(modo) => onChange({ ...rascunho, modo })}
          />
          {rascunho.modo && (
            <div>
              <label className="block text-xs font-medium text-ink-soft mb-1.5">
                Dias até vencer (opcional — em branco usa o prazo automático,{" "}
                {rascunho.item[DIAS_POR_MODO[rascunho.modo]]} dias)
              </label>
              <input
                type="number"
                min={0}
                value={rascunho.diasOverride ?? ""}
                onChange={(e) =>
                  onChange({
                    ...rascunho,
                    diasOverride: e.target.value === "" ? null : Number(e.target.value),
                  })
                }
                placeholder={String(rascunho.item[DIAS_POR_MODO[rascunho.modo]] ?? "")}
                className={inputCls}
              />
            </div>
          )}
        </>
      ) : (
        <>
          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1.5">Nome do item</label>
            <input
              type="text"
              value={rascunho.nome}
              onChange={(e) => onChange({ ...rascunho, nome: e.target.value })}
              placeholder="ex: Brigadeiro Gourmet"
              className={inputCls}
              autoFocus
            />
          </div>

          {rascunho.conservacaoHistorica && !rascunho.modo && (
            <p className="text-xs text-ink-muted">
              Última vez: {rascunho.conservacaoHistorica} · {rascunho.dias ?? "?"}{" "}
              {rascunho.dias === 1 ? "dia" : "dias"} — escolha a conservação abaixo.
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2">
            {MODOS_TODOS.map((modo) => {
              const ativo = rascunho.modo === modo;
              return (
                <button
                  key={modo}
                  type="button"
                  onClick={() => onChange({ ...rascunho, modo })}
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

          <div>
            <label className="block text-xs font-medium text-ink-soft mb-1.5">Dias até vencer</label>
            <input
              type="number"
              min={0}
              value={rascunho.dias ?? ""}
              onChange={(e) =>
                onChange({ ...rascunho, dias: e.target.value === "" ? null : Number(e.target.value) })
              }
              placeholder="ex: 30"
              className={inputCls}
            />
          </div>
        </>
      )}

      <div>
        <label className="block text-xs font-medium text-ink-soft mb-1.5">Cópias</label>
        <QtyStepper value={rascunho.copias} onChange={(copias) => onChange({ ...rascunho, copias })} />
      </div>

      {validade && (
        <p className="text-sm text-ink-soft">
          Validade: <span className="font-medium text-ink">{formatarDataBR(validade)}</span>
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="flex-1 min-h-[48px] rounded-lg border border-rule-soft px-4 py-2.5 text-sm font-medium text-ink-soft transition-colors hover:border-ink"
        >
          Cancelar
        </button>
        <button
          type="button"
          disabled={!pronta}
          onClick={onAdicionar}
          className="flex-[2] min-h-[48px] rounded-lg bg-ink text-bg px-4 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Adicionar à lista
        </button>
      </div>
    </div>
  );
}
