import { describe, expect, it } from "vitest";
import type { ItemCatalogo } from "@/types/models";
import {
  modoDoTextoConservacao,
  removerJaCatalogados,
  selecionarItensRecentes,
  type HistoricoLivreLinha,
  type ItemRecente,
} from "./itens-recentes";

function itemCatalogo(nome: string): ItemCatalogo {
  return {
    origem: "product",
    id: nome,
    nome,
    grupo: null,
    dias_ambiente: 30,
    dias_refrigerado: null,
    dias_congelado: null,
    dias_apos_abertura: null,
  };
}

function itemRecente(parcial: Partial<ItemRecente>): ItemRecente {
  return { nome: "Brigadeiro Gourmet", conservacao: "Congelado -18 °C", dias: 30, ...parcial };
}

function linha(parcial: Partial<HistoricoLivreLinha>): HistoricoLivreLinha {
  return {
    nome_livre: "Brigadeiro Gourmet",
    conservacao: "Congelado -18 °C",
    data_base: "2026-01-01",
    data_validade: "2026-01-31",
    impressa_em: "2026-01-01T12:00:00Z",
    ...parcial,
  };
}

describe("selecionarItensRecentes", () => {
  it("mantém só a ocorrência mais recente de cada nome_livre", () => {
    const linhas = [
      linha({ nome_livre: "Brigadeiro", conservacao: "Congelado", impressa_em: "2026-02-01T00:00:00Z" }),
      linha({ nome_livre: "Brigadeiro", conservacao: "Ambiente", impressa_em: "2026-01-01T00:00:00Z" }),
    ];
    const resultado = selecionarItensRecentes(linhas);
    expect(resultado).toHaveLength(1);
    expect(resultado[0].conservacao).toBe("Congelado"); // a mais recente, não a mais antiga
  });

  it("ignora linhas com nome_livre vazio ou nulo", () => {
    const linhas = [
      linha({ nome_livre: null }),
      linha({ nome_livre: "  " }),
      linha({ nome_livre: "Beijinho" }),
    ];
    expect(selecionarItensRecentes(linhas).map((i) => i.nome)).toEqual(["Beijinho"]);
  });

  it("calcula dias como data_validade - data_base", () => {
    const linhas = [linha({ data_base: "2026-01-01", data_validade: "2026-01-08" })];
    expect(selecionarItensRecentes(linhas)[0].dias).toBe(7);
  });

  it("respeita limiteExibicao mesmo com histórico maior", () => {
    const linhas = Array.from({ length: 10 }, (_, i) => linha({ nome_livre: `Item ${i}` }));
    expect(selecionarItensRecentes(linhas, 3)).toHaveLength(3);
  });

  it("retorna vazio quando não há histórico", () => {
    expect(selecionarItensRecentes([])).toEqual([]);
  });

  it("preserva a ordem de mais recente primeiro entre nomes distintos", () => {
    const linhas = [
      linha({ nome_livre: "Beijinho", impressa_em: "2026-02-01T00:00:00Z" }),
      linha({ nome_livre: "Brigadeiro", impressa_em: "2026-01-15T00:00:00Z" }),
    ];
    expect(selecionarItensRecentes(linhas).map((i) => i.nome)).toEqual(["Beijinho", "Brigadeiro"]);
  });
});

describe("modoDoTextoConservacao", () => {
  it("casa um texto que bate exatamente com um MODO_LABEL", () => {
    expect(modoDoTextoConservacao("Congelado -18 °C")).toBe("congelado");
    expect(modoDoTextoConservacao("Refrigerado 0–4 °C")).toBe("refrigerado");
    expect(modoDoTextoConservacao("Temperatura ambiente")).toBe("ambiente");
  });

  it("retorna null para texto histórico livre sem correspondência exata", () => {
    expect(modoDoTextoConservacao("congelada")).toBeNull();
    expect(modoDoTextoConservacao("-18 freezer")).toBeNull();
  });
});

describe("removerJaCatalogados", () => {
  it("remove um item recente cujo nome já existe no catálogo (case-insensitive)", () => {
    const recentes = [itemRecente({ nome: "Brigadeiro Gourmet" })];
    const catalogo = [itemCatalogo("brigadeiro gourmet")];
    expect(removerJaCatalogados(recentes, catalogo)).toEqual([]);
  });

  it("mantém itens recentes sem correspondência no catálogo", () => {
    const recentes = [itemRecente({ nome: "Beijinho" })];
    const catalogo = [itemCatalogo("Brigadeiro Gourmet")];
    expect(removerJaCatalogados(recentes, catalogo)).toEqual(recentes);
  });

  it("não quebra com listas vazias de um lado ou do outro", () => {
    expect(removerJaCatalogados([], [itemCatalogo("Brigadeiro")])).toEqual([]);
    const recentes = [itemRecente({ nome: "Beijinho" })];
    expect(removerJaCatalogados(recentes, [])).toEqual(recentes);
  });
});
