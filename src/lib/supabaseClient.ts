import {createClient, SupabaseClient} from '@supabase/supabase-js';
import {
  AuctionLot,
  INITIAL_LOTS,
  LotBidEntry,
  LotGalleryItem,
  LotVideoItem,
  SellRequest,
  StaffMember,
} from '../data/lots';

declare global {
  interface Window {
    ARREMATEJA_SUPABASE_CONFIG?: {
      url?: string;
      anonKey?: string;
      storageBucket?: string;
      timezone?: string;
    };
  }
}

function getSupabaseCreds(): {url: string; key: string} | null {
  const winCfg = typeof window !== 'undefined' ? window.ARREMATEJA_SUPABASE_CONFIG : undefined;
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
  const envKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();
  const url = envUrl || winCfg?.url?.trim() || '';
  const key = envKey || winCfg?.anonKey?.trim() || '';
  if (!url || !key || url.includes('SEU-PROJETO') || key.includes('SUA_')) {
    return null;
  }
  return {url, key};
}

let cachedClient: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient !== undefined) return cachedClient;
  const creds = getSupabaseCreds();
  if (!creds) {
    cachedClient = null;
    return null;
  }
  cachedClient = createClient(creds.url, creds.key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}

export function isSupabaseEnabled(): boolean {
  return getSupabaseClient() !== null;
}

const LOCAL_LOT_BY_CODE = new Map(INITIAL_LOTS.map((l) => [l.code, l]));

interface DbLotRow {
  id: string;
  code: string;
  title: string;
  category_id: string;
  condition: 'novo' | 'usado' | 'antiguidade';
  modality: string;
  city: string;
  state_uf: string;
  address: string;
  initial_price: number;
  current_price: number;
  evaluation_price: number;
  min_increment: number;
  deposit_amount: number;
  estimated_fee: number;
  shipping_note: string | null;
  market_discount: string | null;
  release_day: 15 | 30;
  scheduled_date: string | null;
  opens_at: string | null;
  closes_at: string | null;
  publish_mode: 'agendado' | 'agora';
  featured: boolean;
  status: 'ativo' | 'breve' | 'encerrado';
  bids_count: number;
  registered_count: number;
  views_count: number;
  winner_name: string | null;
  payment_status: 'pendente' | 'pago' | 'expirado' | null;
  payment_deadline_at: string | null;
  closed_at: string | null;
  closed_at_label: string | null;
  needs_republish: boolean;
  is_relance: boolean;
  previous_initial_price: number | null;
  unpaid_bid_amount: number | null;
  relance_count: number;
  owner_user_id: string | null;
  owner_name: string | null;
  cover_image_url: string | null;
  cover_image_alt: string | null;
  description: string;
  specs: {label: string; value: string}[] | null;
  travel_info: AuctionLot['travelInfo'] | null;
}

interface DbMediaRow {
  id: string;
  lot_id: string;
  media_type: 'image' | 'video';
  url: string;
  title: string | null;
  alt_text: string | null;
  poster_url: string | null;
  is_cover: boolean;
  sort_order: number;
}

interface DbBidRow {
  id: string;
  lot_id: string;
  bidder_display: string;
  amount: number;
  is_leading: boolean;
  created_at: string;
}

