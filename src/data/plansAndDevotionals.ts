import { DevotionalItem, ReadingPlanCatalogItem } from '../types/app';

export const APP_IMAGES = {
  heroMorning: './src/assets/images/hero_verse_morning_1796312096458.jpg',
  devotionalPeace: './src/assets/images/devotional_peace_1796312096659.jpg',
  planWisdom: './src/assets/images/plan_wisdom_scroll_1796312097135.jpg',
  prayerSanctuary: './src/assets/images/prayer_sanctuary_1796312097453.jpg',
  verseSky: './src/assets/images/verse_art_sky_1796312097034.jpg',
  verseForest: './src/assets/images/verse_art_forest_1796312098551.jpg',
};

export const PLAN_CATEGORIES = [
  'Bíblia em 365 dias',
  'Novo Testamento em 90 dias',
  'Salmos e Provérbios',
  'Conhecendo Jesus',
  'Fortalecendo a fé',
  'Vida de oração',
  'Família e casamento',
  'Crescimento espiritual',
  'Fé para momentos difíceis',
  'Mulheres da Bíblia',
  'Homens da Bíblia',
  'Jovens e adolescentes',
  'Estudos para novos convertidos',
];

function buildSequentialReadings(
  startBook: number,
  startChapter: number,
  days: number,
  labelFn: (day: number, bookNr: number, chapter: number) => string
) {
  const list: Array<{ day: number; label: string; bookNr: number; chapter: number }> = [];
  for (let i = 0; i < days; i++) {
    const ch = startChapter + i;
    list.push({
      day: i + 1,
      label: labelFn(i + 1, startBook, ch),
      bookNr: startBook,
      chapter: ch,
    });
  }
  return list;
}

