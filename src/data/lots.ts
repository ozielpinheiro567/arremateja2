import lotAntiqueVaseImg from '../assets/images/lot_antique_vase_1798738564196.jpg';
import lotApartmentImg from '../assets/images/lot_apartment_1798738197366.jpg';
import lotBuildingsImg from '../assets/images/lot_buildings_1798738195638.jpg';
import lotBusTravelImg from '../assets/images/lot_bus_travel_1798739393365.jpg';
import lotExcavatorImg from '../assets/images/lot_excavator_1798738198182.jpg';
import lotFlightTicketImg from '../assets/images/lot_flight_ticket_1798739394611.jpg';
import lotNewSmartphoneImg from '../assets/images/lot_new_smartphone_1798738563482.jpg';
import lotSuvImg from '../assets/images/lot_suv_1798738196674.jpg';
import lotUsedCameraImg from '../assets/images/lot_used_camera_1798738563423.jpg';
import lotWatchImg from '../assets/images/lot_watch_1798738196209.jpg';

export type LotCondition = 'novo' | 'usado' | 'antiguidade';
export type LotStatus = 'ativo' | 'breve' | 'encerrado';
export type CycleDay = 15 | 30;
export type PaymentStatus = 'pendente' | 'pago' | 'expirado';

export const PAYMENT_DEADLINE_HOURS = 5;

export interface LotSpec {
  label: string;
  value: string;
}

export interface LotGalleryItem {
  src: string;
  alt: string;
}

export interface LotVideoItem {
  id: string;
  src: string;
  title: string;
  poster?: string;
}

export interface LotBidEntry {
  id: string;
  bidder: string;
  amount: number;
  timeLabel: string;
  leading: boolean;
}

export interface LotTravelInfo {
  origin: string;
  destination: string;
  travelDates: string;
  rescheduleRule: string;
}

export interface StaffPermissions {
  canCreateEditLots: boolean;
  canScheduleCycles: boolean;
  canConfirmPayments: boolean;
  canManageCategories: boolean;
  canManageSettings: boolean;
  canCloseLots: boolean;
  canManageTeam: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  username: string;
  email: string;
  roleLabel: string;
  passwordHash: string;
  isTotalAdmin?: boolean;
  active: boolean;
  createdAt?: string;
  permissions: StaffPermissions;
}

export const ADMIN_TOTAL_PERMISSIONS: StaffPermissions = {
  canCreateEditLots: true,
  canScheduleCycles: true,
  canConfirmPayments: true,
  canManageCategories: true,
  canManageSettings: true,
  canCloseLots: true,
  canManageTeam: true,
};

export interface SellRequest {
  id: string;
  userName: string;
  userEmail: string;
  phone: string;
  state: string;
  categoryLabel: string;
  description: string;
  status: 'pendente' | 'contatado' | 'aprovado';
  createdAt: string;
}

export interface AuctionLot {
  id: string;
  code: string;
  title: string;
  category: string;
  condition: LotCondition;
  modality: string;
  city: string;
  state: string;
  address: string;
  currentPrice: number;
  initialPrice: number;
  evaluationPrice: number;
  minIncrement: number;
  depositAmount: number;
  estimatedFee: number;
  shippingNote?: string;
  marketDiscount?: string;
  releaseWindow?: '15 dias' | '30 dias';
  releaseDay?: CycleDay;
  scheduledDate?: string; // YYYY-MM-DD (dia 15 ou 30)
  opensAt?: string; // ISO YYYY-MM-DDT00:01:00
  closesAt?: string; // ISO YYYY-MM-DDT23:59:59
  publishMode?: 'agendado' | 'agora';
  featured?: boolean;
  bids: number;
  registeredCount: number;
  viewsCount: number;
  status: LotStatus;
  endsInSeconds: number;
  winnerName?: string;
  winnerEmail?: string;
  closedAtLabel?: string;
  closedAt?: string;
  paymentStatus?: PaymentStatus;
  paymentDeadlineAt?: string;
  needsRepublish?: boolean;
  isRelance?: boolean;
  previousInitialPrice?: number;
  unpaidBidAmount?: number;
  relanceCount?: number;
  ownerId?: string;
  ownerName?: string;
  image: string;
  imageAlt: string;
  gallery: LotGalleryItem[];
  videos?: LotVideoItem[];
  description: string;
  specs: LotSpec[];
  bidHistory: LotBidEntry[];
  travelInfo?: LotTravelInfo;
}

