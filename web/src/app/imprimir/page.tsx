import { createClient } from "@/lib/supabase/server";
import { buscarDadosCatalogo } from "./dados-catalogo";
import { ImprimirScreen } from "./_components/imprimir-screen";

export default async function ImprimirPage() {
  const supabase = await createClient();
  const { itens, responsaveis, lojaCodigo } = await buscarDadosCatalogo(supabase);

  return (
    <ImprimirScreen itens={itens} responsaveis={responsaveis} lojaCodigo={lojaCodigo} />
  );
}