export const BUILTIN_READING_PLANS: ReadingPlanCatalogItem[] = [
  {
    id: 'plan_biblia_365',
    title: 'Bíblia Completa em 365 Dias',
    description: 'Jornada anual por toda a Escritura Sagrada, de Gênesis a Apocalipse, com ritmo diário equilibrado.',
    category: 'Bíblia em 365 dias',
    durationDays: 365,
    image: APP_IMAGES.planWisdom,
    devotionalTheme: 'Panorama da Redenção nas Escrituras',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Gênesis 1', bookNr: 1, chapter: 1 },
      { day: 2, label: 'Gênesis 2', bookNr: 1, chapter: 2 },
      { day: 3, label: 'Gênesis 3', bookNr: 1, chapter: 3 },
      { day: 4, label: 'Gênesis 12', bookNr: 1, chapter: 12 },
      { day: 5, label: 'Êxodo 3', bookNr: 2, chapter: 3 },
      { day: 6, label: 'Êxodo 20', bookNr: 2, chapter: 20 },
      { day: 7, label: 'Salmos 1', bookNr: 19, chapter: 1 },
      { day: 8, label: 'Salmos 23', bookNr: 19, chapter: 23 },
      { day: 9, label: 'Isaías 53', bookNr: 23, chapter: 53 },
      { day: 10, label: 'João 1', bookNr: 43, chapter: 1 },
      ...buildSequentialReadings(1, 4, 355, (_d, _b, c) => `Leitura do Dia · Gênesis ${((c - 1) % 50) + 1}`),
    ].map((item, idx) => ({ ...item, day: idx + 1, chapter: Math.min(item.chapter, 50) })),
  },
  {
    id: 'plan_nt_90',
    title: 'Novo Testamento em 90 Dias',
    description: 'Leia os Evangelhos, Atos, as Epístolas e o Apocalipse em três meses com foco na vida de Cristo e da Igreja.',
    category: 'Novo Testamento em 90 dias',
    durationDays: 90,
    image: APP_IMAGES.heroMorning,
    devotionalTheme: 'A Mensagem da Graça e do Reino',
    isActive: true,
    dailyReadings: buildSequentialReadings(40, 1, 90, (d, _b, c) => {
      if (d <= 28) return `Mateus ${c}`;
      if (d <= 44) return `Marcos ${d - 28}`;
      if (d <= 68) return `Lucas ${d - 44}`;
      return `João ${d - 68}`;
    }).map((r, i) => {
      const d = i + 1;
      if (d <= 28) return { day: d, label: `Mateus ${d}`, bookNr: 40, chapter: d };
      if (d <= 44) return { day: d, label: `Marcos ${d - 28}`, bookNr: 41, chapter: d - 28 };
      if (d <= 68) return { day: d, label: `Lucas ${d - 44}`, bookNr: 42, chapter: d - 44 };
      if (d <= 89) return { day: d, label: `João ${d - 68}`, bookNr: 43, chapter: d - 68 };
      return { day: d, label: 'Atos 1', bookNr: 44, chapter: 1 };
    }),
  },
  {
    id: 'plan_salmos_proverbios',
    title: 'Sabedoria em Salmos e Provérbios',
    description: '31 dias alternando louvores de confiança nos Salmos com conselhos práticos de Provérbios.',
    category: 'Salmos e Provérbios',
    durationDays: 31,
    image: APP_IMAGES.devotionalPeace,
    devotionalTheme: 'Adoração e Sabedoria Cotidiana',
    isActive: true,
    dailyReadings: Array.from({ length: 31 }, (_, i) => ({
      day: i + 1,
      label: `Provérbios ${i + 1} e Salmos ${i + 1}`,
      bookNr: 20,
      chapter: i + 1,
    })),
  },
  {
    id: 'plan_conhecendo_jesus',
    title: 'Conhecendo Jesus no Evangelho de João',
    description: '21 dias caminhando pelos sinais, diálogos e ensinamentos profundos do Evangelho segundo João.',
    category: 'Conhecendo Jesus',
    durationDays: 21,
    image: APP_IMAGES.heroMorning,
    devotionalTheme: 'Quem é Jesus Cristo',
    isActive: true,
    dailyReadings: Array.from({ length: 21 }, (_, i) => ({
      day: i + 1,
      label: `João ${i + 1}`,
      bookNr: 43,
      chapter: i + 1,
    })),
  },
  {
    id: 'plan_fortalecendo_fe',
    title: 'Fortalecendo a Fé em Hebreus',
    description: '13 dias de estudo profundo sobre a perseverança, a fé viva e as promessas em Cristo.',
    category: 'Fortalecendo a fé',
    durationDays: 13,
    image: APP_IMAGES.planWisdom,
    devotionalTheme: 'Fé Inabalável',
    isActive: true,
    dailyReadings: Array.from({ length: 13 }, (_, i) => ({
      day: i + 1,
      label: `Hebreus ${i + 1}`,
      bookNr: 58,
      chapter: i + 1,
    })),
  },
  {
    id: 'plan_vida_oracao',
    title: 'Vida de Oração: Aprendendo com os Salmos',
    description: '14 dias mergulhando nas orações de entrega, gratidão e clamor do Saltério.',
    category: 'Vida de oração',
    durationDays: 14,
    image: APP_IMAGES.prayerSanctuary,
    devotionalTheme: 'Intimidade com Deus',
    isActive: true,
    dailyReadings: [1, 4, 5, 16, 19, 23, 25, 27, 34, 42, 51, 63, 91, 139].map((ch, idx) => ({
      day: idx + 1,
      label: `Salmos ${ch}`,
      bookNr: 19,
      chapter: ch,
    })),
  },
  {
    id: 'plan_familia_casamento',
    title: 'Família e Casamento Segundo as Escrituras',
    description: '7 dias de reflexão bíblica sobre amor mútuo, perdão, respeito e edificação do lar.',
    category: 'Família e casamento',
    durationDays: 7,
    image: APP_IMAGES.devotionalPeace,
    devotionalTheme: 'Fundamentos do Lar Cristão',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Gênesis 2', bookNr: 1, chapter: 2 },
      { day: 2, label: 'Salmos 127', bookNr: 19, chapter: 127 },
      { day: 3, label: 'Salmos 128', bookNr: 19, chapter: 128 },
      { day: 4, label: '1 Coríntios 13', bookNr: 46, chapter: 13 },
      { day: 5, label: 'Efésios 5', bookNr: 49, chapter: 5 },
      { day: 6, label: 'Efésios 6', bookNr: 49, chapter: 6 },
      { day: 7, label: 'Colossenses 3', bookNr: 51, chapter: 3 },
    ],
  },
  {
    id: 'plan_crescimento_espiritual',
    title: 'Crescimento Espiritual em Efésios e Filipenses',
    description: '10 dias para amadurecer na identidade em Cristo, alegria e unidade cristã.',
    category: 'Crescimento espiritual',
    durationDays: 10,
    image: APP_IMAGES.planWisdom,
    devotionalTheme: 'Maturidade em Cristo',
    isActive: true,
    dailyReadings: [
      ...Array.from({ length: 6 }, (_, i) => ({ day: i + 1, label: `Efésios ${i + 1}`, bookNr: 49, chapter: i + 1 })),
      ...Array.from({ length: 4 }, (_, i) => ({ day: i + 7, label: `Filipenses ${i + 1}`, bookNr: 50, chapter: i + 1 })),
    ],
  },
  {
    id: 'plan_momentos_dificeis',
    title: 'Fé para Momentos Difíceis',
    description: '7 leituras de consolo, esperança e coragem quando a caminhada parece desafiadora.',
    category: 'Fé para momentos difíceis',
    durationDays: 7,
    image: APP_IMAGES.prayerSanctuary,
    devotionalTheme: 'Consolo na Tempestade',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Salmos 46', bookNr: 19, chapter: 46 },
      { day: 2, label: 'Isaías 41', bookNr: 23, chapter: 41 },
      { day: 3, label: 'Romanos 8', bookNr: 45, chapter: 8 },
      { day: 4, label: '2 Coríntios 4', bookNr: 47, chapter: 4 },
      { day: 5, label: 'Salmos 121', bookNr: 19, chapter: 121 },
      { day: 6, label: 'Mateus 11', bookNr: 40, chapter: 11 },
      { day: 7, label: 'Apocalipse 21', bookNr: 66, chapter: 21 },
    ],
  },
  {
    id: 'plan_mulheres_biblia',
    title: 'Mulheres da Bíblia: Coragem e Fidelidade',
    description: '8 dias contemplando histórias marcantes de Rute, Ana, Ester, Maria e Priscila.',
    category: 'Mulheres da Bíblia',
    durationDays: 8,
    image: APP_IMAGES.devotionalPeace,
    devotionalTheme: 'Fé e Coragem Feminina nas Escrituras',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Rute 1', bookNr: 8, chapter: 1 },
      { day: 2, label: 'Rute 2', bookNr: 8, chapter: 2 },
      { day: 3, label: '1 Samuel 1', bookNr: 9, chapter: 1 },
      { day: 4, label: '1 Samuel 2', bookNr: 9, chapter: 2 },
      { day: 5, label: 'Ester 4', bookNr: 17, chapter: 4 },
      { day: 6, label: 'Provérbios 31', bookNr: 20, chapter: 31 },
      { day: 7, label: 'Lucas 1', bookNr: 42, chapter: 1 },
      { day: 8, label: 'Atos 18', bookNr: 44, chapter: 18 },
    ],
  },
  {
    id: 'plan_homens_biblia',
    title: 'Homens da Bíblia: Liderança e Caráter',
    description: '8 dias examinando a jornada de Josué, Davi, Daniel, Pedro e Paulo.',
    category: 'Homens da Bíblia',
    durationDays: 8,
    image: APP_IMAGES.planWisdom,
    devotionalTheme: 'Integridade e Chamado',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Josué 1', bookNr: 6, chapter: 1 },
      { day: 2, label: '1 Samuel 17', bookNr: 9, chapter: 17 },
      { day: 3, label: 'Salmos 51', bookNr: 19, chapter: 51 },
      { day: 4, label: 'Daniel 1', bookNr: 27, chapter: 1 },
      { day: 5, label: 'Daniel 6', bookNr: 27, chapter: 6 },
      { day: 6, label: 'João 21', bookNr: 43, chapter: 21 },
      { day: 7, label: 'Atos 9', bookNr: 44, chapter: 9 },
      { day: 8, label: '2 Timóteo 4', bookNr: 55, chapter: 4 },
    ],
  },
  {
    id: 'plan_jovens',
    title: 'Jovens e Adolescentes: Propósito Vivo',
    description: '7 dias sobre identidade, escolhas sábias, amizade e exemplo cristão na juventude.',
    category: 'Jovens e adolescentes',
    durationDays: 7,
    image: APP_IMAGES.heroMorning,
    devotionalTheme: 'Propósito na Juventude',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'Salmos 119', bookNr: 19, chapter: 119 },
      { day: 2, label: 'Eclesiastes 12', bookNr: 21, chapter: 12 },
      { day: 3, label: 'Daniel 1', bookNr: 27, chapter: 1 },
      { day: 4, label: 'Mateus 5', bookNr: 40, chapter: 5 },
      { day: 5, label: '1 Timóteo 4', bookNr: 54, chapter: 4 },
      { day: 6, label: 'Tiago 1', bookNr: 59, chapter: 1 },
      { day: 7, label: '1 João 2', bookNr: 62, chapter: 2 },
    ],
  },
  {
    id: 'plan_novos_convertidos',
    title: 'Primeiros Passos na Fé Cristã',
    description: '10 dias essenciais para novos convertidos sobre salvação, graça, oração e vida na igreja.',
    category: 'Estudos para novos convertidos',
    durationDays: 10,
    image: APP_IMAGES.devotionalPeace,
    devotionalTheme: 'Fundamentos da Fé',
    isActive: true,
    dailyReadings: [
      { day: 1, label: 'João 3', bookNr: 43, chapter: 3 },
      { day: 2, label: 'Romanos 5', bookNr: 45, chapter: 5 },
      { day: 3, label: 'Efésios 2', bookNr: 49, chapter: 2 },
      { day: 4, label: 'Mateus 6', bookNr: 40, chapter: 6 },
      { day: 5, label: 'Salmos 1', bookNr: 19, chapter: 1 },
      { day: 6, label: 'Atos 2', bookNr: 44, chapter: 2 },
      { day: 7, label: 'Romanos 12', bookNr: 45, chapter: 12 },
      { day: 8, label: 'Gálatas 5', bookNr: 48, chapter: 5 },
      { day: 9, label: '1 João 1', bookNr: 62, chapter: 1 },
      { day: 10, label: 'Filipenses 4', bookNr: 50, chapter: 4 },
    ],
  },
];

