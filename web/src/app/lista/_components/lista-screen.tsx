"use client";

// Orquestrador do modo Lista: estado do lote inteiro aqui (igual ao padrão
// de ImprimirScreen — um componente dono do estado, subcomponentes
// controlados). Responsável e data de manipulação valem pro lote inteiro;
// cada linha guarda "dias" (não uma data absoluta), então mudar a data
// depois de já ter linhas na fila recalcula a validade de todas as
// pendentes automaticamente.

import { useState } from "react";
import {
  formatarDataISO,
  modosDisponiveis,
  MODO_LABEL,
  somarDias,
} from "@/lib/validade/calcular-validade";
import type { QuantidadeValores } from "@/lib/zpl/gerar-zpl";
import { modoDoTextoConservacao, type ItemRecente } from "@/lib/etiquetas/itens-recentes";
import type { ItemCatalogo, Responsavel } from "@/types/models";
import { AppNav } from "@/components/app-nav";
import { ResponsavelPicker } from "@/components/responsavel-picker";
import { registrarEtiqueta, registrarEtiquetaLivre } from "@/app/imprimir/actions";
import { FonteItem } from "@/app/imprimir/_components/fonte-item";
import { LinhaForm } from "./linha-form";
import { FilaTabela } from "./fila-tabela";
import {
  novaChave,
  type LinhaFila,
  type Rascunho,
  type ResultadoLinha,
} from "./types";

const QUANTIDADE_VAZIA: QuantidadeValores = { valor: "", unidade: "un" };

function hojeISO(): string {
  const agora = new Date();
  return formatarDataISO(new Date(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())));
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs uppercase tracking-widest text-ink-muted mb-2">{titulo}</h2>
      {children}
    </section>
  );
}

type ListaScreenProps = {
  itens: ItemCatalogo[];
  responsaveis: Responsavel[];
  itensRecentes: ItemRecente[];
  lojaCodigo: string;
};

