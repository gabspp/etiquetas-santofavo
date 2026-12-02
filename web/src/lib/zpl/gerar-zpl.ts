/**
 * Formato congelado no momento da impressão — é o único tipo que a função
 * de geração aceita. Não existe forma de passar uma linha viva de
 * products/recipes aqui: isso impede estruturalmente renderizar uma
 * etiqueta a partir do cadastro atual em vez do snapshot gravado.
 */
export type EtiquetaSnapshot = {
  produtoNome: string;
  /** Texto do modo de conservação como sai impresso (MODO_LABEL). */
  conservacao: string;
  /** Rótulo do evento que a data abaixo representa — "Manipulação" ou
   * "Abertura" (TIPO_EVENTO_LABEL). */
  tipoEvento: string;
  /** ISO 'YYYY-MM-DD' — data do evento (manipulação ou abertura). */
  dataEvento: string;
  /** ISO 'YYYY-MM-DD' */
  dataValidade: string;
  responsavelNome: string;
};

// 203 dpi (8 dots/mm) — resolução comum tanto na Zebra ZD220 quanto na
// Elgin L42 Pro. Todas as medidas dos perfis abaixo estão em dots.
const DOTS_POR_MM = 8;

/**
 * Geometria completa de um tamanho de etiqueta. Existe como perfil (e não
 * como constantes soltas) porque o consumível troca: cada rolo tem seu
 * próprio conjunto de posições já ajustado, e mudar de formato é trocar
 * qual perfil o `FORMATO` aponta — sem recalcular coordenada nenhuma.
 */
export type FormatoEtiqueta = {
  /** Só para diagnóstico/legenda — não entra no ZPL. */
  nome: string;
  larguraMm: number;
  alturaMm: number;
  /** ^PW — largura útil em dots. */
  pw: number;
  /** ^LL — comprimento da etiqueta em dots. */
  ll: number;
  margem: number;
  /** Largura do bloco invertido da validade, encostado na direita. */
  boxLargura: number;
  header: { y: number; fonte: number };
  /** `fonte` é o corpo preferido; `fonteMin` é o menor que o nome pode
   * chegar pra caber inteiro antes de ser cortado com reticências. */
  produto: { y: number; fonte: number; fonteMin: number; maxLinhas: number; espacoLinhas: number };
  divisor: { y: number };
  /** Os três pares rótulo/valor: conservação, evento (manipulação ou
   * abertura) e responsável. */
  linhas: {
    ys: readonly [number, number, number];
    rotuloFonte: number;
    valorFonte: number;
    /** Distância do rótulo até o valor logo abaixo dele. */
    valorOffset: number;
  };
  validade: {
    rotuloY: number;
    rotuloFonte: number;
    diaMesY: number;
    diaMesAltura: number;
    diaMesLargura: number;
    anoY: number;
    anoAltura: number;
    anoLargura: number;
  };
};

/** Rolo de 60 × 40 mm — geometria original, validada em snapshot. */
export const FORMATO_60x40: FormatoEtiqueta = {
  nome: "60x40",
  larguraMm: 60,
  alturaMm: 40,
  pw: 60 * DOTS_POR_MM, // 480
  ll: 40 * DOTS_POR_MM, // 320
  margem: 14,
  boxLargura: 156,
  header: { y: 10, fonte: 18 },
  produto: { y: 34, fonte: 38, fonteMin: 22, maxLinhas: 2, espacoLinhas: 2 },
  divisor: { y: 124 },
  linhas: { ys: [138, 198, 258], rotuloFonte: 16, valorFonte: 28, valorOffset: 19 },
  validade: {
    rotuloY: 34,
    rotuloFonte: 22,
    diaMesY: 120,
    diaMesAltura: 70,
    diaMesLargura: 58,
    anoY: 200,
    anoAltura: 56,
    anoLargura: 48,
  },
};