export const BUILTIN_DEVOTIONALS: DevotionalItem[] = [
  {
    id: 'dev_luz_palavra',
    title: 'A Palavra como Lâmpada no Caminho',
    category: 'Sabedoria',
    verseRef: 'Salmos 119:105',
    verseText: 'Lâmpada para os meus pés é a tua palavra, e luz para o meu caminho.',
    reflection:
      'Na antiguidade, caminhar à noite exigia uma pequena lamparina que iluminava apenas os próximos passos — não toda a estrada de uma vez. Da mesma forma, as Escrituras nos oferecem clareza suficiente para dar o próximo passo com obediência e serenidade, mesmo quando o futuro distante ainda não está totalmente visível.',
    application:
      'Antes de tomar uma decisão importante hoje, separe cinco minutos em silêncio para ler um capítulo das Escrituras e alinhar suas escolhas aos princípios do Evangelho.',
    question: 'Em qual área da sua rotina você precisa confiar mais na direção de Deus passo a passo?',
    prayer:
      'Senhor, ilumina meus passos com a Tua Palavra. Dá-me discernimento para escolher o que é justo, paciente e verdadeiro neste dia. Amém.',
    publishDate: '2026-12-03',
    image: APP_IMAGES.devotionalPeace,
  },
  {
    id: 'dev_paz_cristo',
    title: 'A Paz que Excede Todo Entendimento',
    category: 'Paz e Descanso',
    verseRef: 'Filipenses 4:6-7',
    verseText:
      'Não andeis ansiosos por coisa alguma; antes em tudo sejam os vossos pedidos conhecidos diante de Deus pela oração e súplica com ações de graças.',
    reflection:
      'Paulo escreve aos filipenses enquanto estava preso, lembrando que a paz cristã não depende da ausência de problemas, mas da presença constante de Deus. Ao transformar preocupação em oração agradecida, entregamos o controle daquilo que não podemos resolver sozinhos.',
    application:
      'Anote hoje uma preocupação específica na sua Área de Oração e agradeça a Deus por Sua fidelidade passada antes mesmo de ver a resposta.',
    question: 'Qual inquietação você pode transformar em oração e gratidão ainda hoje?',
    prayer:
      'Pai bondoso, entrego minhas ansiedades em Tuas mãos. Guarda o meu coração e a minha mente na paz de Cristo Jesus. Amém.',
    publishDate: '2026-12-02',
    image: APP_IMAGES.prayerSanctuary,
  },
  {
    id: 'dev_esperanca_renovada',
    title: 'Forças Renovadas na Espera',
    category: 'Esperança',
    verseRef: 'Isaías 40:31',
    verseText:
      'Mas os que esperam no Senhor renovarão as suas forças; subirão com asas como águias; correrão, e não se cansarão; caminharão, e não se fatigarão.',
    reflection:
      'Esperar na perspectiva bíblica não significa passividade, mas esperança ativa e confiante no caráter de Deus. O texto de Isaías reconhece que até os jovens se cansam, mas aponta para uma fonte de renovo espiritual que sustenta a jornada diária.',
    application:
      'Reserve um momento de pausa no meio da tarde para ler Isaías 40 e descansar sua mente na fidelidade de Deus.',
    question: 'Como você pode cultivar uma espera confiante em meio às responsabilidades desta semana?',
    prayer:
      'Senhor Deus, renova minhas forças quando o cansaço bater. Ensina-me a descansar no Teu cuidado constante. Amém.',
    publishDate: '2026-12-01',
    image: APP_IMAGES.heroMorning,
  },
  {
    id: 'dev_amor_servico',
    title: 'O Amor que se Traduz em Serviço',
    category: 'Comunhão',
    verseRef: 'Gálatas 5:13',
    verseText:
      'Porque vós, irmãos, fostes chamados à liberdade. Porém não useis da liberdade para dar ocasião à carne, mas servi-vos uns aos outros pelo amor.',
    reflection:
      'A verdadeira liberdade cristã não é egocêntrica, mas orientada ao próximo. Quando servimos alguém com gentileza, escuta atenta e generosidade, tornamos visível o amor de Cristo no cotidiano.',
    application:
      'Procure hoje uma forma concreta de encorajar um amigo, familiar ou irmão na comunidade com uma palavra ou gesto de apoio.',
    question: 'Quem ao seu redor precisa de um gesto sincero de cuidado e encorajamento hoje?',
    prayer:
      'Senhor Jesus, ensina-me a amar e servir com humildade, refletindo a Tua graça em cada encontro. Amém.',
    publishDate: '2026-11-30',
    image: APP_IMAGES.planWisdom,
  },
];