function clampDayForMonth(year: number, monthIndex: number, day: CycleDay): number {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  return Math.min(day, lastDay);
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

/**
 * If a date falls on Saturday (6) or Sunday (0), rolls forward to Monday (next business day).
 */
export function adjustToBusinessDay(date: Date): {date: Date; rolledFromWeekend: boolean; weekdayName: string} {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dow = copy.getDay();
  let rolledFromWeekend = false;
  if (dow === 6) {
    copy.setDate(copy.getDate() + 2);
    rolledFromWeekend = true;
  } else if (dow === 0) {
    copy.setDate(copy.getDate() + 1);
    rolledFromWeekend = true;
  }
  const names = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  return {
    date: copy,
    rolledFromWeekend,
    weekdayName: names[copy.getDay()],
  };
}

/**
 * Returns the next upcoming business-day YYYY-MM-DD for cycle day 15 or 30.
 * Weekends automatically roll to Monday so auctions never open before or on non-business days.
 */
export function getCycleDateInfo(
  day: CycleDay,
  afterDate: Date = new Date(),
): {isoDate: string; rolledFromWeekend: boolean; weekdayName: string} {
  let y = afterDate.getFullYear();
  let m = afterDate.getMonth();
  let raw = new Date(y, m, clampDayForMonth(y, m, day));
  let adjusted = adjustToBusinessDay(raw);
  let candidateEnd = new Date(
    adjusted.date.getFullYear(),
    adjusted.date.getMonth(),
    adjusted.date.getDate(),
    23,
    59,
    59,
    999,
  );
  // Strictly future or currently active business day: if today is already past 23:59, or to avoid immediate same-day sneak-ins if desired we keep same-day until 23:59 only if it already started; for new scheduling use next strictly future cycle if today >= cycle day.
  if (candidateEnd.getTime() <= afterDate.getTime()) {
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    raw = new Date(y, m, clampDayForMonth(y, m, day));
    adjusted = adjustToBusinessDay(raw);
  }
  return {
    isoDate: toIsoDate(adjusted.date.getFullYear(), adjusted.date.getMonth(), adjusted.date.getDate()),
    rolledFromWeekend: adjusted.rolledFromWeekend,
    weekdayName: adjusted.weekdayName,
  };
}

/**
 * Returns the next upcoming business-day YYYY-MM-DD for cycle day 15 or 30.
 */
export function getNextCycleDate(day: CycleDay, afterDate: Date = new Date()): string {
  return getCycleDateInfo(day, afterDate).isoDate;
}

/**
 * Returns the very next future business cycle date choosing the closest between 15 and 30.
 */
export function getNextUpcomingCycleDate(afterDate: Date = new Date()): {
  day: CycleDay;
  date: string;
} {
  const d15 = getNextCycleDate(15, afterDate);
  const d30 = getNextCycleDate(30, afterDate);
  if (d15 <= d30) {
    return {day: 15, date: d15};
  }
  return {day: 30, date: d30};
}

/**
 * Builds the exact opening (00:01) and strict closing (23:59) window for a cycle date YYYY-MM-DD.
 */
export function buildCycleWindow(isoDate: string): {opensAt: string; closesAt: string} {
  const [y, m, d] = isoDate.split('-').map(Number);
  const opens = new Date(y, (m || 1) - 1, d || 1, 0, 1, 0, 0);
  const closes = new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);
  return {
    opensAt: opens.toISOString(),
    closesAt: closes.toISOString(),
  };
}