function mapDbLotToUi(
  row: DbLotRow,
  mediaRows: DbMediaRow[],
  bidRows: DbBidRow[],
): AuctionLot {
  const localRef = LOCAL_LOT_BY_CODE.get(row.code);
  const images = mediaRows
    .filter((m) => m.lot_id === row.id && m.media_type === 'image')
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order);
  const videos = mediaRows
    .filter((m) => m.lot_id === row.id && m.media_type === 'video')
    .sort((a, b) => a.sort_order - b.sort_order);

  const fallbackImg = localRef?.image ?? INITIAL_LOTS[0].image;
  const coverSrc = row.cover_image_url || images[0]?.url || fallbackImg;
  const coverAlt = row.cover_image_alt || localRef?.imageAlt || row.title;

  const gallery: LotGalleryItem[] =
    images.length > 0
      ? images.map((img) => ({src: img.url, alt: img.alt_text || row.title}))
      : localRef?.gallery ?? [{src: coverSrc, alt: coverAlt}];

  const mappedVideos: LotVideoItem[] = videos.map((v) => ({
    id: v.id,
    src: v.url,
    title: v.title || 'Vídeo do lote',
    poster: v.poster_url || undefined,
  }));

  const mappedBids: LotBidEntry[] = bidRows
    .filter((b) => b.lot_id === row.id)
    .sort((a, b) => Number(b.amount) - Number(a.amount))
    .slice(0, 30)
    .map((b) => ({
      id: b.id,
      bidder: b.bidder_display,
      amount: Number(b.amount),
      timeLabel: new Date(b.created_at).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      leading: b.is_leading,
    }));

  const targetIso = row.status === 'breve' ? row.opens_at : row.closes_at;
  const endsInSeconds = targetIso
    ? Math.max(0, Math.floor((new Date(targetIso).getTime() - Date.now()) / 1000))
    : localRef?.endsInSeconds ?? 6 * 86400;

  return {
    id: row.id,
    code: row.code,
    title: row.title,
    category: row.category_id,
    condition: row.condition,
    modality: row.modality,
    city: row.city,
    state: row.state_uf,
    address: row.address,
    initialPrice: Number(row.initial_price),
    currentPrice: Number(row.current_price),
    evaluationPrice: Number(row.evaluation_price),
    minIncrement: Number(row.min_increment),
    depositAmount: Number(row.deposit_amount ?? 0),
    estimatedFee: Number(row.estimated_fee ?? 0),
    shippingNote: row.shipping_note ?? localRef?.shippingNote,
    marketDiscount: row.market_discount ?? localRef?.marketDiscount,
    releaseWindow: row.release_day === 30 ? '30 dias' : '15 dias',
    releaseDay: row.release_day,
    scheduledDate: row.scheduled_date ?? undefined,
    opensAt: row.opens_at ?? undefined,
    closesAt: row.closes_at ?? undefined,
    publishMode: row.publish_mode,
    featured: row.featured,
    bids: Number(row.bids_count),
    registeredCount: Number(row.registered_count || localRef?.registeredCount || 1),
    viewsCount: Number(row.views_count || localRef?.viewsCount || 1),
    status: row.status,
    endsInSeconds,
    winnerName: row.winner_name ?? undefined,
    paymentStatus: row.payment_status ?? undefined,
    paymentDeadlineAt: row.payment_deadline_at ?? undefined,
    closedAt: row.closed_at ?? undefined,
    closedAtLabel: row.closed_at_label ?? undefined,
    needsRepublish: row.needs_republish,
    isRelance: row.is_relance,
    previousInitialPrice: row.previous_initial_price
      ? Number(row.previous_initial_price)
      : undefined,
    unpaidBidAmount: row.unpaid_bid_amount ? Number(row.unpaid_bid_amount) : undefined,
    relanceCount: Number(row.relance_count ?? 0),
    ownerId: row.owner_user_id ?? undefined,
    ownerName: row.owner_name ?? undefined,
    image: coverSrc,
    imageAlt: coverAlt,
    gallery,
    videos: mappedVideos.length > 0 ? mappedVideos : localRef?.videos,
    description: row.description,
    specs:
      Array.isArray(row.specs) && row.specs.length > 0
        ? row.specs
        : localRef?.specs ?? [],
    bidHistory: mappedBids.length > 0 ? mappedBids : localRef?.bidHistory ?? [],
    travelInfo: row.travel_info ?? localRef?.travelInfo,
  };
}

export interface SupabaseSnapshot {
  lots: AuctionLot[];
  enabledCategories: Record<string, boolean>;
  enabledStates: Record<string, boolean>;
  telegramUrl: string;
  supportContact: string;
}

