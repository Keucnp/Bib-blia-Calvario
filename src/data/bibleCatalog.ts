export interface BibleBookMeta {
  nr: number;
  name: string;
  abbr: string;
  testament: 'AT' | 'NT';
  chapters: number;
  group: string;
}

export type BibleTranslationId =
  | 'livre'
  | 'almeida'
  | 'livretr'
  | 'TB10'
  | 'A21'
  | 'ARA'
  | 'ARC09'
  | 'ACF11'
  | 'NAA'
  | 'NVT'
  | 'NTLH'
  | 'KJA'
  | 'NBV07'
  | 'CNBB'
  | 'VFL'
  | 'OL'
  | 'BEREIA'
  | 'MENS';

export interface BibleTranslationMeta {
  id: BibleTranslationId;
  shortName: string;
  name: string;
  license: string;
  description: string;
}

export const BIBLE_TRANSLATIONS: BibleTranslationMeta[] = [
  {
    id: 'livre',
    shortName: 'BL',
    name: 'Bíblia Livre',
    license: 'Creative Commons CC BY 3.0 Brasil',
    description: 'Tradução moderna e gratuita em português brasileiro claro, fiel aos manuscritos originais.',
  },
  {
    id: 'almeida',
    shortName: 'AA 1911',
    name: 'Almeida Atualizada (1911)',
    license: 'Domínio Público / GPL',
    description: 'Edição histórica clássica traduzida por João Ferreira de Almeida.',
  },
  {
    id: 'livretr',
    shortName: 'BL-TR',
    name: 'Bíblia Livre (Textus Receptus)',
    license: 'Creative Commons CC BY 3.0 Brasil',
    description: 'Bíblia Livre com base textual no Textus Receptus para o Novo Testamento.',
  },
  {
    id: 'TB10',
    shortName: 'TB',
    name: 'Tradução Brasileira (1917/2010)',
    license: 'Domínio Público',
    description: 'Tradução brasileira clássica com linguagem literária precisa e tradicional.',
  },
  {
    id: 'A21',
    shortName: 'A21',
    name: 'Almeida Século 21',
    license: 'Edições Vida Nova / API Pública',
    description: 'Revisão fiel e contemporânea da tradição Almeida em português brasileiro atual.',
  },
  {
    id: 'ARA',
    shortName: 'ARA',
    name: 'Almeida Revista e Atualizada (1993)',
    license: 'SBB / API Pública',
    description: 'Uma das traduções mais consagradas nas igrejas brasileiras pela clareza e reverência.',
  },
  {
    id: 'ARC09',
    shortName: 'ARC',
    name: 'Almeida Revista e Corrigida (2009)',
    license: 'SBB / API Pública',
    description: 'Texto clássico tradicional de João Ferreira de Almeida em edição revisada.',
  },
  {
    id: 'ACF11',
    shortName: 'ACF',
    name: 'Almeida Corrigida Fiel (2011)',
    license: 'SBTB / API Pública',
    description: 'Tradução baseada no Textus Receptus e Texto Massorético com linguagem clássica.',
  },
  {
    id: 'NAA',
    shortName: 'NAA',
    name: 'Nova Almeida Atualizada (2017)',
    license: 'SBB / API Pública',
    description: 'Revisão aprofundada da ARA com português contemporâneo e fidelidade textual.',
  },
  {
    id: 'NVT',
    shortName: 'NVT',
    name: 'Nova Versão Transformadora (2016)',
    license: 'Mundo Cristão / API Pública',
    description: 'Linguagem fluida, natural e precisa voltada à leitura devocional e compreensão clara.',
  },
  {
    id: 'NTLH',
    shortName: 'NTLH',
    name: 'Nova Tradução na Linguagem de Hoje',
    license: 'SBB / API Pública',
    description: 'Tradução de equivalência dinâmica em português simples e acessível para todos.',
  },
  {
    id: 'KJA',
    shortName: 'KJA',
    name: 'King James Atualizada (2001)',
    license: 'Abba Press / API Pública',
    description: 'Tradução em português da tradição King James com notas e estilo solene.',
  },
  {
    id: 'NBV07',
    shortName: 'NBV',
    name: 'Nova Bíblia Viva (2007)',
    license: 'Biblica / Mundo Cristão · API Pública',
    description: 'Texto dinâmico e claro desenvolvido para leitura cotidiana e evangelização.',
  },
  {
    id: 'CNBB',
    shortName: 'CNBB',
    name: 'Bíblia Sagrada (CNBB, 2002)',
    license: 'Edições CNBB / API Pública',
    description: 'Tradução oficial da Conferência Nacional dos Bispos do Brasil.',
  },
  {
    id: 'VFL',
    shortName: 'VFL',
    name: 'Bíblia Sagrada: Versão Fácil de Ler',
    license: 'WBTC / API Pública',
    description: 'Linguagem direta e acessível pensada para novos leitores e compreensão imediata.',
  },
  {
    id: 'OL',
    shortName: 'OL',
    name: 'O Livro',
    license: 'Biblica / API Pública',
    description: 'Paráfrase contemporânea em português fluente e expressivo.',
  },
  {
    id: 'BEREIA',
    shortName: 'BEREIA',
    name: 'Bíblia Bereia',
    license: 'API Pública',
    description: 'Tradução em português voltada ao estudo criterioso das Escrituras.',
  },
  {
    id: 'MENS',
    shortName: 'MENS',
    name: 'Bíblia A Mensagem',
    license: 'Editora Vida / API Pública',
    description: 'Paráfrase contemporânea de Eugene Peterson em linguagem cotidiana viva.',
  },
];

