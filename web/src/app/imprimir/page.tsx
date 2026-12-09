import { createClient } from "@/lib/supabase/server";
import { buscarDadosCatalogo } from "./dados-catalogo";
import { buscarItensRecentes } from "./dados-recentes";
import { removerJaCatalogados } from "@/lib/etiquetas/itens-recentes";
import { ImprimirScreen } from "./_components/imprimir-screen";

export default async function ImprimirPage() {
  const supabase = await createClient();
  const [{ itens, responsaveis, lojaCodigo }, itensRecentesBrutos] = await Promise.all([
    buscarDadosCatalogo(supabase),
    buscarItensRecentes(supabase),
  ]);
  const itensRecentes = removerJaCatalogados(itensRecentesBrutos, itens);

  return (
    <ImprimirScreen
      itens={itens}
      responsaveis={responsaveis}
      itensRecentes={itensRecentes}
      lojaCodigo={lojaCodigo}
    />
  );
}