/**
 * Rolo de 50 × 30 mm (gap de 2 mm) — o consumível em uso hoje. Não é o
 * 60 × 40 reescalado: em 30 mm de altura o conteúdo não cabe por regra de
 * três (os 305 dots de conteúdo do original teriam que virar 240), então
 * corpos de fonte e respiros foram reapertados um a um. O nome do produto
 * continua com até 2 linhas, mas cabe menos texto antes de truncar.
 */
export const FORMATO_50x30: FormatoEtiqueta = {
  nome: "50x30",
  larguraMm: 50,
  alturaMm: 30,
  pw: 50 * DOTS_POR_MM, // 400
  ll: 30 * DOTS_POR_MM, // 240
  margem: 12,
  boxLargura: 130,
  header: { y: 8, fonte: 14 },
  produto: { y: 24, fonte: 26, fonteMin: 20, maxLinhas: 2, espacoLinhas: 2 },
  divisor: { y: 86 },
  linhas: { ys: [94, 142, 190], rotuloFonte: 13, valorFonte: 20, valorOffset: 16 },
  validade: {
    rotuloY: 25,
    rotuloFonte: 16,
    diaMesY: 88,
    diaMesAltura: 48,
    diaMesLargura: 38,
    anoY: 150,
    anoAltura: 38,
    anoLargura: 32,
  },
};

/**
 * Rolo de 50 × 40 mm — largura igual ao 50×30, altura igual ao 60×40.
 * Em vez de tunar do zero, aproveita o que já foi validado em impressão real
 * nos outros dois: posições verticais (y, divisor, linhas, validade) vêm do
 * 60×40 (mesma altura, 320 dots — não precisam recalcular), e tamanhos de
 * fonte/largura (margem, boxLargura, corpos) vêm do 50×30 (mesma largura,
 * 400 dots — já provado que cabem nos 246 dots de conteúdo). O resultado é
 * seguro por construção (nenhum dos dois eixos passa de onde já foi
 * testado), mas fica com mais respiro vertical que o ideal — ajustar depois
 * de ver a impressão real caso valha apertar.
 */
export const FORMATO_50x40: FormatoEtiqueta = {
  nome: "50x40",
  larguraMm: 50,
  alturaMm: 40,
  pw: 50 * DOTS_POR_MM, // 400
  ll: 40 * DOTS_POR_MM, // 320
  margem: 12, // 50x30
  boxLargura: 130, // 50x30
  header: { y: 10, fonte: 14 }, // y: 60x40 · fonte: 50x30
  produto: { y: 34, fonte: 26, fonteMin: 20, maxLinhas: 2, espacoLinhas: 2 }, // y: 60x40 · resto: 50x30
  divisor: { y: 124 }, // 60x40
  linhas: { ys: [138, 198, 258], rotuloFonte: 13, valorFonte: 20, valorOffset: 16 }, // ys: 60x40 · fontes/offset: 50x30
  validade: {
    rotuloY: 34, // 60x40
    rotuloFonte: 16, // 50x30
    diaMesY: 120, // 60x40
    diaMesAltura: 48, // 50x30
    diaMesLargura: 38, // 50x30
    anoY: 200, // 60x40
    anoAltura: 38, // 50x30
    anoLargura: 32, // 50x30
  },
};

/**
 * Formato em uso. ⬅ Trocar esta linha (e só ela) ao mudar de rolo:
 * `FORMATO_60x40` quando o consumível de 60 × 40 mm voltar,
 * `FORMATO_50x30` ou `FORMATO_50x40` conforme o rolo de 50mm de largura.
 * O preview na tela lê o mesmo perfil, então acompanha sozinho.
 */
export const FORMATO: FormatoEtiqueta = FORMATO_50x40;

/** Faixa livre à esquerda do bloco de validade, descontadas as margens. */
export function conteudoLargura(formato: FormatoEtiqueta): number {
  return formato.pw - formato.boxLargura - formato.margem * 2;
}