export async function fetchPublicSnapshotFromSupabase(): Promise<SupabaseSnapshot | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;

  const [lotsRes, mediaRes, bidsRes, catsRes, statesRes, settingsRes] = await Promise.all([
    sb.from('lots').select('*').order('code', {ascending: true}),
    sb.from('lot_media').select('*'),
    sb.from('bids').select('id, lot_id, bidder_display, amount, is_leading, created_at').order('amount', {ascending: false}),
    sb.from('category_availability').select('id, enabled'),
    sb.from('state_availability').select('uf, enabled'),
    sb.from('app_settings').select('telegram_channel_url, support_contact').eq('id', 1).maybeSingle(),
  ]);

  if (lotsRes.error || !lotsRes.data) {
    return null;
  }

  const mediaRows = (mediaRes.data ?? []) as DbMediaRow[];
  const bidRows = (bidsRes.data ?? []) as DbBidRow[];
  const mappedLots = (lotsRes.data as DbLotRow[]).map((r) =>
    mapDbLotToUi(r, mediaRows, bidRows),
  );

  const enabledCategories: Record<string, boolean> = {};
  (catsRes.data ?? []).forEach((c: {id: string; enabled: boolean}) => {
    enabledCategories[c.id] = c.enabled;
  });

  const enabledStates: Record<string, boolean> = {};
  (statesRes.data ?? []).forEach((s: {uf: string; enabled: boolean}) => {
    enabledStates[s.uf.trim()] = s.enabled;
  });

  return {
    lots: mappedLots,
    enabledCategories,
    enabledStates,
    telegramUrl: settingsRes.data?.telegram_channel_url ?? '',
    supportContact: settingsRes.data?.support_contact ?? 'suporte@arremateja.com.br',
  };
}

export async function fetchStaffProfileFromSupabase(): Promise<StaffMember | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const {data: sessionData} = await sb.auth.getSession();
  const uid = sessionData.session?.user?.id;
  if (!uid) return null;

  const {data, error} = await sb
    .from('staff_members')
    .select('*')
    .eq('user_id', uid)
    .maybeSingle();

  if (error || !data || !data.active) return null;

  return {
    id: data.id,
    name: data.name,
    username: data.username,
    email: data.email,
    roleLabel: data.role_label,
    passwordHash: '', // gerenciado pelo Supabase Auth
    isTotalAdmin: Boolean(data.is_total_admin),
    active: Boolean(data.active),
    createdAt: data.created_at,
    permissions: {
      canCreateEditLots: Boolean(data.can_create_edit_lots),
      canScheduleCycles: Boolean(data.can_schedule_cycles),
      canConfirmPayments: Boolean(data.can_confirm_payments),
      canManageCategories: Boolean(data.can_manage_categories),
      canManageSettings: Boolean(data.can_manage_settings),
      canCloseLots: Boolean(data.can_close_lots),
      canManageTeam: Boolean(data.can_manage_team),
    },
  };
}

export async function signInStaffWithSupabase(
  email: string,
  password: string,
): Promise<{ok: boolean; staff?: StaffMember; error?: string}> {
  const sb = getSupabaseClient();
  if (!sb) return {ok: false, error: 'Supabase não configurado.'};
  const {data, error} = await sb.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error || !data.user) {
    return {ok: false, error: 'E-mail ou senha inválidos no Supabase Auth.'};
  }
  const staff = await fetchStaffProfileFromSupabase();
  if (!staff) {
    await sb.auth.signOut();
    return {
      ok: false,
      error: 'Esta conta existe, mas não tem permissão de Diretor Geral ou Operador.',
    };
  }
  return {ok: true, staff};
}

export async function fetchAllStaffMembersFromSupabase(): Promise<StaffMember[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const {data, error} = await sb
    .from('staff_members')
    .select('*')
    .order('created_at', {ascending: true});
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.id,
    name: row.name,
    username: row.username,
    email: row.email,
    roleLabel: row.role_label,
    passwordHash: '',
    isTotalAdmin: Boolean(row.is_total_admin),
    active: Boolean(row.active),
    createdAt: row.created_at,
    permissions: {
      canCreateEditLots: Boolean(row.can_create_edit_lots),
      canScheduleCycles: Boolean(row.can_schedule_cycles),
      canConfirmPayments: Boolean(row.can_confirm_payments),
      canManageCategories: Boolean(row.can_manage_categories),
      canManageSettings: Boolean(row.can_manage_settings),
      canCloseLots: Boolean(row.can_close_lots),
      canManageTeam: Boolean(row.can_manage_team),
    },
  }));
}

export async function fetchSellRequestsFromSupabase(): Promise<SellRequest[]> {
  const sb = getSupabaseClient();
  if (!sb) return [];
  const {data, error} = await sb
    .from('sell_requests')
    .select('*')
    .order('created_at', {ascending: false});
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id,
    userName: r.user_name,
    userEmail: r.user_email,
    phone: r.phone,
    state: String(r.state_uf).trim(),
    categoryLabel: r.category_label,
    description: r.description,
    status: r.status,
    createdAt: r.created_at,
  }));
}

