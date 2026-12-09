import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { selecionarItensRecentes, type ItemRecente } from "@/lib/etiquetas/itens-recentes";

/**
 * "Itens recentes" — histórico de etiquetas impressas fora do catálogo
 * (nome_livre) desta loja, compartilhado entre /imprimir e /lista. RLS já
 * escopa por loja_id, igual aos outros selects deste app, sem filtro manual
 * aqui. Exclui etiquetas canceladas (fila_impressao falhou) — não é um
 * "última vez que imprimi de verdade" confiável pra sugerir de novo.
 */
export async function buscarItensRecentes(
  supabase: SupabaseClient<Database>,
  limiteBruto: number = 500,
  limiteExibicao: number = 30
): Promise<ItemRecente[]> {
  const { data } = await supabase
    .from("etiquetas")
    .select("nome_livre, conservacao, data_base, data_validade, impressa_em")
    .not("nome_livre", "is", null)
    .neq("status", "cancelada")
    .order("impressa_em", { ascending: false })
    .limit(limiteBruto);

  return selecionarItensRecentes(data ?? [], limiteExibicao);
}
