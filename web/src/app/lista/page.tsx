import { createClient } from "@/lib/supabase/server";
import { buscarDadosCatalogo } from "../imprimir/dados-catalogo";
import { buscarItensRecentes } from "./dados-recentes";
import { ListaScreen } from "./_components/lista-screen";

export default async function ListaPage() {
  const supabase = await createClient();
  const [{ itens, responsaveis, lojaCodigo }, itensRecentes] = await Promise.all([
    buscarDadosCatalogo(supabase),
    buscarItensRecentes(supabase),
  ]);

  return (
    <ListaScreen
      itens={itens}
      responsaveis={responsaveis}
      itensRecentes={itensRecentes}
      lojaCodigo={lojaCodigo}
    />
  );
}