/**
 * Largura média de caractere como fração do parâmetro de largura do ^A0
 * (fonte 0 é proporcional, então não há valor exato). Calibrado contra
 * impressão real no rolo de 50 × 30: "BOLO DE CHOCOLATE" (17 caracteres)
 * cabe nos 246 dots a corpo 26 e "GANACHE DE CHOCOLATE" (20) não cabe, o
 * que põe a razão entre 0,47 e 0,56.
 */
const LARGURA_CARACTERE = 0.55;

/** Reticências em três pontos: a fonte da impressora não tem o glifo "…". */
const RETICENCIAS = "...";

/** Caracteres que cabem numa linha de nome com esse corpo de fonte. */
function maxCharsPara(formato: FormatoEtiqueta, fonte: number): number {
  return Math.max(1, Math.floor(conteudoLargura(formato) / (fonte * LARGURA_CARACTERE)));
}

/**
 * Quantas linhas de nome cabem na faixa vertical do produto (entre o topo do
 * nome e o divisor) com esse corpo de fonte. Com o corpo preferido do 60 × 40
 * isso dá 2, igual ao `maxLinhas` do perfil; com corpos menores cabem mais.
 */
export function linhasQueCabem(formato: FormatoEtiqueta, fonte: number): number {
  const { y, espacoLinhas } = formato.produto;
  const faixa = formato.divisor.y - y;
  return Math.max(1, Math.floor((faixa - fonte) / (fonte + espacoLinhas)) + 1);
}

/** Quebra palavra a palavra, sem limite de linhas. Palavra maior que a linha é partida. */
function quebrarSemTruncar(nome: string, maxChars: number): string[] {
  const linhas: string[] = [];
  let atual = "";

  const fechar = () => {
    if (atual) linhas.push(atual);
    atual = "";
  };

  for (const palavra of nome.split(/\s+/).filter(Boolean)) {
    // Palavra que não cabe nem sozinha na linha: parte em pedaços duros.
    if (palavra.length > maxChars) {
      fechar();
      for (let i = 0; i < palavra.length; i += maxChars) {
        linhas.push(palavra.slice(i, i + maxChars));
      }
      continue;
    }
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (tentativa.length <= maxChars) atual = tentativa;
    else {
      fechar();
      atual = palavra;
    }
  }
  fechar();
  return linhas;
}

/** Corta nas `maxLinhas` disponíveis e marca com reticências, cabendo na última linha. */
function truncar(linhas: string[], maxLinhas: number, maxChars: number): string[] {
  if (linhas.length <= maxLinhas) return linhas;

  const mantidas = linhas.slice(0, maxLinhas);
  const ultima = mantidas[maxLinhas - 1];
  mantidas[maxLinhas - 1] =
    ultima.length + RETICENCIAS.length <= maxChars
      ? ultima + RETICENCIAS
      : ultima.slice(0, Math.max(0, maxChars - RETICENCIAS.length)).trimEnd() + RETICENCIAS;
  return mantidas;
}

/**
 * Quebra o nome do produto no corpo preferido do formato, truncando com
 * reticências no que passar de `maxLinhas`. Para o caso de nome grande, use
 * `layoutNome`, que reduz o corpo antes de cortar.
 *
 * A quebra é feita aqui, e não pelo ^FB do ZPL, porque o ^FB não trunca de
 * forma confiável: numa ZD220 o texto que excede o número de linhas sai
 * *sobreposto* na última linha em vez de ser descartado, virando um borrão
 * preto ilegível. Impressão real confirmou o comportamento.
 */
export function quebrarNome(nome: string, formato: FormatoEtiqueta = FORMATO): string[] {
  const { fonte, maxLinhas } = formato.produto;
  const maxChars = maxCharsPara(formato, fonte);
  return truncar(quebrarSemTruncar(nome, maxChars), maxLinhas, maxChars);
}

