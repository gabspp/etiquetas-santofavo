import { parseDataISO } from "@/lib/validade/calcular-validade";

/**
 * Uma linha de `etiquetas` com `nome_livre` preenchido — item impresso fora
 * do catálogo (products/recipes). É o histórico real de que a tela Lista se
 * aproveita pra sugerir "itens recentes" sem precisar cadastrar nada.
 */
export type HistoricoLivreLinha = {
  nome_livre: string | null;
  conservacao: string;
  data_base: string;
  data_validade: string;
  impressa_em: string | null;
};

export type ItemRecente = {
  nome: string;
  /** Texto como foi gravado da última vez — histórico livre, então nem
   * sempre bate com um dos três `MODO_LABEL` (ex.: "congelada"). A tela usa
   * isso só como dica, nunca pré-seleciona um modo a partir daqui. */
  conservacao: string;
  /** data_validade − data_base da ocorrência mais recente, em dias. */
  dias: number;
};

/**
 * Mantém só a ocorrência mais recente de cada `nome_livre`, até
 * `limiteExibicao` itens. Espera `linhas` já ordenada por `impressa_em`
 * decrescente (a query faz isso) — aqui é só deduplicar preservando a
 * primeira (= mais recente) de cada nome.
 */
export function selecionarItensRecentes(
  linhas: HistoricoLivreLinha[],
  limiteExibicao: number = 30
): ItemRecente[] {
  const vistos = new Set<string>();
  const resultado: ItemRecente[] = [];

  for (const linha of linhas) {
    const nome = linha.nome_livre?.trim();
    if (!nome || vistos.has(nome)) continue;
    vistos.add(nome);

    resultado.push({
      nome,
      conservacao: linha.conservacao,
      dias: diasEntre(linha.data_base, linha.data_validade),
    });

    if (resultado.length >= limiteExibicao) break;
  }

  return resultado;
}

function diasEntre(dataBaseISO: string, dataValidadeISO: string): number {
  const ms = parseDataISO(dataValidadeISO).getTime() - parseDataISO(dataBaseISO).getTime();
  return Math.round(ms / 86_400_000);
}