export const BIBLE_BOOKS: BibleBookMeta[] = [
  // Antigo Testamento (39 livros)
  { nr: 1, name: 'Gênesis', abbr: 'Gn', testament: 'AT', chapters: 50, group: 'Pentateuco' },
  { nr: 2, name: 'Êxodo', abbr: 'Êx', testament: 'AT', chapters: 40, group: 'Pentateuco' },
  { nr: 3, name: 'Levítico', abbr: 'Lv', testament: 'AT', chapters: 27, group: 'Pentateuco' },
  { nr: 4, name: 'Números', abbr: 'Nm', testament: 'AT', chapters: 36, group: 'Pentateuco' },
  { nr: 5, name: 'Deuteronômio', abbr: 'Dt', testament: 'AT', chapters: 34, group: 'Pentateuco' },
  { nr: 6, name: 'Josué', abbr: 'Js', testament: 'AT', chapters: 24, group: 'Históricos' },
  { nr: 7, name: 'Juízes', abbr: 'Jz', testament: 'AT', chapters: 21, group: 'Históricos' },
  { nr: 8, name: 'Rute', abbr: 'Rt', testament: 'AT', chapters: 4, group: 'Históricos' },
  { nr: 9, name: '1 Samuel', abbr: '1Sm', testament: 'AT', chapters: 31, group: 'Históricos' },
  { nr: 10, name: '2 Samuel', abbr: '2Sm', testament: 'AT', chapters: 24, group: 'Históricos' },
  { nr: 11, name: '1 Reis', abbr: '1Rs', testament: 'AT', chapters: 22, group: 'Históricos' },
  { nr: 12, name: '2 Reis', abbr: '2Rs', testament: 'AT', chapters: 25, group: 'Históricos' },
  { nr: 13, name: '1 Crônicas', abbr: '1Cr', testament: 'AT', chapters: 29, group: 'Históricos' },
  { nr: 14, name: '2 Crônicas', abbr: '2Cr', testament: 'AT', chapters: 36, group: 'Históricos' },
  { nr: 15, name: 'Esdras', abbr: 'Ed', testament: 'AT', chapters: 10, group: 'Históricos' },
  { nr: 16, name: 'Neemias', abbr: 'Ne', testament: 'AT', chapters: 13, group: 'Históricos' },
  { nr: 17, name: 'Ester', abbr: 'Et', testament: 'AT', chapters: 10, group: 'Históricos' },
  { nr: 18, name: 'Jó', abbr: 'Jó', testament: 'AT', chapters: 42, group: 'Poéticos' },
  { nr: 19, name: 'Salmos', abbr: 'Sl', testament: 'AT', chapters: 150, group: 'Poéticos' },
  { nr: 20, name: 'Provérbios', abbr: 'Pv', testament: 'AT', chapters: 31, group: 'Poéticos' },
  { nr: 21, name: 'Eclesiastes', abbr: 'Ec', testament: 'AT', chapters: 12, group: 'Poéticos' },
  { nr: 22, name: 'Cânticos', abbr: 'Ct', testament: 'AT', chapters: 8, group: 'Poéticos' },
  { nr: 23, name: 'Isaías', abbr: 'Is', testament: 'AT', chapters: 66, group: 'Profetas Maiores' },
  { nr: 24, name: 'Jeremias', abbr: 'Jr', testament: 'AT', chapters: 52, group: 'Profetas Maiores' },
  { nr: 25, name: 'Lamentações', abbr: 'Lm', testament: 'AT', chapters: 5, group: 'Profetas Maiores' },
  { nr: 26, name: 'Ezequiel', abbr: 'Ez', testament: 'AT', chapters: 48, group: 'Profetas Maiores' },
  { nr: 27, name: 'Daniel', abbr: 'Dn', testament: 'AT', chapters: 12, group: 'Profetas Maiores' },
  { nr: 28, name: 'Oseias', abbr: 'Os', testament: 'AT', chapters: 14, group: 'Profetas Menores' },
  { nr: 29, name: 'Joel', abbr: 'Jl', testament: 'AT', chapters: 3, group: 'Profetas Menores' },
  { nr: 30, name: 'Amós', abbr: 'Am', testament: 'AT', chapters: 9, group: 'Profetas Menores' },
  { nr: 31, name: 'Obadias', abbr: 'Ob', testament: 'AT', chapters: 1, group: 'Profetas Menores' },
  { nr: 32, name: 'Jonas', abbr: 'Jn', testament: 'AT', chapters: 4, group: 'Profetas Menores' },
  { nr: 33, name: 'Miqueias', abbr: 'Mq', testament: 'AT', chapters: 7, group: 'Profetas Menores' },
  { nr: 34, name: 'Naum', abbr: 'Na', testament: 'AT', chapters: 3, group: 'Profetas Menores' },
  { nr: 35, name: 'Habacuque', abbr: 'Hc', testament: 'AT', chapters: 3, group: 'Profetas Menores' },
  { nr: 36, name: 'Sofonias', abbr: 'Sf', testament: 'AT', chapters: 3, group: 'Profetas Menores' },
  { nr: 37, name: 'Ageu', abbr: 'Ag', testament: 'AT', chapters: 2, group: 'Profetas Menores' },
  { nr: 38, name: 'Zacarias', abbr: 'Zc', testament: 'AT', chapters: 14, group: 'Profetas Menores' },
  { nr: 39, name: 'Malaquias', abbr: 'Ml', testament: 'AT', chapters: 4, group: 'Profetas Menores' },

  // Novo Testamento (27 livros)
  { nr: 40, name: 'Mateus', abbr: 'Mt', testament: 'NT', chapters: 28, group: 'Evangelhos' },
  { nr: 41, name: 'Marcos', abbr: 'Mc', testament: 'NT', chapters: 16, group: 'Evangelhos' },
  { nr: 42, name: 'Lucas', abbr: 'Lc', testament: 'NT', chapters: 24, group: 'Evangelhos' },
  { nr: 43, name: 'João', abbr: 'Jo', testament: 'NT', chapters: 21, group: 'Evangelhos' },
  { nr: 44, name: 'Atos', abbr: 'At', testament: 'NT', chapters: 28, group: 'Histórico' },
  { nr: 45, name: 'Romanos', abbr: 'Rm', testament: 'NT', chapters: 16, group: 'Cartas Paulinas' },
  { nr: 46, name: '1 Coríntios', abbr: '1Co', testament: 'NT', chapters: 16, group: 'Cartas Paulinas' },
  { nr: 47, name: '2 Coríntios', abbr: '2Co', testament: 'NT', chapters: 13, group: 'Cartas Paulinas' },
  { nr: 48, name: 'Gálatas', abbr: 'Gl', testament: 'NT', chapters: 6, group: 'Cartas Paulinas' },
  { nr: 49, name: 'Efésios', abbr: 'Ef', testament: 'NT', chapters: 6, group: 'Cartas Paulinas' },
  { nr: 50, name: 'Filipenses', abbr: 'Fp', testament: 'NT', chapters: 4, group: 'Cartas Paulinas' },
  { nr: 51, name: 'Colossenses', abbr: 'Cl', testament: 'NT', chapters: 4, group: 'Cartas Paulinas' },
  { nr: 52, name: '1 Tessalonicenses', abbr: '1Ts', testament: 'NT', chapters: 5, group: 'Cartas Paulinas' },
  { nr: 53, name: '2 Tessalonicenses', abbr: '2Ts', testament: 'NT', chapters: 3, group: 'Cartas Paulinas' },
  { nr: 54, name: '1 Timóteo', abbr: '1Tm', testament: 'NT', chapters: 6, group: 'Cartas Paulinas' },
  { nr: 55, name: '2 Timóteo', abbr: '2Tm', testament: 'NT', chapters: 4, group: 'Cartas Paulinas' },
  { nr: 56, name: 'Tito', abbr: 'Tt', testament: 'NT', chapters: 3, group: 'Cartas Paulinas' },
  { nr: 57, name: 'Filemom', abbr: 'Fm', testament: 'NT', chapters: 1, group: 'Cartas Paulinas' },
  { nr: 58, name: 'Hebreus', abbr: 'Hb', testament: 'NT', chapters: 13, group: 'Cartas Gerais' },
  { nr: 59, name: 'Tiago', abbr: 'Tg', testament: 'NT', chapters: 5, group: 'Cartas Gerais' },
  { nr: 60, name: '1 Pedro', abbr: '1Pe', testament: 'NT', chapters: 5, group: 'Cartas Gerais' },
  { nr: 61, name: '2 Pedro', abbr: '2Pe', testament: 'NT', chapters: 3, group: 'Cartas Gerais' },
  { nr: 62, name: '1 João', abbr: '1Jo', testament: 'NT', chapters: 5, group: 'Cartas Gerais' },
  { nr: 63, name: '2 João', abbr: '2Jo', testament: 'NT', chapters: 1, group: 'Cartas Gerais' },
  { nr: 64, name: '3 João', abbr: '3Jo', testament: 'NT', chapters: 1, group: 'Cartas Gerais' },
  { nr: 65, name: 'Judas', abbr: 'Jd', testament: 'NT', chapters: 1, group: 'Cartas Gerais' },
  { nr: 66, name: 'Apocalipse', abbr: 'Ap', testament: 'NT', chapters: 22, group: 'Profético' },
];