/**
 * Escolhe o maior corpo de fonte em que o nome inteiro cabe na faixa do
 * produto, em passos de 2 dots, do corpo preferido até `fonteMin`. Só se nem
 * no mínimo couber é que o nome é cortado com reticências.
 *
 * Exportada para o preview usar a mesma escolha — corpo e quebra iguais na
 * tela e no papel.
 */
export function layoutNome(
  nome: string,
  formato: FormatoEtiqueta = FORMATO
): { fonte: number; linhas: string[] } {
  const { fonte: fontePreferida, fonteMin } = formato.produto;

  const candidatos: number[] = [];
  for (let f = fontePreferida; f > fonteMin; f -= 2) candidatos.push(f);
  candidatos.push(fonteMin);

  for (const fonte of candidatos) {
    const linhas = quebrarSemTruncar(nome, maxCharsPara(formato, fonte));
    if (linhas.length <= linhasQueCabem(formato, fonte)) return { fonte, linhas };
  }

  // Nem no corpo mínimo cabe inteiro: corta no mínimo.
  const maxChars = maxCharsPara(formato, fonteMin);
  return {
    fonte: fonteMin,
    linhas: truncar(
      quebrarSemTruncar(nome, maxChars),
      linhasQueCabem(formato, fonteMin),
      maxChars
    ),
  };
}

/** ^ e ~ são caracteres de controle ZPL — nunca deixar dado dinâmico quebrar o formato. */
function zplEscape(texto: string): string {
  return texto.replace(/[\^~]/g, " ").replace(/[\r\n]/g, " ").trim();
}

export type UnidadeQuantidade = "un" | "g" | "kg";

export type QuantidadeValores = {
  /** Texto cru do campo — validado só na hora de imprimir (vazio = sem quantidade). */
  valor: string;
  unidade: UnidadeQuantidade;
};

/**
 * Junta a quantidade ao nome do produto — "AMENDOIM (1KG)" — em vez de uma
 * linha própria: a etiqueta de 50×30 já não tem espaço vertical sobrando
 * (ver FORMATO_50x30), então a quantidade viaja dentro do texto do nome e
 * passa pela mesma quebra/truncamento de quebrarNome sem precisar de
 * nenhuma posição nova no layout.
 */
export function comQuantidade(nome: string, quantidade: QuantidadeValores | null): string {
  const valor = quantidade?.valor.trim();
  if (!valor) return nome;
  return `${nome} (${valor}${quantidade!.unidade})`;
}

/** Exportado para o label-preview usar exatamente a mesma formatação do ZPL impresso. */
export function formatarDataBR(isoDate: string): string {
  const [ano, mes, dia] = isoDate.split("-");
  return `${dia}/${mes}/${ano}`;
}

export function splitDataValidade(isoDate: string): { diaMes: string; ano: string } {
  const [ano, mes, dia] = isoDate.split("-");
  return { diaMes: `${dia}/${mes}`, ano };
}

/**
 * Gera o ZPL de uma etiqueta a partir do snapshot congelado. Função pura,
 * sem I/O — só string. Sem QR code, sem lote, sem código de barras.
 *
 * O layout distribui o conteúdo pela altura inteira da etiqueta: cabeçalho
 * + nome no terço superior, três linhas rótulo/valor preenchendo o resto,
 * e o bloco de validade (moldura fina, texto preto) tomando a lateral
 * direita completa.
 * Abre com ^XA^SZ2 (mode-lock em ZPL II, em vez de confiar na
 * autodetecção de linguagem da impressora) e fecha com um único ^XZ.
 *
 * A geometria vem do perfil `FORMATO` — ver FORMATO_50x30 / FORMATO_60x40.
 */