export async function insertSellRequestInSupabase(req: SellRequest): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {data: sessionData} = await sb.auth.getSession();
  const uid = sessionData.session?.user?.id;
  if (!uid) return false;
  const {error} = await sb.from('sell_requests').insert({
    user_id: uid,
    user_name: req.userName,
    user_email: req.userEmail,
    phone: req.phone,
    state_uf: req.state,
    category_label: req.categoryLabel,
    description: req.description,
    status: 'pendente',
  });
  return !error;
}

export async function updateSellRequestStatusInSupabase(
  id: string,
  status: SellRequest['status'],
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb.from('sell_requests').update({status}).eq('id', id);
  return !error;
}

export async function deleteSellRequestInSupabase(id: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb.from('sell_requests').delete().eq('id', id);
  return !error;
}

export async function upsertLotInSupabase(lot: AuctionLot): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const isRemoteCover = /^https?:\/\//i.test(lot.image);
  const {error} = await sb.from('lots').upsert({
    id: lot.id,
    code: lot.code,
    title: lot.title,
    category_id: lot.category,
    condition: lot.condition,
    modality: lot.modality,
    city: lot.city,
    state_uf: lot.state,
    address: lot.address,
    initial_price: lot.initialPrice,
    current_price: lot.currentPrice,
    evaluation_price: lot.evaluationPrice,
    min_increment: lot.minIncrement,
    shipping_note: lot.shippingNote ?? null,
    market_discount: lot.marketDiscount ?? null,
    release_day: lot.releaseDay ?? 15,
    scheduled_date: lot.scheduledDate ?? null,
    opens_at: lot.opensAt ?? null,
    closes_at: lot.closesAt ?? null,
    publish_mode: 'agendado',
    featured: Boolean(lot.featured),
    status: lot.status,
    bids_count: lot.bids,
    winner_name: lot.winnerName ?? null,
    payment_status: lot.paymentStatus ?? null,
    payment_deadline_at: lot.paymentDeadlineAt ?? null,
    closed_at: lot.closedAt ?? null,
    closed_at_label: lot.closedAtLabel ?? null,
    needs_republish: Boolean(lot.needsRepublish),
    is_relance: Boolean(lot.isRelance),
    previous_initial_price: lot.previousInitialPrice ?? null,
    unpaid_bid_amount: lot.unpaidBidAmount ?? null,
    relance_count: lot.relanceCount ?? 0,
    cover_image_url: isRemoteCover ? lot.image : null,
    cover_image_alt: lot.imageAlt,
    description: lot.description,
    specs: lot.specs,
    travel_info: lot.travelInfo ?? null,
  });
  return !error;
}

export async function deleteLotInSupabase(lotId: string): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb.from('lots').delete().eq('id', lotId);
  return !error;
}

export async function setCategoryEnabledInSupabase(
  categoryId: string,
  enabled: boolean,
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb
    .from('category_availability')
    .update({enabled})
    .eq('id', categoryId);
  return !error;
}

export async function setStateEnabledInSupabase(
  uf: string,
  enabled: boolean,
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb
    .from('state_availability')
    .update({enabled})
    .eq('uf', uf);
  return !error;
}

export async function setAllStatesEnabledInSupabase(enabled: boolean): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb
    .from('state_availability')
    .update({enabled})
    .neq('uf', '');
  return !error;
}

export async function saveSettingsInSupabase(
  telegramUrl: string,
  supportContact: string,
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb) return false;
  const {error} = await sb
    .from('app_settings')
    .update({
      telegram_channel_url: telegramUrl,
      support_contact: supportContact,
    })
    .eq('id', 1);
  return !error;
}

export async function placeBidAtomicInSupabase(
  lotId: string,
  amount: number,
  maxAutoBid?: number,
): Promise<{ok: boolean; message: string} | null> {
  const sb = getSupabaseClient();
  if (!sb) return null;
  const {data: sessionData} = await sb.auth.getSession();
  if (!sessionData.session?.user) return null;
  const {data, error} = await sb.rpc('place_bid_atomic', {
    p_lot_id: lotId,
    p_amount: amount,
    p_max_auto_bid: maxAutoBid ?? null,
  });
  if (error || !data) return {ok: false, message: 'Não foi possível registrar o lance no banco.'};
  return {ok: Boolean(data.ok), message: String(data.message ?? '')};
}