export function formatShortBrDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function calculateRelanceStart(
  previousInitialPrice: number,
  unpaidBidAmount: number,
): {diff: number; halfDiff: number; relanceStart: number} {
  const base = Math.max(1, Number(previousInitialPrice) || 1);
  const unpaid = Math.max(base, Number(unpaidBidAmount) || base);
  const diff = Math.max(0, unpaid - base);
  const halfDiff = Math.round(diff * 0.5 * 100) / 100;
  const relanceStart = Math.max(base + 1, Math.round((base + halfDiff) * 100) / 100);
  return {diff, halfDiff, relanceStart};
}

export function getCycleDayLabel(day?: CycleDay, scheduledDate?: string): string {
  if (scheduledDate) return `Dia ${day ?? scheduledDate.slice(8)} (${formatShortBrDate(scheduledDate)})`;
  if (day) return `Dia ${day}`;
  return 'Ciclo 15/30';
}

export function getLotSecondsRemaining(
  lot: AuctionLot,
  nowMs: number = Date.now(),
  fallbackElapsed: number = 0,
): number {
  if (lot.status === 'encerrado') return 0;
  if (lot.status === 'breve' && lot.opensAt) {
    return Math.max(0, Math.floor((new Date(lot.opensAt).getTime() - nowMs) / 1000));
  }
  if (lot.status === 'ativo' && lot.closesAt) {
    return Math.max(0, Math.floor((new Date(lot.closesAt).getTime() - nowMs) / 1000));
  }
  return Math.max(0, lot.endsInSeconds - fallbackElapsed);
}

export function formatDeadlineCountdown(deadlineIso?: string, nowMs: number = Date.now()): string {
  if (!deadlineIso) return '—';
  const diffSec = Math.floor((new Date(deadlineIso).getTime() - nowMs) / 1000);
  if (diffSec <= 0) return 'Prazo expirado';
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
}

export const TELEGRAM_CHANNEL_URL = '';

export const CONDITION_LABELS: Record<LotCondition, string> = {
  novo: 'Novo',
  usado: 'Usado',
  antiguidade: 'Antiguidade',
};

export const BRAZIL_STATES: {uf: string; name: string}[] = [
  {uf: 'AC', name: 'Acre'},
  {uf: 'AL', name: 'Alagoas'},
  {uf: 'AP', name: 'Amapá'},
  {uf: 'AM', name: 'Amazonas'},
  {uf: 'BA', name: 'Bahia'},
  {uf: 'CE', name: 'Ceará'},
  {uf: 'DF', name: 'Distrito Federal'},
  {uf: 'ES', name: 'Espírito Santo'},
  {uf: 'GO', name: 'Goiás'},
  {uf: 'MA', name: 'Maranhão'},
  {uf: 'MT', name: 'Mato Grosso'},
  {uf: 'MS', name: 'Mato Grosso do Sul'},
  {uf: 'MG', name: 'Minas Gerais'},
  {uf: 'PA', name: 'Pará'},
  {uf: 'PB', name: 'Paraíba'},
  {uf: 'PR', name: 'Paraná'},
  {uf: 'PE', name: 'Pernambuco'},
  {uf: 'PI', name: 'Piauí'},
  {uf: 'RJ', name: 'Rio de Janeiro'},
  {uf: 'RN', name: 'Rio Grande do Norte'},
  {uf: 'RS', name: 'Rio Grande do Sul'},
  {uf: 'RO', name: 'Rondônia'},
  {uf: 'RR', name: 'Roraima'},
  {uf: 'SC', name: 'Santa Catarina'},
  {uf: 'SP', name: 'São Paulo'},
  {uf: 'SE', name: 'Sergipe'},
  {uf: 'TO', name: 'Tocantins'},
];