export function ListaScreen({ itens, responsaveis, itensRecentes, lojaCodigo }: ListaScreenProps) {
  const [responsavel, setResponsavel] = useState<Responsavel | null>(null);
  const [dataEvento, setDataEvento] = useState(hojeISO());

  const [rascunho, setRascunho] = useState<Rascunho | null>(null);
  const [fila, setFila] = useState<LinhaFila[]>([]);
  const [resultados, setResultados] = useState<Record<string, ResultadoLinha>>({});
  const [enviando, setEnviando] = useState(false);

  function iniciarCatalogo(item: ItemCatalogo) {
    const modos = modosDisponiveis(item);
    setRascunho({
      tipo: "catalogo",
      item,
      modo: modos.length === 1 ? modos[0] : null,
      diasOverride: null,
      copias: 1,
    });
  }

  function iniciarRecente(item: ItemRecente) {
    setRascunho({
      tipo: "livre",
      nome: item.nome,
      modo: modoDoTextoConservacao(item.conservacao),
      dias: item.dias,
      copias: 1,
      conservacaoHistorica: item.conservacao,
    });
  }

  function iniciarNovoLivre(nomeInicial: string = "") {
    setRascunho({ tipo: "livre", nome: nomeInicial, modo: null, dias: null, copias: 1, conservacaoHistorica: null });
  }

  function adicionarALista() {
    if (!rascunho) return;

    // Desestruturado para variáveis locais antes do closure do setFila: o
    // TypeScript não propaga o narrowing de `rascunho.modo` (verificado
    // logo abaixo) para dentro de uma função aninhada, só de uma const local.
    if (rascunho.tipo === "catalogo") {
      const { item, modo, diasOverride, copias } = rascunho;
      if (!modo) return;
      const novaLinha: LinhaFila = { tipo: "catalogo", chave: novaChave(), item, modo, diasOverride, copias };
      setFila((f) => [...f, novaLinha]);
    } else {
      const { nome, modo, dias, copias } = rascunho;
      if (!modo || dias == null) return;
      const novaLinha: LinhaFila = { tipo: "livre", chave: novaChave(), nome: nome.trim(), modo, dias, copias };
      setFila((f) => [...f, novaLinha]);
    }
    setRascunho(null);
  }

  function removerLinha(chave: string) {
    setFila((f) => f.filter((l) => l.chave !== chave));
    setResultados((r) => Object.fromEntries(Object.entries(r).filter(([k]) => k !== chave)));
  }

  function limparFila() {
    setFila([]);
    setResultados({});
  }

  async function enviarFila() {
    if (!responsavel || fila.length === 0) return;
    setEnviando(true);

    const pendentes = fila.filter((l) => resultados[l.chave]?.status !== "sucesso");
    for (const linha of pendentes) {
      setResultados((r) => ({ ...r, [linha.chave]: { status: "enviando" } }));
      try {
        const resultado =
          linha.tipo === "catalogo"
            ? await registrarEtiqueta({
                origem: linha.item.origem,
                itemId: linha.item.id,
                modo: linha.modo,
                aberto: false,
                dataEvento,
                dataValidadeAjustada:
                  linha.diasOverride != null ? somarDias(dataEvento, linha.diasOverride) : null,
                quantidade: QUANTIDADE_VAZIA,
                copias: linha.copias,
                responsavelId: responsavel.id,
              })
            : await registrarEtiquetaLivre({
                nome: linha.nome,
                conservacao: MODO_LABEL[linha.modo],
                tipoEvento: "manipulacao",
                dataEvento,
                dataValidade: somarDias(dataEvento, linha.dias),
                quantidade: QUANTIDADE_VAZIA,
                copias: linha.copias,
                responsavelId: responsavel.id,
              });
        setResultados((r) => ({
          ...r,
          [linha.chave]: { status: "sucesso", etiquetaId: resultado.etiquetaId },
        }));
      } catch (err) {
        setResultados((r) => ({
          ...r,
          [linha.chave]: {
            status: "erro",
            mensagem: err instanceof Error ? err.message : "Falha ao imprimir.",
          },
        }));
      }
    }
    setEnviando(false);
  }

  const totalSucesso = Object.values(resultados).filter((r) => r.status === "sucesso").length;
  const totalErro = Object.values(resultados).filter((r) => r.status === "erro").length;
  const pendentesCount = fila.length - totalSucesso;
  const tudoEnviado = fila.length > 0 && totalSucesso === fila.length;

  return (
    <div className="min-h-screen bg-bg">
      <div className={`mx-auto w-full max-w-lg px-4 pt-4 ${fila.length > 0 ? "pb-32" : "pb-8"}`}>
        <header className="mb-5 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h1 className="font-serif text-xl text-ink">Lista de etiquetas</h1>
            <span className="text-xs uppercase tracking-widest text-ink-muted">
              Santo Favo {lojaCodigo}
            </span>
          </div>
          <AppNav />
        </header>

        <div className="flex flex-col gap-6">
          <Secao titulo="Responsável">
            <ResponsavelPicker
              responsaveis={responsaveis}
              selecionado={responsavel}
              onSelecionar={setResponsavel}
            />
          </Secao>

          <Secao titulo="Data de manipulação (vale para todo o lote)">
            <input
              type="date"
              value={dataEvento}
              onChange={(e) => setDataEvento(e.target.value)}
              className="w-full rounded-md border border-rule-soft bg-bg-card px-3.5 py-3 text-base text-ink focus:outline-none focus:border-ink"
            />
          </Secao>

          <Secao titulo="Adicionar item">
            {rascunho ? (
              <LinhaForm
                rascunho={rascunho}
                dataEvento={dataEvento}
                onChange={setRascunho}
                onAdicionar={adicionarALista}
                onCancelar={() => setRascunho(null)}
              />
            ) : (
              <FonteItem
                itens={itens}
                itensRecentes={itensRecentes}
                onEscolherCatalogo={iniciarCatalogo}
                onEscolherRecente={iniciarRecente}
                onNovoLivre={iniciarNovoLivre}
              />
            )}
          </Secao>

          {fila.length > 0 && (
            <Secao titulo={`Fila (${fila.length})`}>
              <div className="flex flex-col gap-3">
                {tudoEnviado && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-brand-verde/40 bg-bg-card px-4 py-3">
                    <p className="text-sm text-ink">
                      Todas as {fila.length} etiquetas foram impressas.
                    </p>
                    <button
                      type="button"
                      onClick={limparFila}
                      className="shrink-0 text-sm text-ink-soft underline underline-offset-2"
                    >
                      Nova lista
                    </button>
                  </div>
                )}
                <FilaTabela
                  fila={fila}
                  resultados={resultados}
                  dataEvento={dataEvento}
                  podeEditar={!enviando}
                  onRemover={removerLinha}
                />
              </div>
            </Secao>
          )}
        </div>
      </div>

      {fila.length > 0 && !tudoEnviado && (
        <div className="fixed inset-x-0 bottom-0 border-t border-rule-soft bg-bg">
          <div className="mx-auto w-full max-w-lg px-4 py-3 flex flex-col gap-2">
            {totalErro > 0 && !enviando && (
              <p className="text-xs text-brand-rosa text-center">
                {totalErro} {totalErro === 1 ? "etiqueta falhou" : "etiquetas falharam"} — toque para
                tentar de novo.
              </p>
            )}
            <button
              type="button"
              disabled={!responsavel || enviando}
              onClick={enviarFila}
              className="w-full min-h-[64px] rounded-lg bg-ink text-bg text-lg font-medium transition-[transform,opacity] hover:opacity-90 focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.98] disabled:opacity-40 disabled:active:scale-100"
            >
              {enviando
                ? `Imprimindo... (${totalSucesso}/${fila.length})`
                : totalErro > 0
                  ? `Tentar de novo (${pendentesCount})`
                  : `Imprimir ${fila.length} ${fila.length === 1 ? "etiqueta" : "etiquetas"}`}
            </button>
            {!responsavel && (
              <p className="text-xs text-ink-muted text-center">
                Escolha um responsável para imprimir.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
