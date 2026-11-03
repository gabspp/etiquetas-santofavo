import {
  calcularValidade,
  formatarDataISO,
  MODO_LABEL,
  parseDataISO,
  somarDias,
  type ModoConservacao,
} from "@/lib/validade/calcular-validade";
import type { ItemCatalogo } from "@/types/models";

// ─── Linhas já confirmadas, na fila ────────────────────────────────

export type LinhaCatalogo = {
  tipo: "catalogo";
  chave: string;
  item: ItemCatalogo;
  modo: ModoConservacao;
  /** null = usa o prazo automático do item; preenchido só quando o
   * operador sobrepõe manualmente pra essa impressão. */
  diasOverride: number | null;
  copias: number;
};

export type LinhaLivre = {
  tipo: "livre";
  chave: string;
  nome: string;
  modo: ModoConservacao;
  /** Sempre obrigatório — item livre não tem prazo cadastrado. */
  dias: number;
  copias: number;
};

export type LinhaFila = LinhaCatalogo | LinhaLivre;

export type ResultadoLinha =
  | { status: "pendente" }
  | { status: "enviando" }
  | { status: "sucesso"; etiquetaId: string }
  | { status: "erro"; mensagem: string };

// ─── Rascunho — item sendo configurado antes de entrar na fila ────

export type RascunhoCatalogo = {
  tipo: "catalogo";
  item: ItemCatalogo;
  modo: ModoConservacao | null;
  diasOverride: number | null;
  copias: number;
};

export type RascunhoLivre = {
  tipo: "livre";
  nome: string;
  modo: ModoConservacao | null;
  dias: number | null;
  copias: number;
  /** Texto de conservação da última vez que esse nome_livre foi impresso
   * (histórico, não necessariamente um dos três modos) — só vira dica na
   * tela, nunca pré-seleciona um modo por conta própria. */
  conservacaoHistorica: string | null;
};

export type Rascunho = RascunhoCatalogo | RascunhoLivre;

/** Chave de linha sem depender de crypto.randomUUID() — a loja acessa o
 * app por http puro na rede local (não é contexto seguro), e randomUUID só
 * existe em contexto seguro. */
let proximaChave = 0;
export function novaChave(): string {
  proximaChave += 1;
  return `linha-${Date.now()}-${proximaChave}`;
}

/** Tenta casar o texto histórico de conservação com um dos três modos
 * fixos — só acontece quando bate exatamente (ex.: alguém já imprimiu esse
 * item pela própria tela Lista antes, que sempre grava um dos três). */
export function modoDoTextoConservacao(texto: string): ModoConservacao | null {
  const par = (Object.entries(MODO_LABEL) as [ModoConservacao, string][]).find(
    ([, label]) => label === texto
  );
  return par ? par[0] : null;
}

/** Validade prevista de uma linha (fila ou rascunho válido), a partir da
 * data de manipulação compartilhada do lote — mesma conta que o server
 * action faz na hora de gravar, usada aqui só para o operador conferir
 * antes de enviar. */
export function validadePrevista(
  linha: LinhaFila | { tipo: "catalogo"; item: ItemCatalogo; modo: ModoConservacao; diasOverride: number | null } | { tipo: "livre"; dias: number },
  dataEvento: string
): string {
  if (linha.tipo === "livre") return somarDias(dataEvento, linha.dias);
  if (linha.diasOverride != null) return somarDias(dataEvento, linha.diasOverride);
  return formatarDataISO(calcularValidade(linha.modo, parseDataISO(dataEvento), linha.item, false));
}