export const THEMATIC_SEARCH_TOPICS: Record<string, string[]> = {
  'fé': ['fé', 'crer', 'confiança', 'fidelidade', 'certeza'],
  'amor': ['amor', 'amar', 'caridade', 'misericórdia', 'compaixão'],
  'perdão': ['perdoar', 'perdão', 'perdoai', 'reconciliação', 'remissão'],
  'salvação': ['salvação', 'salvar', 'salvo', 'graça', 'redenção', 'eterna'],
  'família': ['família', 'pai', 'mãe', 'filhos', 'casa', 'lar'],
  'casamento': ['casamento', 'marido', 'mulher', 'esposa', 'matrimônio', 'uma só carne'],
  'oração': ['oração', 'orar', 'orai', 'súplica', 'clamor', 'rogar'],
  'jesus': ['Jesus', 'Cristo', 'Senhor', 'Salvador', 'Messias'],
  'espírito santo': ['Espírito Santo', 'Consolador', 'Espírito de Deus'],
  'esperança': ['esperança', 'esperar', 'promessa', 'ânimo', 'consolo'],
};

export interface DailyVerseRef {
  bookNr: number;
  chapter: number;
  verse: number;
  theme: string;
}

export const DAILY_VERSE_ROTATION: DailyVerseRef[] = [
  { bookNr: 19, chapter: 23, verse: 1, theme: 'Cuidado e Provisão' },
  { bookNr: 43, chapter: 3, verse: 16, theme: 'Amor de Deus' },
  { bookNr: 50, chapter: 4, verse: 13, theme: 'Força e Confiança' },
  { bookNr: 23, chapter: 41, verse: 10, theme: 'Coragem e Paz' },
  { bookNr: 20, chapter: 3, verse: 5, theme: 'Sabedoria e Direção' },
  { bookNr: 45, chapter: 8, verse: 28, theme: 'Propósito e Esperança' },
  { bookNr: 19, chapter: 46, verse: 1, theme: 'Refúgio Seguro' },
  { bookNr: 6, chapter: 1, verse: 9, theme: 'Coragem na Jornada' },
  { bookNr: 40, chapter: 11, verse: 28, theme: 'Descanso em Cristo' },
  { bookNr: 19, chapter: 119, verse: 105, theme: 'Luz da Palavra' },
  { bookNr: 58, chapter: 11, verse: 1, theme: 'Fé Viva' },
  { bookNr: 46, chapter: 13, verse: 4, theme: 'Amor Verdadeiro' },
  { bookNr: 24, chapter: 29, verse: 11, theme: 'Planos de Esperança' },
  { bookNr: 19, chapter: 121, verse: 1, theme: 'Socorro Divino' },
  { bookNr: 48, chapter: 5, verse: 22, theme: 'Fruto do Espírito' },
  { bookNr: 45, chapter: 12, verse: 2, theme: 'Renovação da Mente' },
  { bookNr: 19, chapter: 91, verse: 1, theme: 'Proteção Altíssima' },
  { bookNr: 43, chapter: 14, verse: 27, theme: 'Paz Verdadeira' },
  { bookNr: 50, chapter: 4, verse: 6, theme: 'Oração e Gratidão' },
  { bookNr: 20, chapter: 4, verse: 23, theme: 'Guarda do Coração' },
  { bookNr: 19, chapter: 37, verse: 5, theme: 'Entrega e Confiança' },
  { bookNr: 43, chapter: 8, verse: 32, theme: 'Verdade Libertadora' },
  { bookNr: 55, chapter: 1, verse: 7, theme: 'Espírito de Poder' },
  { bookNr: 62, chapter: 4, verse: 18, theme: 'Amor sem Temor' },
  { bookNr: 19, chapter: 27, verse: 1, theme: 'Luz e Salvação' },
  { bookNr: 40, chapter: 6, verse: 33, theme: 'Reino em Primeiro Lugar' },
  { bookNr: 49, chapter: 2, verse: 8, theme: 'Graça Salvadora' },
  { bookNr: 19, chapter: 139, verse: 14, theme: 'Obra Maravilhosa' },
  { bookNr: 45, chapter: 15, verse: 13, theme: 'Plena Esperança' },
  { bookNr: 23, chapter: 40, verse: 31, theme: 'Renovação das Forças' },
];

export function getBookByNr(nr: number): BibleBookMeta {
  return BIBLE_BOOKS.find((b) => b.nr === nr) ?? BIBLE_BOOKS[0];
}
