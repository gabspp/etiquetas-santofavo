"use client";

// Fluxo de cozinha, mobile-first: selecionar o item (do catálogo ou
// livre) → conservação/abertura → validade → responsável → cópias →
// imprimir. Uma coluna, alvos grandes, botão de imprimir fixo na base.

import { useMemo, useState } from "react";
import {
  calcularValidade,
  formatarDataISO,
  MODO_LABEL,
  modosDisponiveis,
  parseDataISO,
  somarDias,
  temPrazoAbertura,
  TIPO_EVENTO_LABEL,
  type ModoConservacao,
} from "@/lib/validade/calcular-validade";
import {
  comQuantidade,
  formatarDataBR,
  type EtiquetaSnapshot,
  type QuantidadeValores,
} from "@/lib/zpl/gerar-zpl";
import { modoDoTextoConservacao, type ItemRecente } from "@/lib/etiquetas/itens-recentes";
import { registrarEtiqueta, registrarEtiquetaLivre } from "../actions";
import { FonteItem } from "./fonte-item";
import { ConservacaoPicker } from "./conservacao-picker";
import { AberturaToggle } from "./abertura-toggle";
import { ItemLivreCampos, type ItemLivreValores } from "./item-livre-campos";
import { QuantidadeCampo } from "./quantidade-campo";
import { QtyStepper } from "./qty-stepper";
import { DiasRapidos } from "./dias-rapidos";
import { ResponsavelPicker } from "@/components/responsavel-picker";
import { LabelPreview } from "./label-preview";
import { PrintButton } from "./print-button";
import { AppNav } from "@/components/app-nav";
import type { ItemCatalogo, Responsavel } from "./types";

function hojeISO(): string {
  const agora = new Date();
  return formatarDataISO(new Date(Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate())));
}

function itemLivreVazio(): ItemLivreValores {
  return { nome: "", modo: null, aberto: false, dataEvento: hojeISO(), validade: "" };
}

function quantidadeVazia(): QuantidadeValores {
  return { valor: "", unidade: "un" };
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xs uppercase tracking-widest text-ink-muted mb-2">{titulo}</h2>
      {children}
    </section>
  );
}

type ImprimirScreenProps = {
  itens: ItemCatalogo[];
  responsaveis: Responsavel[];
  itensRecentes: ItemRecente[];
  lojaCodigo: string;
};