export function gerarZPL(
  snapshot: EtiquetaSnapshot,
  copias: number = 1,
  formato: FormatoEtiqueta = FORMATO
): string {
  const nCopias = Math.max(1, Math.floor(copias) || 1);
  const { margem, boxLargura, header, produto, divisor, linhas, validade } = formato;
  const boxX = formato.pw - boxLargura;
  const largura = conteudoLargura(formato);

  const nome = zplEscape(snapshot.produtoNome.toUpperCase());
  const { fonte: fonteNome, linhas: linhasNome } = layoutNome(nome, formato);
  const conservacao = zplEscape(snapshot.conservacao);
  const responsavel = zplEscape(snapshot.responsavelNome);
  const lojaHeader = "SANTO FAVO";
  const rotuloEvento = zplEscape(snapshot.tipoEvento.toUpperCase());
  const dataEventoFmt = formatarDataBR(snapshot.dataEvento);
  const { diaMes, ano } = splitDataValidade(snapshot.dataValidade);

  /** Linha "rótulo pequeno em cima, valor forte embaixo" — o mesmo ritmo se
   * repete para conservação, manipulação e responsável, aqui e no preview. */
  const linhaRotuloValor = (y: number, rotulo: string, valor: string): string[] => [
    `^FO${margem},${y}^A0N,${linhas.rotuloFonte},${linhas.rotuloFonte}^FD${rotulo}^FS`,
    `^FO${margem},${y + linhas.valorOffset}^A0N,${linhas.valorFonte},${linhas.valorFonte}^FB${largura},1,0,L,0^FD${valor}^FS`,
  ];

  const saida = [
    "^XA",
    "^SZ2",
    `^PW${formato.pw}`,
    `^LL${formato.ll}`,
    "^CI28", // UTF-8, necessário para acentuação em português

    // Cabeçalho pequeno + nome do produto (caixa alta, quebrado em código —
    // ver quebrarNome: uma linha ^FO por linha de texto, nunca um ^FB
    // multilinha, para o excedente não sair sobreposto)
    `^FO${margem},${header.y}^A0N,${header.fonte},${header.fonte}^FD${lojaHeader}^FS`,
    ...linhasNome.map(
      (linha, i) =>
        `^FO${margem},${produto.y + i * (fonteNome + produto.espacoLinhas)}^A0N,${fonteNome},${fonteNome}^FB${largura},1,0,L,0^FD${linha}^FS`
    ),

    // Linha divisória fina separando o nome dos dados
    `^FO${margem},${divisor.y}^GB${largura},2,2,B,0^FS`,

    // Três linhas rótulo/valor distribuídas até a base da etiqueta
    ...linhaRotuloValor(linhas.ys[0], "CONSERVAÇÃO", conservacao),
    ...linhaRotuloValor(linhas.ys[1], rotuloEvento, dataEventoFmt),
    ...linhaRotuloValor(linhas.ys[2], "RESPONSÁVEL", responsavel),

    // Bloco da validade — lateral direita inteira, moldura fina (não mais
    // fundo preto sólido: numa etiqueta de 60×40 com fita/ribbon, a área
    // sólida grande rasgava a fita bem nessa faixa — ver histórico desta
    // mudança). Texto preto grande no lugar de branco invertido, pra manter
    // a leitura a três metros sem estressar a impressora.
    `^FO${boxX},0^GB${boxLargura},${formato.ll},2,B,0^FS`,
    `^FO${boxX},${validade.rotuloY}^A0N,${validade.rotuloFonte},${validade.rotuloFonte}^FB${boxLargura},1,0,C,0^FDVALIDADE^FS`,
    `^FO${boxX},${validade.diaMesY}^A0N,${validade.diaMesAltura},${validade.diaMesLargura}^FB${boxLargura},1,0,C,0^FD${diaMes}^FS`,
    `^FO${boxX},${validade.anoY}^A0N,${validade.anoAltura},${validade.anoLargura}^FB${boxLargura},1,0,C,0^FD${ano}^FS`,

    `^PQ${nCopias}`,
    "^XZ",
  ];

  return saida.join("\n");
}