export const DEFAULT_CATEGORY_AVAILABILITY: {
  id: string;
  label: string;
  enabled: boolean;
}[] = [
  {id: 'imoveis', label: 'Imóveis', enabled: true},
  {id: 'veiculos', label: 'Veículos', enabled: true},
  {id: 'maquinas', label: 'Máquinas', enabled: true},
  {id: 'luxo', label: 'Luxo', enabled: true},
  {id: 'terrenos', label: 'Terrenos', enabled: true},
  {id: 'novos', label: 'Novos', enabled: true},
  {id: 'usados', label: 'Usados', enabled: true},
  {id: 'antiguidades', label: 'Antiguidades', enabled: true},
  {id: 'pedras', label: 'Pedras preciosas & brutas', enabled: true},
  {id: 'artesanato', label: 'Produtos artesanais', enabled: true},
  {id: 'moedas', label: 'Moedas de colecionador', enabled: true},
  {id: 'viagens_aviao', label: 'Viagens de Avião', enabled: true},
  {id: 'viagens_onibus', label: 'Viagens de Ônibus', enabled: true},
  {id: 'outros', label: 'Outros', enabled: true},
];

export const INITIAL_LOTS: AuctionLot[] = [
  {
    id: 'aj-001',
    code: 'AJ-001',
    title: 'Apartamento 142 m² com 2 vagas no Jardins',
    category: 'imoveis',
    condition: 'usado',
    modality: 'Judicial',
    city: 'São Paulo',
    state: 'SP',
    address: 'Jardins · São Paulo, SP',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 1105000,
    minIncrement: 500,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Consulte edital para transferência',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    featured: true,
    bids: 0,
    registeredCount: 48,
    viewsCount: 1840,
    status: 'ativo',
    endsInSeconds: 6 * 86400,
    image: lotApartmentImg,
    imageAlt: 'Apartamento amplo de 142 m² com varanda no Jardins',
    gallery: [{src: lotApartmentImg, alt: 'Apartamento 142 m² com 2 vagas no Jardins'}],
    description:
      '3 suítes, varanda ampla e 2 vagas demarcadas. Lance inicial simbólico de R$ 1,00.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Judicial'},
      {label: 'Área privativa', value: '142 m²'},
      {label: 'Vagas', value: '2 demarcadas'},
      {label: 'Divulgação', value: 'Telegram · 15 dias'},
      {label: 'Estado', value: 'SP'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-002',
    code: 'AJ-002',
    title: 'SUV Prata Automático 2023 · Revisado',
    category: 'veiculos',
    condition: 'usado',
    modality: 'Bancos',
    city: 'Belo Horizonte',
    state: 'MG',
    address: 'Belo Horizonte · MG',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 156500,
    minIncrement: 200,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Retirada no pátio em BH',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    featured: true,
    bids: 0,
    registeredCount: 72,
    viewsCount: 3420,
    status: 'ativo',
    endsInSeconds: 4 * 86400,
    image: lotSuvImg,
    imageAlt: 'SUV prata automático 2023 revisado',
    gallery: [{src: lotSuvImg, alt: 'SUV Prata Automático 2023 · Revisado'}],
    description: 'Revisões em dia, documentação pronta para transferência.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Bancos'},
      {label: 'Ano/Modelo', value: '2023'},
      {label: 'Câmbio', value: 'Automático'},
      {label: 'Divulgação', value: 'Telegram · 15 dias'},
      {label: 'Estado', value: 'MG'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-003',
    code: 'AJ-003',
    title: 'Smartphone Titânio 256 GB · Lacrado',
    category: 'novos',
    condition: 'novo',
    modality: 'Empresas',
    city: 'São Paulo',
    state: 'SP',
    address: 'São Paulo · SP',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 6899,
    minIncrement: 5,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Envio para todo o Brasil',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    featured: true,
    bids: 0,
    registeredCount: 34,
    viewsCount: 780,
    status: 'ativo',
    endsInSeconds: 2 * 86400,
    image: lotNewSmartphoneImg,
    imageAlt: 'Smartphone titânio 256 GB novo e lacrado na caixa',
    gallery: [{src: lotNewSmartphoneImg, alt: 'Smartphone Titânio 256 GB · Lacrado'}],
    description: 'Aparelho novo na caixa original lacrada com garantia.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Condição', value: 'Novo (lacrado)'},
      {label: 'Armazenamento', value: '256 GB'},
      {label: 'Entrega', value: 'Envio para todo o Brasil'},
      {label: 'Estado', value: 'SP'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-004',
    code: 'AJ-004',
    title: 'Escavadeira Hidráulica de Esteiras 2021',
    category: 'maquinas',
    condition: 'usado',
    modality: 'Falências',
    city: 'Campinas',
    state: 'SP',
    address: 'Campinas · SP',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 445000,
    minIncrement: 1000,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Retirada com prancha no local',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    bids: 0,
    registeredCount: 19,
    viewsCount: 910,
    status: 'ativo',
    endsInSeconds: 10 * 86400,
    image: lotExcavatorImg,
    imageAlt: 'Escavadeira hidráulica de esteiras 2021 revisada',
    gallery: [{src: lotExcavatorImg, alt: 'Escavadeira Hidráulica de Esteiras 2021'}],
    description: 'Equipamento revisado, pronto para obra pesada.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Falências'},
      {label: 'Ano', value: '2021'},
      {label: 'Retirada', value: 'Com prancha no local'},
      {label: 'Estado', value: 'SP'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-005',
    code: 'AJ-005',
    title: 'Relógio Automático Aço e Ouro 18k',
    category: 'luxo',
    condition: 'antiguidade',
    modality: 'Públicos',
    city: 'Rio de Janeiro',
    state: 'RJ',
    address: 'Rio de Janeiro · RJ',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 18900,
    minIncrement: 100,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Envio com seguro incluso',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    bids: 0,
    registeredCount: 25,
    viewsCount: 620,
    status: 'breve',
    endsInSeconds: 15 * 86400,
    image: lotWatchImg,
    imageAlt: 'Relógio automático em aço e ouro 18k com certificado',
    gallery: [{src: lotWatchImg, alt: 'Relógio Automático Aço e Ouro 18k'}],
    description: 'Peça de colecionador com certificado e estojo.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Públicos'},
      {label: 'Material', value: 'Aço e ouro 18k'},
      {label: 'Divulgação', value: 'Telegram · 15 dias'},
      {label: 'Estado', value: 'RJ'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-006',
    code: 'AJ-006',
    title: 'Vaso Antigo de Porcelana Pintado à Mão',
    category: 'antiguidades',
    condition: 'antiguidade',
    modality: 'Judicial',
    city: 'Porto Alegre',
    state: 'RS',
    address: 'Porto Alegre · RS',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 12500,
    minIncrement: 50,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Embalagem reforçada para envio',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '30 dias',
    bids: 0,
    registeredCount: 14,
    viewsCount: 410,
    status: 'breve',
    endsInSeconds: 25 * 86400,
    image: lotAntiqueVaseImg,
    imageAlt: 'Vaso antigo de porcelana pintado à mão',
    gallery: [{src: lotAntiqueVaseImg, alt: 'Vaso Antigo de Porcelana Pintado à Mão'}],
    description: 'Peça clássica preservada para coleção.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Judicial'},
      {label: 'Condição', value: 'Antiguidade'},
      {label: 'Divulgação', value: 'Telegram · 30 dias'},
      {label: 'Estado', value: 'RS'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-007',
    code: 'AJ-007',
    title: 'Voucher Viagem de Avião Ida e Volta Nacional',
    category: 'viagens_aviao',
    condition: 'novo',
    modality: 'Empresas',
    city: 'Salvador',
    state: 'BA',
    address: 'Salvador · BA',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 1950,
    minIncrement: 10,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Voucher enviado por e-mail',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    featured: true,
    bids: 0,
    registeredCount: 61,
    viewsCount: 1520,
    status: 'ativo',
    endsInSeconds: 5 * 86400,
    image: lotFlightTicketImg,
    imageAlt: 'Passagem aérea nacional ida e volta com bagagem de mão',
    gallery: [{src: lotFlightTicketImg, alt: 'Voucher Viagem de Avião Ida e Volta Nacional'}],
    description: 'Passagem nacional ida e volta com 1 bagagem de mão.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Origem', value: 'São Paulo (GRU)'},
      {label: 'Destino', value: 'Salvador (SSA)'},
      {label: 'Entrega', value: 'Voucher por e-mail'},
      {label: 'Estado', value: 'BA'},
    ],
    bidHistory: [],
    travelInfo: {
      origin: 'São Paulo (GRU)',
      destination: 'Salvador (SSA)',
      travelDates: 'Datas flexíveis em até 90 dias',
      rescheduleRule: '1 remarcação grátis com 15d de aviso',
    },
  },
  {
    id: 'aj-008',
    code: 'AJ-008',
    title: 'Passagem Viagem de Ônibus Leito Executivo',
    category: 'viagens_onibus',
    condition: 'novo',
    modality: 'Empresas',
    city: 'Fortaleza',
    state: 'CE',
    address: 'Fortaleza · CE',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 540,
    minIncrement: 5,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Voucher digital emitido após pagamento',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '15 dias',
    bids: 0,
    registeredCount: 28,
    viewsCount: 690,
    status: 'breve',
    endsInSeconds: 15 * 86400,
    image: lotBusTravelImg,
    imageAlt: 'Ônibus leito executivo com ar-condicionado e Wi-Fi',
    gallery: [{src: lotBusTravelImg, alt: 'Passagem Viagem de Ônibus Leito Executivo'}],
    description: 'Assento leito executivo com ar-condicionado e Wi-Fi.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Origem', value: 'Recife (PE)'},
      {label: 'Destino', value: 'Fortaleza (CE)'},
      {label: 'Entrega', value: 'Voucher digital'},
      {label: 'Estado', value: 'CE'},
    ],
    bidHistory: [],
    travelInfo: {
      origin: 'Recife (PE)',
      destination: 'Fortaleza (CE)',
      travelDates: 'Datas flexíveis em até 60 dias',
      rescheduleRule: 'Remarcação com até 48h de antecedência',
    },
  },
  {
    id: 'aj-009',
    code: 'AJ-009',
    title: 'Terreno Plano 450 m² em Condomínio',
    category: 'terrenos',
    condition: 'novo',
    modality: 'Bancos',
    city: 'Goiânia',
    state: 'GO',
    address: 'Goiânia · GO',
    currentPrice: 1,
    initialPrice: 1,
    evaluationPrice: 185000,
    minIncrement: 500,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Escritura e registro em cartório',
    marketDiscount: 'Começa em R$ 1,00',
    releaseWindow: '30 dias',
    bids: 0,
    registeredCount: 17,
    viewsCount: 530,
    status: 'breve',
    endsInSeconds: 28 * 86400,
    image: lotBuildingsImg,
    imageAlt: 'Terreno plano de 450 m² em condomínio fechado',
    gallery: [{src: lotBuildingsImg, alt: 'Terreno Plano 450 m² em Condomínio'}],
    description: 'Lote plano com infraestrutura completa e portaria 24h.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Modalidade', value: 'Bancos'},
      {label: 'Área total', value: '450 m²'},
      {label: 'Divulgação', value: 'Telegram · 30 dias'},
      {label: 'Estado', value: 'GO'},
    ],
    bidHistory: [],
  },
  {
    id: 'aj-010',
    code: 'AJ-010',
    title: 'Câmera Digital Compacta Retrô',
    category: 'usados',
    condition: 'usado',
    modality: 'Empresas',
    city: 'Recife',
    state: 'PE',
    address: 'Recife · PE',
    currentPrice: 1480,
    initialPrice: 1,
    evaluationPrice: 2100,
    minIncrement: 20,
    depositAmount: 0,
    estimatedFee: 0,
    shippingNote: 'Enviada ao arrematante',
    marketDiscount: 'Encerrado 30% abaixo da avaliação',
    releaseWindow: '15 dias',
    bids: 18,
    registeredCount: 39,
    viewsCount: 940,
    status: 'encerrado',
    endsInSeconds: 0,
    winnerName: 'Participante verificado (PE)',
    closedAtLabel: 'Arrematado · há 2 dias',
    image: lotUsedCameraImg,
    imageAlt: 'Câmera digital compacta retrô já arrematada',
    gallery: [{src: lotUsedCameraImg, alt: 'Câmera Digital Compacta Retrô'}],
    description: 'Lote modelo já encerrado para referência de arremate.',
    specs: [
      {label: 'Lance inicial', value: 'R$ 1,00'},
      {label: 'Valor final', value: 'R$ 1.480,00'},
      {label: 'Condição', value: 'Usado'},
      {label: 'Status', value: 'Arrematado'},
      {label: 'Estado', value: 'PE'},
    ],
    bidHistory: [
      {id: 'b-010-3', bidder: 'Participante verificado (PE)', amount: 1480, timeLabel: 'Há 2 dias', leading: true},
      {id: 'b-010-2', bidder: 'Licitante #402 (SP)', amount: 1460, timeLabel: 'Há 2 dias', leading: false},
      {id: 'b-010-1', bidder: 'Licitante #118 (BA)', amount: 1400, timeLabel: 'Há 2 dias', leading: false},
    ],
  },
];