export function ImprimirScreen({ itens, responsaveis, itensRecentes, lojaCodigo }: ImprimirScreenProps) {
  const [item, setItem] = useState<ItemCatalogo | null>(null);
  const [livre, setLivre] = useState(false);
  const [livreValores, setLivreValores] = useState<ItemLivreValores>(itemLivreVazio);
  const [quantidade, setQuantidade] = useState<QuantidadeValores>(quantidadeVazia);

  const [modo, setModo] = useState<ModoConservacao | null>(null);
  const [aberto, setAberto] = useState(false);
  const [dataEvento, setDataEvento] = useState(hojeISO());
  const [validadeManual, setValidadeManual] = useState<string | null>(null);
  const [ajustandoDatas, setAjustandoDatas] = useState(false);

  const [copias, setCopias] = useState(1);
  const [responsavel, setResponsavel] = useState<Responsavel | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  const emAndamento = !!item || livre;
  const modos = useMemo(() => (item ? modosDisponiveis(item) : []), [item]);
  const podeAbrir = !!item && temPrazoAbertura(item);

  function selecionarItem(novo: ItemCatalogo) {
    const modosDoItem = modosDisponiveis(novo);
    setItem(novo);
    setLivre(false);
    setModo(modosDoItem.length === 1 ? modosDoItem[0] : null);
    setAberto(false);
    setValidadeManual(null);
    setAjustandoDatas(false);
    setQuantidade(quantidadeVazia());
    setErro(null);
    setSucesso(null);
  }

  function abrirItemLivre(nomeInicial: string = "") {
    setItem(null);
    setLivre(true);
    setLivreValores({ ...itemLivreVazio(), nome: nomeInicial });
    setQuantidade(quantidadeVazia());
    setErro(null);
    setSucesso(null);
  }

  // Item recente (histórico de impressões livres) — pré-preenche o
  // formulário livre com o que foi usado da última vez; a conservação só é
  // pré-selecionada quando o texto histórico bate exatamente com um dos
  // três modos (ver modoDoTextoConservacao), senão fica em aberto pra
  // escolher. Mesmo padrão da tela Lista (iniciarRecente).
  function escolherRecente(recente: ItemRecente) {
    setItem(null);
    setLivre(true);
    setLivreValores({
      nome: recente.nome,
      modo: modoDoTextoConservacao(recente.conservacao),
      aberto: false,
      dataEvento: hojeISO(),
      validade: somarDias(hojeISO(), recente.dias),
    });
    setQuantidade(quantidadeVazia());
    setErro(null);
    setSucesso(null);
  }

  function cancelar() {
    setItem(null);
    setLivre(false);
    setModo(null);
    setAberto(false);
    setValidadeManual(null);
    setAjustandoDatas(false);
    setQuantidade(quantidadeVazia());
    setErro(null);
  }

  function selecionarModo(novoModo: ModoConservacao) {
    setModo(novoModo);
    setValidadeManual(null);
  }

  function alternarAberto(novoAberto: boolean) {
    setAberto(novoAberto);
    setValidadeManual(null);
  }

  function mudarDataEvento(iso: string) {
    setDataEvento(iso);
    setValidadeManual(null); // recalcula a validade a partir da nova data
  }

  const validadeCalculada = useMemo(() => {
    if (!item || !modo || !dataEvento) return null;
    try {
      return formatarDataISO(calcularValidade(modo, parseDataISO(dataEvento), item, aberto));
    } catch {
      return null;
    }
  }, [item, modo, dataEvento, aberto]);

  const validadeEfetiva = validadeManual ?? validadeCalculada;

  const previewSnapshot: EtiquetaSnapshot | null = useMemo(() => {
    if (livre) {
      if (!livreValores.nome.trim() || !livreValores.modo || !livreValores.validade) {
        return null;
      }
      return {
        produtoNome: comQuantidade(livreValores.nome, quantidade),
        conservacao: MODO_LABEL[livreValores.modo],
        tipoEvento: TIPO_EVENTO_LABEL[livreValores.aberto ? "abertura" : "manipulacao"],
        dataEvento: livreValores.dataEvento,
        dataValidade: livreValores.validade,
        responsavelNome: responsavel?.nome ?? "",
      };
    }
    if (!item || !modo || !validadeEfetiva) return null;
    return {
      produtoNome: comQuantidade(item.nome, quantidade),
      conservacao: MODO_LABEL[modo],
      tipoEvento: TIPO_EVENTO_LABEL[aberto ? "abertura" : "manipulacao"],
      dataEvento,
      dataValidade: validadeEfetiva,
      responsavelNome: responsavel?.nome ?? "",
    };
  }, [livre, livreValores, item, modo, aberto, validadeEfetiva, dataEvento, responsavel, quantidade]);

  const podeImprimir =
    !!previewSnapshot &&
    !!responsavel &&
    !carregando &&
    (livre
      ? livreValores.validade >= livreValores.dataEvento
      : true);

  async function handleImprimir() {
    if (!responsavel || !previewSnapshot) return;
    setCarregando(true);
    setErro(null);
    setSucesso(null);
    try {
      // O server action registra a etiqueta e enfileira o ZPL — o agente
      // de impressão da loja despacha para a impressora térmica.
      if (livre && livreValores.modo) {
        await registrarEtiquetaLivre({
          nome: livreValores.nome,
          conservacao: MODO_LABEL[livreValores.modo],
          tipoEvento: livreValores.aberto ? "abertura" : "manipulacao",
          dataEvento: livreValores.dataEvento,
          dataValidade: livreValores.validade,
          quantidade,
          copias,
          responsavelId: responsavel.id,
        });
      } else if (item && modo) {
        await registrarEtiqueta({
          origem: item.origem,
          itemId: item.id,
          modo,
          aberto,
          dataEvento,
          dataValidadeAjustada: validadeManual,
          quantidade,
          copias,
          responsavelId: responsavel.id,
        });
      } else {
        return;
      }

      // Pronto para a próxima: mantém o responsável (o mesmo operador
      // tende a imprimir várias em sequência).
      setSucesso(
        `${previewSnapshot.produtoNome} — ${copias} ${copias === 1 ? "etiqueta enviada para a impressora" : "etiquetas enviadas para a impressora"}.`
      );
      setItem(null);
      setLivre(false);
      setModo(null);
      setAberto(false);
      setCopias(1);
      setValidadeManual(null);
      setAjustandoDatas(false);
      setQuantidade(quantidadeVazia());
      setDataEvento(hojeISO());
      setLivreValores(itemLivreVazio());
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha ao imprimir a etiqueta.");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className={`mx-auto w-full max-w-lg px-4 pt-4 ${emAndamento ? "pb-32" : "pb-8"}`}>
        <header className="mb-5 flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h1 className="font-serif text-xl text-ink">Imprimir etiqueta</h1>
            <span className="text-xs uppercase tracking-widest text-ink-muted">
              Santo Favo {lojaCodigo}
            </span>
          </div>
          <AppNav />
        </header>

        {sucesso && !emAndamento && (
          <p className="mb-4 rounded-lg border border-brand-verde bg-bg-card px-4 py-3 text-sm text-ink">
            {sucesso}
          </p>
        )}

        {!emAndamento ? (
          <FonteItem
            itens={itens}
            itensRecentes={itensRecentes}
            onEscolherCatalogo={selecionarItem}
            onEscolherRecente={escolherRecente}
            onNovoLivre={abrirItemLivre}
          />
        ) : (
          <div className="flex flex-col gap-6">
            {/* Item selecionado / item livre */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-ink bg-bg-card px-4 py-3">
              <span className="text-lg font-medium text-ink leading-snug">
                {livre ? "Item livre" : item!.nome}
              </span>
              <button
                type="button"
                onClick={cancelar}
                className="shrink-0 rounded-pill border border-rule px-3.5 py-1.5 text-xs uppercase tracking-wider text-ink-soft transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.96]"
              >
                {livre ? "Cancelar" : "Trocar"}
              </button>
            </div>

            <Secao titulo="Quantidade (opcional)">
              <QuantidadeCampo valores={quantidade} onChange={setQuantidade} />
            </Secao>

            {livre ? (
              <ItemLivreCampos valores={livreValores} onChange={setLivreValores} />
            ) : (
              <>
                <Secao titulo="Conservação">
                  <ConservacaoPicker
                    modos={modos}
                    prazos={item!}
                    selecionado={modo}
                    onSelecionar={selecionarModo}
                  />
                </Secao>

                {podeAbrir && (
                  <Secao titulo="Embalagem">
                    <AberturaToggle aberto={aberto} onChange={alternarAberto} />
                  </Secao>
                )}

                {modo && validadeEfetiva && (
                  <Secao titulo="Validade">
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-rule-soft bg-bg-card px-4 py-3">
                      <span className="text-lg font-medium text-ink tabular-nums">
                        {formatarDataBR(validadeEfetiva)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setAjustandoDatas((v) => !v)}
                        className="shrink-0 rounded-pill border border-rule px-3.5 py-1.5 text-xs uppercase tracking-wider text-ink-soft transition-[transform,border-color] hover:border-ink focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-2 active:scale-[0.96]"
                      >
                        {ajustandoDatas ? "Fechar" : "Ajustar"}
                      </button>
                    </div>
                    {ajustandoDatas && (
                      <div className="mt-2 grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-ink-soft mb-1.5">
                            {aberto ? "Abertura" : "Manipulação"}
                          </label>
                          <input
                            type="date"
                            value={dataEvento}
                            onChange={(e) => mudarDataEvento(e.target.value)}
                            className="w-full rounded-md border border-rule-soft bg-bg-card px-3 py-2.5 text-base text-ink focus:outline-none focus:border-ink"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-ink-soft mb-1.5">Validade</label>
                          <input
                            type="date"
                            value={validadeEfetiva}
                            min={dataEvento}
                            onChange={(e) => setValidadeManual(e.target.value)}
                            className="w-full rounded-md border border-rule-soft bg-bg-card px-3 py-2.5 text-base text-ink focus:outline-none focus:border-ink"
                          />
                        </div>
                        <div className="col-span-2">
                          <DiasRapidos
                            onEscolher={(dias) => setValidadeManual(somarDias(dataEvento, dias))}
                          />
                        </div>
                      </div>
                    )}
                  </Secao>
                )}
              </>
            )}

            <Secao titulo="Responsável">
              <ResponsavelPicker
                responsaveis={responsaveis}
                selecionado={responsavel}
                onSelecionar={setResponsavel}
              />
            </Secao>

            <Secao titulo="Cópias">
              <QtyStepper value={copias} onChange={setCopias} />
            </Secao>

            {previewSnapshot && (
              <Secao titulo="Etiqueta">
                <LabelPreview snapshot={previewSnapshot} />
              </Secao>
            )}

            {erro && <p className="text-sm text-brand-rosa">{erro}</p>}
          </div>
        )}
      </div>

      {/* Barra de impressão fixa — só com item selecionado */}
      {emAndamento && (
        <div className="fixed inset-x-0 bottom-0 border-t border-rule-soft bg-bg">
          <div className="mx-auto w-full max-w-lg px-4 py-3">
            <PrintButton
              disabled={!podeImprimir}
              carregando={carregando}
              copias={copias}
              onClick={handleImprimir}
            />
          </div>
        </div>
      )}
    </div>
  );
}
