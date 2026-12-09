import { createClient } from "@/lib/supabase/server";
import { buscarDadosCatalogo } from "../imprimir/dados-catalogo";
import { buscarItensRecentes } from "../imprimir/dados-recentes";
import { removerJaCatalogados } from "@/lib/etiquetas/itens-recentes";
import { ListaScreen } from "./_components/lista-screen";

export default async function ListaPage() {
  const supabase = await createClient();
  const [{ itens, responsaveis, lojaCodigo }, itensRecentesBrutos] = await Promise.all([
    buscarDadosCatalogo(supabase),
    buscarItensRecentes(supabase),
  ]);
  const itensRecentes = removerJaCatalogados(itensRecentesBrutos, itens);

  return (
    <ListaScreen
      itens={itens}
      responsaveis={responsaveis}
      itensRecentes={itensRecentes}
      lojaCodigo={lojaCodigo}
    />
  );
}