export const AUCTION_RULES: {title: string; text: string}[] = [
  {
    title: 'Ciclo oficial: próximo dia útil 15 ou 30 do mês',
    text: 'Não existe publicação imediata antes da data. Todo lote cadastrado é agendado para o próximo dia útil 15 ou 30 (se cair no fim de semana, passa automaticamente para segunda-feira), abrindo às 00:01 e encerrando às 23:59.',
  },
  {
    title: 'Encerramento exato às 23:59 (sem prorrogação)',
    text: 'Às 23:59 o leilão encerra automaticamente mesmo que exista disputa ativa. O último lance válido registrado até 23:59 vence.',
  },
  {
    title: 'Sem lances → aviso de republicação',
    text: 'Se nenhum lance for registrado até 23:59, o lote gera automaticamente um aviso de republicação para entrar no próximo dia 15 ou 30.',
  },
  {
    title: 'Prazo de pagamento de 5 horas e relance 50%',
    text: 'O arrematante tem até 5 horas após o encerramento para pagar. Caso não pague no prazo, o lote vai para o próximo dia 15 ou 30 em relance — iniciando com 50% da diferença sobre o último lance não efetivado (não volta para R$ 1,00).',
  },
  {
    title: 'Muito além de novos, usados e antiguidades',
    text: 'No ArremateJá você encontra também pedras preciosas e pedras brutas, produtos artesanais, moedas de colecionador, imóveis, veículos, máquinas e viagens.',
  },
  {
    title: 'Quer vender? Fale com nossa equipe antes',
    text: 'Mesmo quem já é comprador não publica direto: basta enviar uma solicitação na aba Vender e nossa equipe combina a análise e a publicação no ciclo dia 15 ou 30.',
  },
  {
    title: 'Atendimento por estado parceiro',
    text: 'Estamos preparados para todo o Brasil, mas apenas os estados com parceria ativa ficam marcados e exibidos para participação.',
  },
  {
    title: 'Segurança contra golpes',
    text: 'O ArremateJá nunca pede sua senha por mensagem nem solicita Pix antecipado fora dos canais oficiais listados no site.',
  },
];

