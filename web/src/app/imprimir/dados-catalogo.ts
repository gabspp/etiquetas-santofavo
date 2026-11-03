import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import {
  categoriaEhAlimenticia,
  produtoParaItemCatalogo,
  receitaParaItemCatalogo,
  type ItemCatalogo,
  type Responsavel,
} from "@/types/models";

/**
 * Catálogo + responsáveis + loja do tablet logado — compartilhado entre a
 * tela Imprimir (item a item) e a tela Lista (lote). Extraído daqui em vez
 * de duplicado: as duas telas precisam exatamente do mesmo "quem pode ser
 * impresso" (só itens com prazo configurado) e do mesmo "quem está
 * imprimindo" (loja do tablet via RLS).
 */
export async function buscarDadosCatalogo(supabase: SupabaseClient<Database>): Promise<{
  itens: ItemCatalogo[];
  responsaveis: Responsavel[];
  lojaCodigo: string;
}> {
  // Só itens com pelo menos um modo de conservação configurado entram no
  // fluxo de impressão — é isso que separa o que é etiquetável do resto.
  const comPrazo = "dias_ambiente.not.is.null,dias_refrigerado.not.is.null,dias_congelado.not.is.null";

  const [{ data: products }, { data: recipes }, { data: responsaveis }, { data: minhaLoja }] =
    await Promise.all([
      supabase.from("products").select("*").or(comPrazo).order("name"),
      supabase.from("recipes").select("*").or(comPrazo).order("title"),
      supabase.from("responsaveis").select("*").eq("ativo", true).order("nome"),
      supabase.from("usuarios_loja").select("loja_id, stores(code)").single(),
    ]);

  const itens = [
    ...(products ?? [])
      .filter((p) => categoriaEhAlimenticia(p.category))
      .map(produtoParaItemCatalogo),
    ...(recipes ?? []).map(receitaParaItemCatalogo),
  ];

  const lojaCodigo = (minhaLoja?.stores as { code: string } | null)?.code ?? "?";

  return { itens, responsaveis: responsaveis ?? [], lojaCodigo };
}