export const FAQ_ITEMS: {q: string; a: string}[] = [
  {
    q: 'Que tipos de itens posso encontrar aqui?',
    a: 'Além de produtos novos, usados e antiguidades, o ArremateJá recebe pedras preciosas e pedras brutas, produtos artesanais, moedas de colecionador, imóveis, veículos, máquinas e passagens.',
  },
  {
    q: 'O que significam os ciclos Dia 15 e Dia 30?',
    a: 'Referem-se ao dia do mês (15 ou 30). Ao agendar um lote, ele fica em divulgação e entra no ar automaticamente às 00:01 do dia escolhido, encerrando às 23:59 do mesmo dia.',
  },
  {
    q: 'Existe prorrogação automática após as 23:59?',
    a: 'Não. O encerramento ocorre rigidamente às 23:59 do dia 15 ou 30. O último lance válido registrado até 23:59 vence.',
  },
  {
    q: 'O que acontece se o vencedor não pagar em até 5 horas?',
    a: 'O arremate expira e o lote vai automaticamente para relance no próximo dia 15 ou 30, começando com 50% da diferença do último lance não efetivado (ex.: iniciou em R$ 1 e não pagaram R$ 1.001 → relance inicia em R$ 501). Não volta para R$ 1,00.',
  },
  {
    q: 'Posso comprar e vender usando a mesma conta?',
    a: 'Sim! Todo cliente pode dar lances e também demonstrar interesse em vender. Para vender, é só entrar em contato com a nossa equipe pela aba Vender para análise e publicação segura.',
  },
  {
    q: 'Por que alguns estados não aparecem na lista?',
    a: 'Liberamos gradualmente apenas os estados onde já temos parceria ativa. A lista é atualizada pelo painel administrativo conforme novas parcerias são firmadas.',
  },
  {
    q: 'Como evitar golpes e falsos contatos?',
    a: 'Nunca informe sua senha por mensagem nem faça Pix fora dos canais oficiais exibidos no aviso do topo e no rodapé do ArremateJá.',
  },
];

export const SOCIAL_PROOF_SLOTS: {id: string; label: string; text: string}[] = [
  {
    id: 'proof-1',
    label: 'Espaço reservado · Entrega #1',
    text: 'Quando entregar seu primeiro arremate real, publique aqui a foto autorizada e o depoimento do vencedor.',
  },
  {
    id: 'proof-2',
    label: 'Espaço reservado · Entrega #2',
    text: 'Use este cartão para mostrar a cidade/estado, o código do lote e o tempo de entrega real.',
  },
  {
    id: 'proof-3',
    label: 'Espaço reservado · Entrega #3',
    text: 'Depoimentos verdadeiros ajudam novos visitantes a confiar nos leilões a partir de R$ 1,00.',
  },
];

export const MOBILE_QA_CHECKLIST: {id: string; label: string}[] = [
  {id: 'qa-1', label: 'Testar busca, categorias e filtro por estado (27 UF) no celular.'},
  {id: 'qa-2', label: 'Abrir vídeo do hero em 4G/Wi-Fi e conferir fallback no Modo Leve.'},
  {id: 'qa-3', label: 'Testar ciclo Dia 15/30 (00:01–23:59 sem prorrogação), prazo 5h e relance 50%.'},
  {id: 'qa-4', label: 'Conferir modo escuro, letra maior e navegação inferior.'},
  {id: 'qa-5', label: 'Abrir comprovante digital e cartão de compartilhamento no WhatsApp.'},
];

export const PUBLISH_CHECKLIST: {id: string; label: string}[] = [
  {id: 'pub-1', label: 'Configurar link real do canal do Telegram e contato oficial de suporte.'},
  {id: 'pub-2', label: 'Revisar Termos de Uso e LGPD antes da divulgação comercial.'},
  {id: 'pub-3', label: 'Ativar GitHub Pages via GitHub Actions na branch padrão.'},
  {id: 'pub-4', label: 'Validar todas as imagens, ícones PWA e vídeo no subcaminho /arremateja2/.'},
];

export function formatCurrency(value: number): string {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return 'Encerrado';
  const s = Math.floor(totalSeconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}
