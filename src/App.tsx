import {useEffect, useMemo, useState} from 'react';
import {
  Building2,
  Bus,
  Calendar,
  Car,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  Gavel,
  Gem,
  Heart,
  Home,
  Landmark,
  LayoutGrid,
  List,
  Lock,
  MapPin,
  Moon,
  MoreHorizontal,
  PackageCheck,
  Palette,
  Plane,
  Repeat,
  Scale,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trees,
  Truck,
  User,
  Volume2,
  VolumeX,
  Watch,
  X,
} from 'lucide-react';
import AdminLoginGate from './components/AdminLoginGate';
import AdminPanelView from './components/AdminPanelView';
import {
  AuraraCompanion,
  AuraraCreatureSVG,
  GUARION_STORY,
  speakGuarionText,
  stopGuarionSpeech,
} from './components/AuraraMascot';
import AuthAccountView, {MyBidRecord, PreviewUser} from './components/AuthAccountView';
import GuarionLegendView from './components/GuarionLegendView';
import GuarionWelcomeIntro from './components/GuarionWelcomeIntro';
import InfoHubView, {InfoHubTab} from './components/InfoHubView';
import LotDetailView from './components/LotDetailView';
import {
  AuctionLot,
  BRAZIL_STATES,
  CONDITION_LABELS,
  CycleDay,
  DEFAULT_CATEGORY_AVAILABILITY,
  INITIAL_LOTS,
  LotCondition,
  PAYMENT_DEADLINE_HOURS,
  SOCIAL_PROOF_SLOTS,
  SellRequest,
  StaffMember,
  TELEGRAM_CHANNEL_URL,
  buildCycleWindow,
  calculateRelanceStart,
  formatCountdown,
  formatCurrency,
  formatShortBrDate,
  getCycleDayLabel,
  getLotSecondsRemaining,
  getNextCycleDate,
  getNextUpcomingCycleDate,
} from './data/lots';
import {
  deleteLotInSupabase,
  deleteSellRequestInSupabase,
  fetchAllStaffMembersFromSupabase,
  fetchPublicSnapshotFromSupabase,
  fetchSellRequestsFromSupabase,
  fetchStaffProfileFromSupabase,
  getSupabaseClient,
  insertSellRequestInSupabase,
  placeBidAtomicInSupabase,
  saveSettingsInSupabase,
  setAllStatesEnabledInSupabase,
  setCategoryEnabledInSupabase,
  setStateEnabledInSupabase,
  updateSellRequestStatusInSupabase,
  upsertLotInSupabase,
} from './lib/supabaseClient';
import heroBannerImg from './assets/images/hero_banner_auction_1798738194442.jpg';

type BottomTab = 'inicio' | 'categorias' | 'destaques' | 'favoritos' | 'conta';
type SortFilter = 'todos' | 'um-real' | 'ativo' | 'breve' | 'encerrado' | 'menor-preco';
type ConditionFilter = 'todas' | LotCondition;
type ViewMode = 'lista' | 'grade';
type OverlayPage = 'none' | 'legend' | 'info' | 'admin';

const PRIMARY_SHORTCUTS = [
  {id: 'judicial', label: 'Judicial', icon: Gavel, tone: 'from-[#008744] to-[#006633]'},
  {id: 'publicos', label: 'Públicos', icon: Landmark, tone: 'from-[#0b3b8c] to-[#082a66]'},
  {id: 'falencias', label: 'Falências', icon: Scale, tone: 'from-[#008744] to-[#0b3b8c]'},
  {id: 'bancos', label: 'Bancos', icon: Building2, tone: 'from-[#0b3b8c] to-[#1554b8]'},
  {id: 'empresas', label: 'Empresas', icon: ShieldCheck, tone: 'from-[#007a3d] to-[#00994d]'},
];

const SECONDARY_CATEGORIES = [
  {id: 'imoveis', label: 'Imóveis', icon: Home},
  {id: 'veiculos', label: 'Veículos', icon: Car},
  {id: 'maquinas', label: 'Máquinas', icon: Truck},
  {id: 'luxo', label: 'Luxo', icon: Watch},
  {id: 'terrenos', label: 'Terrenos', icon: Trees},
  {id: 'novos', label: 'Novos', icon: PackageCheck},
  {id: 'usados', label: 'Usados', icon: Repeat},
  {id: 'antiguidades', label: 'Antiguidades', icon: Gem},
  {id: 'pedras', label: 'Pedras', icon: Sparkles},
  {id: 'artesanato', label: 'Artesanato', icon: Palette},
  {id: 'moedas', label: 'Moedas', icon: Coins},
  {id: 'viagens_aviao', label: 'Avião', icon: Plane},
  {id: 'viagens_onibus', label: 'Ônibus', icon: Bus},
  {id: 'outros', label: 'Outros', icon: MoreHorizontal},
];

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function SafeImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#e6f5ed] to-[#e8eef8] text-[#0b3b8c] ${className ?? ''}`}
      >
        <Gem className="w-7 h-7 opacity-60" />
        <span className="text-[11px] font-medium mt-1 opacity-75">Foto do lote</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function App() {
  const [lots, setLots] = useState<AuctionLot[]>(() =>
    readStorage('arremateja_lots_v2', INITIAL_LOTS),
  );
  const [enabledCategories, setEnabledCategories] = useState<Record<string, boolean>>(() =>
    readStorage(
      'arremateja_categories_v1',
      Object.fromEntries(DEFAULT_CATEGORY_AVAILABILITY.map((c) => [c.id, c.enabled])),
    ),
  );
  const [enabledStates, setEnabledStates] = useState<Record<string, boolean>>(() =>
    readStorage(
      'arremateja_states_v1',
      Object.fromEntries(BRAZIL_STATES.map((s) => [s.uf, true])),
    ),
  );
  const [sellRequests, setSellRequests] = useState<SellRequest[]>(() =>
    readStorage('arremateja_sell_requests_v1', []),
  );
  const [telegramUrl, setTelegramUrl] = useState<string>(() =>
    readStorage('arremateja_tg_url', TELEGRAM_CHANNEL_URL),
  );
  const [supportContact, setSupportContact] = useState<string>(() =>
    readStorage('arremateja_support', 'suporte@arremateja.com.br'),
  );
  const [myBids, setMyBids] = useState<MyBidRecord[]>(() =>
    readStorage('arremateja_my_bids', []),
  );
  const [remindedIds, setRemindedIds] = useState<string[]>(() =>
    readStorage('arremateja_reminders', []),
  );
  const [checkedIds, setCheckedIds] = useState<string[]>(() =>
    readStorage('arremateja_qa_checks', []),
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    readStorage('arremateja_dark', false),
  );
  const [largeText, setLargeText] = useState<boolean>(() =>
    readStorage('arremateja_large_text', false),
  );
  const [liteMode, setLiteMode] = useState<boolean>(() =>
    readStorage('arremateja_lite', false),
  );

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('todos');
  const [selectedState, setSelectedState] = useState<string>('todos');
  const [sortFilter, setSortFilter] = useState<SortFilter>('todos');
  const [conditionFilter, setConditionFilter] = useState<ConditionFilter>('todas');
  const [viewMode, setViewMode] = useState<ViewMode>('lista');
  const [activeTab, setActiveTab] = useState<BottomTab>('inicio');
  const [selectedLotId, setSelectedLotId] = useState<string | null>(null);
  const [overlayPage, setOverlayPage] = useState<OverlayPage>('none');
  const [infoHubTab, setInfoHubTab] = useState<InfoHubTab>('agenda');
  const [previewUser, setPreviewUser] = useState<PreviewUser | null>(() =>
    readStorage('arremateja_preview_user', null),
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage('arremateja_favs', []),
  );
  const [elapsed, setElapsed] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [directorAccount, setDirectorAccount] = useState<StaffMember | null>(() =>
    readStorage('arremateja_director_v1', null),
  );
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(() =>
    readStorage('arremateja_staff_v2', []),
  );
  const [staffSessionId, setStaffSessionId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('arremateja_staff_session');
    } catch {
      return null;
    }
  });
  const [supabaseStaff, setSupabaseStaff] = useState<StaffMember | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [heroSpeaking, setHeroSpeaking] = useState(false);
  const [stateGreeting, setStateGreeting] = useState<{uf: string; name: string; count: number} | null>(null);
  const [firstVisit, setFirstVisit] = useState(() => {
    try {
      return !localStorage.getItem('arremateja_guarion_seen');
    } catch {
      return true;
    }
  });
  const [showWelcomeIntro, setShowWelcomeIntro] = useState(() => {
    try {
      return !localStorage.getItem('arremateja_intro_seen_v2');
    } catch {
      return true;
    }
  });
  const [auraraAudioEnabled, setAuraraAudioEnabled] = useState(true);
  const [goldenLotId, setGoldenLotId] = useState<string | null>(null);

  // Hydrate public catalog, categories, states, settings & existing staff session from Supabase
  useEffect(() => {
    let active = true;
    (async () => {
      const snapshot = await fetchPublicSnapshotFromSupabase();
      if (active && snapshot) {
        if (snapshot.lots.length > 0) setLots(snapshot.lots);
        if (Object.keys(snapshot.enabledCategories).length > 0) {
          setEnabledCategories((prev) => ({...prev, ...snapshot.enabledCategories}));
        }
        if (Object.keys(snapshot.enabledStates).length > 0) {
          setEnabledStates((prev) => ({...prev, ...snapshot.enabledStates}));
        }
        if (snapshot.telegramUrl) setTelegramUrl(snapshot.telegramUrl);
        if (snapshot.supportContact) setSupportContact(snapshot.supportContact);
      }

      const staff = await fetchStaffProfileFromSupabase();
      if (active && staff) {
        setSupabaseStaff(staff);
        setStaffSessionId(staff.id);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Load private staff tables (sell requests & team) when Supabase staff session is active
  useEffect(() => {
    if (!supabaseStaff) return;
    let active = true;
    (async () => {
      const [reqs, team] = await Promise.all([
        fetchSellRequestsFromSupabase(),
        fetchAllStaffMembersFromSupabase(),
      ]);
      if (!active) return;
      if (reqs.length > 0) setSellRequests(reqs);
      if (team.length > 0) setStaffMembers(team);
    })();
    return () => {
      active = false;
    };
  }, [supabaseStaff]);

  // Sync accessibility classes onto <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    localStorage.setItem('arremateja_dark', JSON.stringify(darkMode));
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText);
    localStorage.setItem('arremateja_large_text', JSON.stringify(largeText));
  }, [largeText]);

  useEffect(() => {
    localStorage.setItem('arremateja_lite', JSON.stringify(liteMode));
  }, [liteMode]);

  useEffect(() => {
    localStorage.setItem('arremateja_lots_v2', JSON.stringify(lots));
  }, [lots]);

  useEffect(() => {
    localStorage.setItem('arremateja_categories_v1', JSON.stringify(enabledCategories));
  }, [enabledCategories]);

  useEffect(() => {
    localStorage.setItem('arremateja_states_v1', JSON.stringify(enabledStates));
    if (selectedState !== 'todos' && enabledStates[selectedState] === false) {
      setSelectedState('todos');
      setStateGreeting(null);
    }
  }, [enabledStates, selectedState]);

  useEffect(() => {
    localStorage.setItem('arremateja_sell_requests_v1', JSON.stringify(sellRequests));
  }, [sellRequests]);

  useEffect(() => {
    localStorage.setItem('arremateja_tg_url', JSON.stringify(telegramUrl));
    localStorage.setItem('arremateja_support', JSON.stringify(supportContact));
  }, [telegramUrl, supportContact]);

  useEffect(() => {
    localStorage.setItem('arremateja_my_bids', JSON.stringify(myBids));
  }, [myBids]);

  useEffect(() => {
    localStorage.setItem('arremateja_reminders', JSON.stringify(remindedIds));
  }, [remindedIds]);

  useEffect(() => {
    localStorage.setItem('arremateja_qa_checks', JSON.stringify(checkedIds));
  }, [checkedIds]);

  useEffect(() => {
    if (directorAccount) {
      localStorage.setItem('arremateja_director_v1', JSON.stringify(directorAccount));
    }
  }, [directorAccount]);

  useEffect(() => {
    localStorage.setItem('arremateja_staff_v2', JSON.stringify(staffMembers));
  }, [staffMembers]);

  useEffect(() => {
    try {
      if (staffSessionId) {
        sessionStorage.setItem('arremateja_staff_session', staffSessionId);
      } else {
        sessionStorage.removeItem('arremateja_staff_session');
      }
    } catch {
      // ignore
    }
  }, [staffSessionId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Automatic Cycle Engine: Dia 15 / Dia 30 (00:01 auto-activate, 23:59 strict close, 5h payment expiry → 50% relance)
  useEffect(() => {
    let changed = false;
    const expiredIds: string[] = [];

    const nextLots = lots.map((lot) => {
      // 1) Auto-activate scheduled lots at 00:01 of Dia 15 or Dia 30
      if (lot.status === 'breve' && lot.opensAt && nowMs >= new Date(lot.opensAt).getTime()) {
        if (!lot.closesAt || nowMs < new Date(lot.closesAt).getTime()) {
          changed = true;
          return {
            ...lot,
            status: 'ativo' as const,
          };
        }
      }

      // 2) Auto-close active lots strictly at 23:59 (NO extension)
      if (lot.status === 'ativo' && lot.closesAt && nowMs >= new Date(lot.closesAt).getTime()) {
        changed = true;
        if (lot.bids === 0) {
          return {
            ...lot,
            status: 'encerrado' as const,
            endsInSeconds: 0,
            needsRepublish: true,
            closedAt: new Date(nowMs).toISOString(),
            closedAtLabel: 'Encerrado 23:59 · Sem lances',
          };
        }
        const winner = lot.bidHistory[0]?.bidder ?? 'Arrematante';
        const deadlineIso = new Date(
          nowMs + PAYMENT_DEADLINE_HOURS * 60 * 60 * 1000,
        ).toISOString();
        return {
          ...lot,
          status: 'encerrado' as const,
          endsInSeconds: 0,
          winnerName: winner,
          paymentStatus: 'pendente' as const,
          paymentDeadlineAt: deadlineIso,
          closedAt: new Date(nowMs).toISOString(),
          closedAtLabel: 'Encerrado às 23:59 · Aguardando pagamento (5h)',
        };
      }

      // 3) Auto-trigger 50% Relance if 5h payment deadline expired without payment
      if (
        lot.status === 'encerrado' &&
        lot.bids > 0 &&
        lot.paymentStatus === 'pendente' &&
        lot.paymentDeadlineAt &&
        nowMs >= new Date(lot.paymentDeadlineAt).getTime()
      ) {
        changed = true;
        expiredIds.push(lot.id);
        const calc = calculateRelanceStart(lot.initialPrice, lot.currentPrice);
        const nextCycle = getNextUpcomingCycleDate(new Date(nowMs));
        const win = buildCycleWindow(nextCycle.date);
        return {
          ...lot,
          status: 'breve' as const,
          publishMode: 'agendado' as const,
          releaseDay: nextCycle.day,
          releaseWindow: (nextCycle.day === 30 ? '30 dias' : '15 dias') as '15 dias' | '30 dias',
          scheduledDate: nextCycle.date,
          opensAt: win.opensAt,
          closesAt: win.closesAt,
          previousInitialPrice: lot.initialPrice,
          unpaidBidAmount: lot.currentPrice,
          initialPrice: calc.relanceStart,
          currentPrice: calc.relanceStart,
          bids: 0,
          bidHistory: [],
          winnerName: undefined,
          paymentStatus: 'expirado' as const,
          paymentDeadlineAt: undefined,
          isRelance: true,
          relanceCount: (lot.relanceCount ?? 0) + 1,
          needsRepublish: false,
          marketDiscount: `Relance 50% · Dia ${nextCycle.day} (${formatShortBrDate(nextCycle.date)})`,
          closedAtLabel: undefined,
        };
      }

      return lot;
    });

    if (changed) {
      setLots(nextLots);
      if (expiredIds.length > 0) {
        setMyBids((prev) =>
          prev.map((b) =>
            expiredIds.includes(b.lotId) && b.status === 'arrematado'
              ? {...b, status: 'expirado'}
              : b,
          ),
        );
        setNotice(
          `${expiredIds.length} lote(s) com prazo de 5h vencido foram movidos para relance 50% no próximo dia 15 ou 30!`,
        );
      }
    }
  }, [lots, nowMs]);

  useEffect(() => {
    localStorage.setItem('arremateja_favs', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    if (previewUser) {
      localStorage.setItem('arremateja_preview_user', JSON.stringify(previewUser));
    } else {
      localStorage.removeItem('arremateja_preview_user');
    }
  }, [previewUser]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleRemind = (id: string) => {
    setRemindedIds((prev) => {
      const exists = prev.includes(id);
      setNotice(exists ? 'Lembrete removido.' : 'Lembrete salvo neste navegador!');
      return exists ? prev.filter((i) => i !== id) : [...prev, id];
    });
  };

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const resetFilters = () => {
    setQuery('');
    setActiveCategory('todos');
    setSelectedState('todos');
    setStateGreeting(null);
    setSortFilter('todos');
    setConditionFilter('todas');
    setActiveTab('inicio');
    setSelectedLotId(null);
    setOverlayPage('none');
  };

  const openLot = (lot: AuctionLot) => {
    setOverlayPage('none');
    setSelectedLotId(lot.id);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const openInfoHub = (tab: InfoHubTab = 'agenda') => {
    setInfoHubTab(tab);
    setSelectedLotId(null);
    setOverlayPage('info');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleOpenTelegram = () => {
    if (telegramUrl) {
      setNotice(`Canal oficial do Telegram: ${telegramUrl}`);
    } else {
      setNotice('Configure o link real do Telegram no Painel Admin.');
    }
  };

  const handleDismissFirstVisit = () => {
    setFirstVisit(false);
    localStorage.setItem('arremateja_guarion_seen', '1');
  };

  const handleCloseWelcomeIntro = () => {
    setShowWelcomeIntro(false);
    try {
      localStorage.setItem('arremateja_intro_seen_v2', '1');
    } catch {
      // ignore
    }
  };

  const handleStateChange = (uf: string) => {
    setSelectedState(uf);
    if (uf === 'todos') {
      setStateGreeting(null);
      return;
    }
    const foundState = BRAZIL_STATES.find((s) => s.uf === uf);
    const count = lots.filter(
      (lot) => lot.state === uf && lot.status !== 'encerrado' && enabledCategories[lot.category] !== false,
    ).length;
    setStateGreeting({uf, name: foundState ? foundState.name : uf, count});
  };

  const handleToggleHeroAudio = () => {
    if (heroSpeaking) {
      stopGuarionSpeech();
      setHeroSpeaking(false);
      return;
    }
    speakGuarionText(GUARION_STORY.speech, {
      onStart: () => setHeroSpeaking(true),
      onEnd: () => setHeroSpeaking(false),
    });
  };

  // Bidding with strict 23:59 closing (NO +2 min extension) and Meus lances tracking
  const handlePlaceBid = (lotId: string, amount: number, maxAutoBid?: number) => {
    const lot = lots.find((l) => l.id === lotId);
    if (!lot) return {ok: false, message: 'Lote não encontrado.'};
    if (lot.status === 'encerrado') return {ok: false, message: 'Este leilão já foi encerrado.'};
    if (lot.closesAt && Date.now() >= new Date(lot.closesAt).getTime()) {
      return {ok: false, message: 'Horário limite (23:59) encerrado. Nenhum novo lance é aceito.'};
    }
    const minReq = lot.bids === 0 ? lot.initialPrice : lot.currentPrice + lot.minIncrement;
    if (amount < minReq) {
      return {ok: false, message: `O lance mínimo é ${formatCurrency(minReq)}.`};
    }

    const bidderLabel = previewUser ? `${previewUser.name.split(' ')[0]} (você)` : 'Você (prévia)';

    setLots((prev) =>
      prev.map((item) => {
        if (item.id !== lotId) return item;
        return {
          ...item,
          status: 'ativo',
          currentPrice: amount,
          bids: item.bids + 1,
          bidHistory: [
            {id: `b-${Date.now()}`, bidder: bidderLabel, amount, timeLabel: 'Agora', leading: true},
            ...item.bidHistory.map((b) => ({...b, leading: false})),
          ],
        };
      }),
    );

    setMyBids((prev) => {
      const others = prev.filter((b) => b.lotId !== lotId);
      return [
        {lotId, amount, maxAutoBid, status: 'ganhando', timeLabel: 'Agora'},
        ...others,
      ];
    });

    void placeBidAtomicInSupabase(lotId, amount, maxAutoBid).then((res) => {
      if (res && !res.ok && res.message) {
        setNotice(res.message);
      }
    });

    return {ok: true, message: 'Lance registrado! Encerra rigidamente às 23:59.'};
  };

  const handleSaveLot = (lot: AuctionLot, isEdit: boolean) => {
    setLots((prev) =>
      isEdit ? prev.map((item) => (item.id === lot.id ? lot : item)) : [lot, ...prev],
    );
    if (supabaseStaff) {
      void upsertLotInSupabase(lot).then((ok) => {
        if (!ok) setNotice(`Atenção: lote ${lot.code} salvo localmente, mas não sincronizou no Supabase.`);
      });
    }
    setNotice(
      isEdit
        ? `Lote ${lot.code} corrigido e salvo!`
        : `Lote ${lot.code} agendado para o próximo dia útil ${getCycleDayLabel(lot.releaseDay, lot.scheduledDate)} (00:01–23:59)!`,
    );
  };

  const handleDeleteLot = (lotId: string) => {
    setLots((prev) => prev.filter((item) => item.id !== lotId));
    if (supabaseStaff) {
      void deleteLotInSupabase(lotId);
    }
    setNotice('Lote removido pelo Admin Total.');
  };

  const handleCloseLot = (lotId: string) => {
    const target = lots.find((l) => l.id === lotId);
    if (!target) return;
    if (target.bids === 0) {
      const updated: AuctionLot = {
        ...target,
        status: 'encerrado',
        endsInSeconds: 0,
        needsRepublish: true,
        closedAt: new Date().toISOString(),
        closedAtLabel: 'Encerrado sem lances · Republicar',
      };
      setLots((prev) => prev.map((item) => (item.id === lotId ? updated : item)));
      if (supabaseStaff) void upsertLotInSupabase(updated);
      setNotice(`Lote ${target.code} encerrou sem lances. Aviso de republicação ativado!`);
      return;
    }

    const winner = target.bidHistory[0]?.bidder ?? 'Sem lances';
    const deadlineIso = new Date(
      Date.now() + PAYMENT_DEADLINE_HOURS * 60 * 60 * 1000,
    ).toISOString();
    const updated: AuctionLot = {
      ...target,
      status: 'encerrado',
      endsInSeconds: 0,
      winnerName: winner,
      paymentStatus: 'pendente',
      paymentDeadlineAt: deadlineIso,
      closedAt: new Date().toISOString(),
      closedAtLabel: 'Encerrado · Prazo de pagamento 5h',
    };
    setLots((prev) => prev.map((item) => (item.id === lotId ? updated : item)));
    if (supabaseStaff) void upsertLotInSupabase(updated);
    setMyBids((prev) =>
      prev.map((b) =>
        b.lotId === lotId && b.status === 'ganhando'
          ? {...b, status: 'arrematado'}
          : b,
      ),
    );
    setNotice(`Lote ${target.code} encerrado! Vencedor tem até 5 horas para pagar.`);
  };

  const handleRepublishLot = (lotId: string, day: CycleDay) => {
    const target = lots.find((l) => l.id === lotId);
    const nextDate = getNextCycleDate(day);
    const win = buildCycleWindow(nextDate);
    if (target) {
      const updated: AuctionLot = {
        ...target,
        status: 'breve',
        publishMode: 'agendado',
        releaseDay: day,
        releaseWindow: day === 30 ? '30 dias' : '15 dias',
        scheduledDate: nextDate,
        opensAt: win.opensAt,
        closesAt: win.closesAt,
        needsRepublish: false,
        closedAtLabel: undefined,
        marketDiscount: `Republicado · Dia ${day} (${formatShortBrDate(nextDate)})`,
      };
      setLots((prev) => prev.map((item) => (item.id === lotId ? updated : item)));
      if (supabaseStaff) void upsertLotInSupabase(updated);
    }
    setNotice(`Lote republicado para Dia ${day} (${formatShortBrDate(nextDate)} · 00:01–23:59)!`);
  };

  const handleConfirmPayment = (lotId: string) => {
    const target = lots.find((l) => l.id === lotId);
    if (target) {
      const updated: AuctionLot = {
        ...target,
        paymentStatus: 'pago',
        closedAtLabel: 'Arrematado · Pago',
      };
      setLots((prev) => prev.map((item) => (item.id === lotId ? updated : item)));
      if (supabaseStaff) void upsertLotInSupabase(updated);
    }
    setNotice('Pagamento confirmado! Comprovante atualizado.');
  };

  const handleTriggerRelance = (lotId: string) => {
    const target = lots.find((l) => l.id === lotId);
    if (!target) return;
    const calc = calculateRelanceStart(target.initialPrice, target.currentPrice);
    const nextCycle = getNextUpcomingCycleDate();
    const win = buildCycleWindow(nextCycle.date);
    const updated: AuctionLot = {
      ...target,
      status: 'breve',
      publishMode: 'agendado',
      releaseDay: nextCycle.day,
      releaseWindow: nextCycle.day === 30 ? '30 dias' : '15 dias',
      scheduledDate: nextCycle.date,
      opensAt: win.opensAt,
      closesAt: win.closesAt,
      previousInitialPrice: target.initialPrice,
      unpaidBidAmount: target.currentPrice,
      initialPrice: calc.relanceStart,
      currentPrice: calc.relanceStart,
      bids: 0,
      bidHistory: [],
      winnerName: undefined,
      paymentStatus: 'expirado',
      paymentDeadlineAt: undefined,
      isRelance: true,
      relanceCount: (target.relanceCount ?? 0) + 1,
      needsRepublish: false,
      marketDiscount: `Relance 50% · Dia ${nextCycle.day} (${formatShortBrDate(nextCycle.date)})`,
      closedAtLabel: undefined,
    };
    setLots((prev) => prev.map((item) => (item.id === lotId ? updated : item)));
    if (supabaseStaff) void upsertLotInSupabase(updated);
    setMyBids((prev) =>
      prev.map((b) =>
        b.lotId === lotId && b.status === 'arrematado'
          ? {...b, status: 'expirado'}
          : b,
      ),
    );
    setNotice(
      `Relance 50% agendado para Dia ${nextCycle.day} (${formatShortBrDate(nextCycle.date)}) iniciando em ${formatCurrency(calc.relanceStart)}!`,
    );
  };

  const handleToggleCategory = (catId: string) => {
    const nextVal = enabledCategories[catId] === false ? true : false;
    setEnabledCategories((prev) => ({
      ...prev,
      [catId]: nextVal,
    }));
    if (supabaseStaff) void setCategoryEnabledInSupabase(catId, nextVal);
  };

  const handleToggleState = (uf: string) => {
    const nextVal = enabledStates[uf] === false ? true : false;
    setEnabledStates((prev) => ({
      ...prev,
      [uf]: nextVal,
    }));
    if (supabaseStaff) void setStateEnabledInSupabase(uf, nextVal);
  };

  const handleSetAllStates = (enabled: boolean) => {
    setEnabledStates(Object.fromEntries(BRAZIL_STATES.map((s) => [s.uf, enabled])));
    if (supabaseStaff) void setAllStatesEnabledInSupabase(enabled);
    setNotice(
      enabled
        ? 'Todos os 27 estados foram marcados como ativos.'
        : 'Todos os estados foram desmarcados.',
    );
  };

  const activeBrazilStates = useMemo(
    () => BRAZIL_STATES.filter((st) => enabledStates[st.uf] !== false),
    [enabledStates],
  );

  const outbidBids = useMemo(
    () => myBids.filter((b) => b.status === 'superado'),
    [myBids],
  );

  const hottestLots = useMemo(
    () =>
      [...lots]
        .filter(
          (l) =>
            l.status === 'ativo' &&
            enabledCategories[l.category] !== false &&
            enabledStates[l.state] !== false,
        )
        .sort((a, b) => b.viewsCount + b.bids * 5 - (a.viewsCount + a.bids * 5))
        .slice(0, 4),
    [lots, enabledCategories, enabledStates],
  );

  const bestOfferTargetIds = useMemo(
    () =>
      [...lots]
        .filter(
          (l) =>
            l.status !== 'encerrado' &&
            enabledCategories[l.category] !== false &&
            enabledStates[l.state] !== false,
        )
        .sort((a, b) => a.currentPrice - b.currentPrice)
        .map((l) => l.id),
    [lots, enabledCategories, enabledStates],
  );

  const visibleSecondaryCategories = useMemo(
    () => SECONDARY_CATEGORIES.filter((c) => enabledCategories[c.id] !== false),
    [enabledCategories],
  );

  const selectedLot = useMemo(
    () => lots.find((l) => l.id === selectedLotId) ?? null,
    [lots, selectedLotId],
  );

  const favoriteLots = useMemo(
    () => lots.filter((l) => favorites.includes(l.id)),
    [lots, favorites],
  );

  const filteredLots = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    let list = lots.filter((lot) => {
      if (enabledCategories[lot.category] === false) return false;
      if (enabledStates[lot.state] === false) return false;
      if (activeTab === 'favoritos' && !favorites.includes(lot.id)) return false;
      if (activeTab === 'destaques' && !lot.featured) return false;
      if (selectedState !== 'todos' && lot.state !== selectedState) return false;
      if (activeCategory !== 'todos') {
        if (lot.category !== activeCategory && lot.modality.toLowerCase() !== activeCategory) {
          return false;
        }
      }
      if (conditionFilter !== 'todas' && lot.condition !== conditionFilter) return false;
      if (sortFilter === 'um-real' && (lot.currentPrice > 1 || lot.status === 'encerrado')) return false;
      if (sortFilter === 'ativo' && lot.status !== 'ativo') return false;
      if (sortFilter === 'breve' && lot.status !== 'breve') return false;
      if (sortFilter === 'encerrado' && lot.status !== 'encerrado') return false;
      if (normalizedQuery) {
        const haystack = `${lot.title} ${lot.city} ${lot.state} ${lot.modality} ${lot.category} ${lot.code} ${CONDITION_LABELS[lot.condition]}`.toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }
      return true;
    });
    if (sortFilter === 'menor-preco') {
      list = [...list].sort((a, b) => a.currentPrice - b.currentPrice);
    }
    return list;
  }, [
    lots,
    activeCategory,
    activeTab,
    conditionFilter,
    enabledCategories,
    enabledStates,
    favorites,
    query,
    selectedState,
    sortFilter,
  ]);

  const scrollToLots = () => {
    document.getElementById('lista-leiloes')?.scrollIntoView({behavior: 'smooth'});
  };

  if (overlayPage === 'legend') {
    return (
      <>
        <GuarionLegendView
          onBack={() => setOverlayPage('none')}
          onExploreLots={() => {
            setOverlayPage('none');
            setActiveTab('inicio');
            window.setTimeout(scrollToLots, 80);
          }}
          onOpenTelegram={handleOpenTelegram}
        />
        {notice && (
          <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
            {notice}
          </div>
        )}
      </>
    );
  }

  if (overlayPage === 'info') {
    return (
      <>
        <InfoHubView
          initialTab={infoHubTab}
          lots={lots}
          remindedIds={remindedIds}
          darkMode={darkMode}
          largeText={largeText}
          liteMode={liteMode}
          supportContact={supportContact}
          onToggleRemind={toggleRemind}
          onToggleDarkMode={() => setDarkMode((prev) => !prev)}
          onToggleLargeText={() => setLargeText((prev) => !prev)}
          onToggleLiteMode={() => setLiteMode((prev) => !prev)}
          onOpenLot={openLot}
          onOpenTelegram={handleOpenTelegram}
          onBack={() => setOverlayPage('none')}
          onNotify={setNotice}
        />
        {notice && (
          <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
            {notice}
          </div>
        )}
      </>
    );
  }

  if (overlayPage === 'admin') {
    const authenticatedStaff =
      supabaseStaff ??
      (staffSessionId && directorAccount && staffSessionId === directorAccount.id
        ? directorAccount
        : staffSessionId
          ? staffMembers.find((m) => m.id === staffSessionId && m.active) ?? null
          : null);

    if (!authenticatedStaff) {
      return (
        <>
          <AdminLoginGate
            directorAccount={directorAccount}
            operators={staffMembers}
            onSetupDirector={(director) => {
              setDirectorAccount(director);
              setNotice('Conta do Diretor Geral configurada com sucesso!');
            }}
            onAuthenticated={(staff, fromSupabase) => {
              if (fromSupabase) {
                setSupabaseStaff(staff);
              }
              setStaffSessionId(staff.id);
              setNotice(`Bem-vindo, ${staff.name}!`);
            }}
            onBack={() => setOverlayPage('none')}
          />
          {notice && (
            <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
              {notice}
            </div>
          )}
        </>
      );
    }

    return (
      <>
        <AdminPanelView
          currentStaff={authenticatedStaff}
          lots={lots}
          nowMs={nowMs}
          enabledCategories={enabledCategories}
          enabledStates={enabledStates}
          sellRequests={sellRequests}
          telegramUrl={telegramUrl}
          supportContact={supportContact}
          checkedIds={checkedIds}
          staffMembers={staffMembers}
          onLogoutStaff={() => {
            if (supabaseStaff) {
              setSupabaseStaff(null);
              void getSupabaseClient()?.auth.signOut();
            }
            setStaffSessionId(null);
            setNotice('Sessão da Central de Controle encerrada.');
          }}
          onAddStaff={(member) => setStaffMembers((prev) => [member, ...prev])}
          onUpdateStaff={(updated) =>
            setStaffMembers((prev) =>
              prev.map((m) => (m.id === updated.id ? updated : m)),
            )
          }
          onDeleteStaff={(id) => {
            setStaffMembers((prev) => prev.filter((m) => m.id !== id));
            if (staffSessionId === id) setStaffSessionId(null);
          }}
          onToggleCategory={handleToggleCategory}
          onToggleState={handleToggleState}
          onSetAllStates={handleSetAllStates}
          onUpdateSellRequestStatus={(id, status) => {
            setSellRequests((prev) =>
              prev.map((r) => (r.id === id ? {...r, status} : r)),
            );
            if (supabaseStaff) void updateSellRequestStatusInSupabase(id, status);
          }}
          onDeleteSellRequest={(id) => {
            setSellRequests((prev) => prev.filter((r) => r.id !== id));
            if (supabaseStaff) void deleteSellRequestInSupabase(id);
            setNotice('Solicitação de venda removida.');
          }}
          onSaveSettings={(tg, sup) => {
            setTelegramUrl(tg);
            setSupportContact(sup);
            if (supabaseStaff) void saveSettingsInSupabase(tg, sup);
          }}
          onSaveLot={handleSaveLot}
          onDeleteLot={handleDeleteLot}
          onCloseLot={handleCloseLot}
          onRepublishLot={handleRepublishLot}
          onConfirmPayment={handleConfirmPayment}
          onTriggerRelance={handleTriggerRelance}
          onToggleCheck={toggleCheck}
          onBack={() => setOverlayPage('none')}
          onNotify={setNotice}
        />
        {notice && (
          <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
            {notice}
          </div>
        )}
      </>
    );
  }

  if (selectedLot) {
    return (
      <>
        <LotDetailView
          lot={selectedLot}
          elapsed={elapsed}
          nowMs={nowMs}
          isFavorite={favorites.includes(selectedLot.id)}
          supportContact={supportContact}
          onBack={() => setSelectedLotId(null)}
          onToggleFavorite={toggleFavorite}
          onPlaceBid={handlePlaceBid}
          onNotify={setNotice}
        />
        {notice && (
          <div role="status" className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
            {notice}
          </div>
        )}
      </>
    );
  }

  const featuredPair = lots
    .filter(
      (l) =>
        l.status !== 'encerrado' &&
        enabledCategories[l.category] !== false &&
        enabledStates[l.state] !== false,
    )
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-[#f3f5f7] text-[#17202e] pb-20 md:pb-10">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e2e7ef]">
        <div className="max-w-5xl mx-auto h-full px-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#008744] to-[#0b3b8c] text-white text-xs font-extrabold flex items-center justify-center">
              AJ
            </span>
            <span className="text-[17px] font-extrabold tracking-tight text-[#0b3b8c]">
              Arremate<span className="text-[#008744]">Já</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-[#5a6577]">
            <button type="button" onClick={resetFilters} className={`cursor-pointer hover:text-[#008744] ${activeTab === 'inicio' ? 'text-[#008744] font-semibold' : ''}`}>
              Início
            </button>
            <button type="button" onClick={() => openInfoHub('agenda')} className="cursor-pointer hover:text-[#008744]">
              Agenda
            </button>
            <button type="button" onClick={() => openInfoHub('faq')} className="cursor-pointer hover:text-[#008744]">
              Ajuda
            </button>
            <button type="button" onClick={() => setActiveTab('conta')} className={`cursor-pointer hover:text-[#008744] ${activeTab === 'conta' ? 'text-[#008744] font-semibold' : ''}`}>
              {previewUser ? previewUser.name.split(' ')[0] : 'Entrar'}
            </button>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label="Alternar modo escuro"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[#f3f5f7] text-[#0b3b8c] cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4 text-[#f4b400]" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setOverlayPage('legend')}
              aria-label="Abrir A Lenda de Guarion"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[#fff6d6] border border-[#f4b400] shadow-sm cursor-pointer shrink-0"
            >
              <AuraraCreatureSVG compact className="w-8 h-8" />
            </button>

            <label className="relative flex items-center text-xs font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#008744] absolute left-2 pointer-events-none" />
              <select
                aria-label="Selecionar estado do Brasil"
                value={selectedState}
                onChange={(e) => handleStateChange(e.target.value)}
                className="h-9 max-w-[106px] sm:max-w-[126px] pl-6 pr-1.5 rounded-lg bg-[#f3f5f7] text-xs font-semibold border border-transparent focus:border-[#008744] focus:outline-none cursor-pointer"
              >
                <option value="todos">
                  {activeBrazilStates.length === BRAZIL_STATES.length
                    ? '27 UF'
                    : `${activeBrazilStates.length} UF`}
                </option>
                {activeBrazilStates.map((st) => (
                  <option key={st.uf} value={st.uf}>
                    {st.uf} — {st.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-3 space-y-4">
        {/* Search Bar */}
        {activeTab !== 'conta' && (
          <section aria-label="Busca de leilões">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                scrollToLots();
              }}
              className="flex items-center bg-white rounded-full border-2 border-[#008744] p-1 pl-4 shadow-[0_2px_10px_rgba(0,135,68,0.08)]"
            >
              <Search className="w-4 h-4 text-[#5a6577] shrink-0 mr-2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar pedras, artesanato, moedas, imóveis, veículos..."
                className="w-full min-w-0 bg-transparent text-sm placeholder:text-[#7c8799] focus:outline-none"
              />
              {query && (
                <button type="button" aria-label="Limpar busca" onClick={() => setQuery('')} className="w-8 h-8 flex items-center justify-center text-[#5a6577] shrink-0 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              )}
              <button type="submit" className="h-9 px-5 rounded-full bg-[#008744] hover:bg-[#006633] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer">
                Buscar
              </button>
            </form>
          </section>
        )}

        {/* #10 Outbid Alert Banner */}
        {outbidBids.length > 0 && activeTab !== 'conta' && (
          <section className="bg-[#fef3f2] border border-[#fecdca] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-[#b42318]">
            <span className="font-bold">
              Seu lance foi superado em {outbidBids.length} lote(s)!
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('conta')}
              className="font-extrabold underline cursor-pointer shrink-0"
            >
              Cobrir agora
            </button>
          </section>
        )}

        {/* Account / Meus Lances / Admin Entry */}
        {activeTab === 'conta' ? (
          <AuthAccountView
            user={previewUser}
            lots={lots}
            nowMs={nowMs}
            favoriteLots={favoriteLots}
            myBids={myBids}
            enabledStates={enabledStates}
            supportContact={supportContact}
            sellRequests={sellRequests}
            darkMode={darkMode}
            largeText={largeText}
            onLogin={setPreviewUser}
            onLogout={() => setPreviewUser(null)}
            onOpenLot={openLot}
            onSubmitSellRequest={(req) => {
              setSellRequests((prev) => [req, ...prev]);
              void insertSellRequestInSupabase(req);
            }}
            onRepublishLot={handleRepublishLot}
            onOpenTelegram={handleOpenTelegram}
            onOpenLegend={() => setOverlayPage('legend')}
            onOpenInfoHub={openInfoHub}
            onOpenAdmin={() => setOverlayPage('admin')}
            onToggleDarkMode={() => setDarkMode((prev) => !prev)}
            onToggleLargeText={() => setLargeText((prev) => !prev)}
            onNotify={setNotice}
          />
        ) : (
          <>
            {/* Two-tier Category Grid */}
            <section className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {PRIMARY_SHORTCUTS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeCategory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab('inicio');
                        setActiveCategory(isActive ? 'todos' : item.id);
                        scrollToLots();
                      }}
                      className={`flex flex-col items-center justify-center min-h-[64px] rounded-xl active:scale-95 cursor-pointer ${isActive ? 'ring-2 ring-[#f4b400] bg-[#fff6d6]/50' : ''}`}
                    >
                      <span className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.tone} text-white flex items-center justify-center shadow-sm mb-1.5`}>
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-[11px] font-semibold whitespace-nowrap">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-[#eef1f5]">
                {visibleSecondaryCategories.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeCategory === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab('inicio');
                        setActiveCategory(isActive ? 'todos' : item.id);
                        scrollToLots();
                      }}
                      className={`flex flex-col items-center justify-center min-w-[66px] py-1.5 px-1 rounded-xl cursor-pointer shrink-0 ${isActive ? 'bg-[#e6f5ed] text-[#006633]' : 'text-[#394558] hover:bg-[#f3f5f7]'}`}
                    >
                      <span className="w-9 h-9 rounded-full bg-[#f3f5f7] flex items-center justify-center mb-1">
                        <Icon className="w-[18px] h-[18px] text-[#0b3b8c]" />
                      </span>
                      <span className="text-[11px] font-medium whitespace-nowrap">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Personalized State Greeting by Guarion */}
            {stateGreeting && (
              <section className="bg-[#fff9e6] border border-[#f4b400] rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-8 shrink-0">
                    <AuraraCreatureSVG compact className="w-full h-full" />
                  </div>
                  <p className="text-xs leading-snug">
                    <strong className="text-[#0b3b8c]">Guarion saúda {stateGreeting.name}!</strong>{' '}
                    {stateGreeting.count > 0
                      ? `Encontramos ${stateGreeting.count} lote(s) abertos em ${stateGreeting.uf}.`
                      : `Sem lotes abertos em ${stateGreeting.uf} agora — acompanhe a Agenda.`}
                  </p>
                </div>
                <button type="button" onClick={() => handleStateChange('todos')} className="text-xs font-bold text-[#9a7200] hover:underline shrink-0 cursor-pointer">
                  Todos
                </button>
              </section>
            )}

            {/* Hero Banner with Cinematic Guarion Video */}
            {activeTab === 'inicio' && !query && activeCategory === 'todos' && (
              <section className="relative rounded-2xl overflow-hidden bg-[#050d1d] shadow-[0_6px_24px_rgba(6,26,64,0.28)] min-h-[208px] md:min-h-[268px] flex items-center justify-between">
                {liteMode ? (
                  <>
                    <SafeImage
                      src={heroBannerImg}
                      alt="Panorama urbano brasileiro ao amanhecer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#082a66]/94 via-[#0b3b8c]/78 to-[#082a66]/42" />
                  </>
                ) : (
                  <>
                    <video
                      src={`${import.meta.env.BASE_URL}assets/aistudio/Guardian_spirit_floating_in_night_1fd29ad5_15dc9280.mp4`}
                      poster={`${import.meta.env.BASE_URL}guarion.png`}
                      autoPlay
                      loop
                      muted
                      playsInline
                      preload="metadata"
                      className="absolute inset-y-0 right-0 w-[86%] sm:w-[70%] h-full object-cover object-[50%_40%]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#050d1d] via-[#050d1d]/82 via-[42%] to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050d1d]/65 via-transparent to-[#050d1d]/25 pointer-events-none" />
                  </>
                )}
                <div className="relative z-10 p-5 md:p-7 max-w-[260px] sm:max-w-md text-white flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-[#ffd54f] mb-1">Guarion · Guardião do Brasil</p>
                  <h1 className="text-xl md:text-2xl font-extrabold leading-tight [text-wrap:balance] mb-1.5">
                    Tudo começa por R$ 1,00 em todo o Brasil
                  </h1>
                  <p className="text-xs md:text-sm text-white/90 mb-3.5 leading-relaxed">
                    Novos, usados, antiguidades, <strong>pedras preciosas/brutas</strong>, <strong>artesanato</strong>, <strong>moedas de colecionador</strong> e muito mais.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={scrollToLots} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#f4b400] hover:bg-[#e0a500] text-[#17202e] text-xs md:text-sm font-bold cursor-pointer">
                      Ver oportunidades
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button type="button" onClick={() => setShowWelcomeIntro(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-bold cursor-pointer">
                      <Volume2 className="w-3.5 h-3.5" />
                      Apresentação
                    </button>
                    <button type="button" onClick={handleToggleHeroAudio} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/15 border border-white/25 text-white text-xs font-bold cursor-pointer">
                      {heroSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {heroSpeaking ? 'Parar' : 'Lenda'}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOverlayPage('legend')}
                  aria-label="Conhecer A Lenda de Guarion"
                  className={
                    liteMode
                      ? 'relative z-10 w-[120px] h-[114px] sm:w-[172px] sm:h-[164px] mr-2 sm:mr-6 shrink-0 cursor-pointer bg-transparent border-0 p-0 rounded-full'
                      : 'relative z-10 w-[120px] sm:w-[240px] self-stretch shrink-0 cursor-pointer bg-transparent border-0 p-0'
                  }
                >
                  {liteMode && <AuraraCreatureSVG flying={heroSpeaking} className="w-full h-full" />}
                </button>
              </section>
            )}

            {/* Telegram 15/30-day Launch Strip + Agenda shortcut */}
            {activeTab === 'inicio' && !query && activeCategory === 'todos' && (
              <section className="bg-white rounded-2xl px-4 py-3 shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-9 rounded-xl bg-[#fff6d6] border border-[#f4b400]/70 p-0.5 shrink-0">
                    <AuraraCreatureSVG compact className="w-full h-full" />
                  </div>
                  <div>
                    <p className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                      <Send className="w-3.5 h-3.5 text-[#0b3b8c] shrink-0" />
                      Guarion anuncia: ciclos Dia 15 e Dia 30 (00:01–23:59)
                    </p>
                    <p className="text-[11px] text-[#5a6577]">
                      Ativa automaticamente às 00:01 e encerra rigidamente às 23:59 (sem prorrogação).
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button type="button" onClick={() => openInfoHub('agenda')} className="h-9 px-3 rounded-xl bg-[#f3f5f7] text-[#0b3b8c] text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Calendar className="w-3.5 h-3.5" />
                    Agenda
                  </button>
                  <button type="button" onClick={handleOpenTelegram} className="h-9 px-4 rounded-xl bg-[#0b3b8c] text-white text-xs font-bold cursor-pointer">
                    Telegram
                  </button>
                </div>
              </section>
            )}

            {/* #12 Mais disputados do dia */}
            {activeTab === 'inicio' && !query && activeCategory === 'todos' && hottestLots.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-sm font-extrabold flex items-center gap-1.5 px-1">
                  <Flame className="w-4 h-4 text-[#f4b400]" />
                  Mais disputados do dia
                </h2>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                  {hottestLots.map((lot) => (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => openLot(lot)}
                      className="min-w-[186px] max-w-[186px] bg-white rounded-2xl p-2 shadow-[0_2px_10px_rgba(11,59,140,0.05)] flex items-center gap-2 text-left shrink-0 cursor-pointer"
                    >
                      <SafeImage src={lot.image} alt={lot.imageAlt} className="w-14 h-12 rounded-xl object-cover shrink-0 bg-[#e8eef8]" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold truncate">{lot.title}</p>
                        <p className="text-xs font-extrabold text-[#008744] tabular-nums">{formatCurrency(lot.currentPrice)}</p>
                        <p className="text-[10px] text-[#5a6577]">{lot.viewsCount} views</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Twin Highlight Cards */}
            {activeTab === 'inicio' && !query && activeCategory === 'todos' && (
              <section aria-label="Lotes em destaque" className="grid grid-cols-2 gap-3">
                {featuredPair.map((lot, idx) => (
                  <button
                    key={lot.id}
                    type="button"
                    onClick={() => openLot(lot)}
                    className="text-left bg-white rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(11,59,140,0.06)] hover:-translate-y-0.5 transition-transform cursor-pointer flex flex-col"
                  >
                    <div
                      data-lot-photo={lot.id}
                      className={`relative aspect-[4/3] w-full overflow-hidden bg-[#e8eef8] transition-all duration-500 ${
                        goldenLotId === lot.id ? 'aurara-landed-photo' : ''
                      }`}
                    >
                      <SafeImage src={lot.image} alt={lot.imageAlt} className="w-full h-full object-cover" />
                      {goldenLotId === lot.id && (
                        <div className="aurara-gold-tint">
                          <div className="aurara-gold-shimmer" />
                          <span className="absolute bottom-2 left-2 text-[10px] font-extrabold text-[#17202e] bg-[#f4b400] px-2 py-0.5 rounded-md shadow-sm">
                            Oferta Ouro
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3 flex flex-col flex-1 justify-between">
                      <div>
                        <p className="text-[11px] font-semibold text-[#0b3b8c] mb-0.5">
                          {idx === 0 ? 'Inicial R$ 1,00 · Destaque' : 'Inicial R$ 1,00 · Bancos'}
                        </p>
                        <h3 className="text-[13px] md:text-sm font-bold leading-snug line-clamp-2 mb-1.5">{lot.title}</h3>
                      </div>
                      <div>
                        <p className="text-[15px] md:text-base font-extrabold text-[#008744] tabular-nums">{formatCurrency(lot.currentPrice)}</p>
                        <p className="text-[10px] text-[#5a6577] tabular-nums">
                          Aval. {formatCurrency(lot.evaluationPrice)} · {lot.city}/{lot.state}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </section>
            )}

            {/* Main Auctions List / Grid */}
            <section id="lista-leiloes" className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-[17px] font-extrabold">
                      {activeTab === 'favoritos'
                        ? 'Seus favoritos'
                        : activeTab === 'destaques'
                          ? 'Lotes em destaque'
                          : 'Leilões disponíveis'}
                    </h2>
                    <p className="text-xs text-[#5a6577]">
                      Ciclo Dia 15 e Dia 30 · 00:01 às 23:59 (sem prorrogação) · Prazo 5h pagamento
                    </p>
                  </div>
                  <div className="flex items-center gap-0.5 p-1 bg-white rounded-xl border border-[#e2e7ef] shrink-0">
                    <button type="button" aria-label="Lista" onClick={() => setViewMode('lista')} className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${viewMode === 'lista' ? 'bg-[#e6f5ed] text-[#006633]' : 'text-[#5a6577]'}`}>
                      <List className="w-4 h-4" />
                    </button>
                    <button type="button" aria-label="Grade" onClick={() => setViewMode('grade')} className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${viewMode === 'grade' ? 'bg-[#e6f5ed] text-[#006633]' : 'text-[#5a6577]'}`}>
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* #8 "Ainda em R$ 1,00" + #3 "Já arrematados" filter tabs */}
                <div className="flex items-center gap-1 p-1 bg-white rounded-xl border border-[#e2e7ef] overflow-x-auto no-scrollbar">
                  {[
                    {id: 'todos', label: 'Todos'},
                    {id: 'um-real', label: 'Ainda em R$ 1,00'},
                    {id: 'ativo', label: 'Andamento'},
                    {id: 'breve', label: 'Em breve'},
                    {id: 'encerrado', label: 'Já arrematados'},
                    {id: 'menor-preco', label: 'Menor preço'},
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSortFilter(tab.id as SortFilter)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                        sortFilter === tab.id ? 'bg-[#0b3b8c] text-white' : 'text-[#5a6577]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Condição Filter Bar */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                <span className="text-xs font-semibold text-[#5a6577] shrink-0">Condição:</span>
                {[
                  {id: 'todas', label: 'Todas'},
                  {id: 'novo', label: 'Novos'},
                  {id: 'usado', label: 'Usados'},
                  {id: 'antiguidade', label: 'Antiguidades'},
                ].map((cond) => (
                  <button
                    key={cond.id}
                    type="button"
                    onClick={() => setConditionFilter(cond.id as ConditionFilter)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                      conditionFilter === cond.id
                        ? 'border-[#008744] bg-[#e6f5ed] text-[#006633]'
                        : 'border-[#e2e7ef] bg-white text-[#5a6577]'
                    }`}
                  >
                    {cond.label}
                  </button>
                ))}
              </div>

              {filteredLots.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center shadow-[0_2px_12px_rgba(11,59,140,0.05)]">
                  <Sparkles className="w-7 h-7 text-[#0b3b8c] mx-auto mb-2 opacity-70" />
                  <p className="text-sm font-bold mb-1">Nenhum lote nesta seleção</p>
                  <button type="button" onClick={resetFilters} className="mt-2 px-4 py-2 rounded-lg bg-[#008744] text-white text-xs font-semibold cursor-pointer">
                    Ver todos os leilões
                  </button>
                </div>
              ) : viewMode === 'grade' ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredLots.map((lot) => {
                    const isFav = favorites.includes(lot.id);
                    const remaining = getLotSecondsRemaining(lot, nowMs, elapsed);
                    const finalStretch = lot.status === 'ativo' && remaining > 0 && remaining <= 10800;
                    return (
                      <article key={lot.id} className="bg-white rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex flex-col">
                        <button
                          type="button"
                          data-lot-photo={!lot.featured && lot.status !== 'encerrado' ? lot.id : undefined}
                          onClick={() => openLot(lot)}
                          className={`relative aspect-[4/3] w-full bg-[#e8eef8] overflow-hidden cursor-pointer ${
                            goldenLotId === lot.id ? 'aurara-landed-photo' : ''
                          }`}
                        >
                          <SafeImage src={lot.image} alt={lot.imageAlt} className="w-full h-full object-cover" />
                          {lot.status === 'encerrado' && (
                            <span className="absolute bottom-2 left-2 text-[10px] font-extrabold text-white bg-[#17202e]/85 px-2 py-0.5 rounded-md">
                              Arrematado
                            </span>
                          )}
                          {goldenLotId === lot.id && (
                            <div className="aurara-gold-tint">
                              <div className="aurara-gold-shimmer" />
                              <span className="absolute bottom-2 left-2 text-[10px] font-extrabold text-[#17202e] bg-[#f4b400] px-2 py-0.5 rounded-md">
                                Oferta Ouro
                              </span>
                            </div>
                          )}
                        </button>
                        <div className="p-3 flex flex-col flex-1 justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-1">
                              <p className="text-[11px] text-[#5a6577] truncate">
                                <span className="font-semibold text-[#0b3b8c]">{CONDITION_LABELS[lot.condition]}</span>
                                <span> · {lot.state}</span>
                              </p>
                              <button type="button" aria-label="Favoritar" onClick={() => toggleFavorite(lot.id)} className="w-6 h-6 -mt-0.5 -mr-1 rounded-full flex items-center justify-center shrink-0 cursor-pointer">
                                <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-[#f4b400] text-[#c79100]' : 'text-[#8c96a6]'}`} />
                              </button>
                            </div>
                            <button type="button" onClick={() => openLot(lot)} className="text-left text-[13px] font-bold leading-snug line-clamp-2 mt-0.5 cursor-pointer hover:text-[#0b3b8c]">
                              {lot.title}
                            </button>
                          </div>
                          <div className="mt-2.5 pt-2 border-t border-[#f0f3f7]">
                            <p className="text-[15px] font-extrabold text-[#008744] tabular-nums">{formatCurrency(lot.currentPrice)}</p>
                            <p className="text-[10px] text-[#5a6577] tabular-nums">Aval. {formatCurrency(lot.evaluationPrice)}</p>
                            <div className="flex items-center justify-between text-[11px] text-[#5a6577] tabular-nums mt-0.5">
                              <span>{lot.status === 'encerrado' ? 'Ver recibo' : `${lot.bids} lances`}</span>
                              <span className={`font-semibold inline-flex items-center gap-0.5 ${finalStretch ? 'text-[#9a7200]' : 'text-[#0b3b8c]'}`}>
                                {finalStretch && (
                                  <span className="w-4 h-4 inline-block shrink-0">
                                    <AuraraCreatureSVG compact flying className="w-full h-full" />
                                  </span>
                                )}
                                {lot.status === 'encerrado' ? 'Encerrado' : formatCountdown(remaining)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredLots.map((lot) => {
                    const isFav = favorites.includes(lot.id);
                    const remaining = getLotSecondsRemaining(lot, nowMs, elapsed);
                    const finalStretch = lot.status === 'ativo' && remaining > 0 && remaining <= 10800;
                    return (
                      <article key={lot.id} className="bg-white rounded-2xl p-2.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex gap-3 items-stretch">
                        <button
                          type="button"
                          data-lot-photo={!lot.featured && lot.status !== 'encerrado' ? lot.id : undefined}
                          onClick={() => openLot(lot)}
                          className={`relative w-[116px] sm:w-[132px] aspect-[4/3] rounded-xl overflow-hidden shrink-0 bg-[#e8eef8] cursor-pointer ${
                            goldenLotId === lot.id ? 'aurara-landed-photo' : ''
                          }`}
                        >
                          <SafeImage src={lot.image} alt={lot.imageAlt} className="w-full h-full object-cover" />
                          {lot.status === 'encerrado' && (
                            <span className="absolute bottom-1.5 left-1.5 text-[9px] font-extrabold text-white bg-[#17202e]/85 px-1.5 py-0.5 rounded">
                              Arrematado
                            </span>
                          )}
                          {goldenLotId === lot.id && (
                            <div className="aurara-gold-tint">
                              <div className="aurara-gold-shimmer" />
                              <span className="absolute bottom-1.5 left-1.5 text-[9px] font-extrabold text-[#17202e] bg-[#f4b400] px-1.5 py-0.5 rounded">
                                Ouro
                              </span>
                            </div>
                          )}
                        </button>
                        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-[11px] text-[#5a6577] truncate">
                                <span className="font-semibold text-[#0b3b8c]">{lot.modality}</span>
                                <span> · </span>
                                <span className="font-semibold text-[#008744]">{CONDITION_LABELS[lot.condition]}</span>
                                <span> · {lot.city}, {lot.state}</span>
                              </p>
                              <button type="button" aria-label="Favoritar" onClick={() => toggleFavorite(lot.id)} className="w-7 h-7 -mt-1 -mr-1 rounded-full flex items-center justify-center shrink-0 cursor-pointer">
                                <Heart className={`w-4 h-4 ${isFav ? 'fill-[#f4b400] text-[#c79100]' : 'text-[#8c96a6]'}`} />
                              </button>
                            </div>
                            <button type="button" onClick={() => openLot(lot)} className="text-left text-[13px] sm:text-sm font-bold leading-snug line-clamp-2 mt-0.5 cursor-pointer hover:text-[#0b3b8c]">
                              {lot.title}
                            </button>
                          </div>
                          <div className="mt-2 pt-1.5 border-t border-[#f0f3f7] flex items-end justify-between gap-2">
                            <div>
                              <p className="text-[10px] text-[#5a6577] leading-none mb-0.5 tabular-nums">
                                Aval. {formatCurrency(lot.evaluationPrice)}
                              </p>
                              <p className="text-[16px] font-extrabold text-[#008744] tabular-nums leading-tight">
                                {formatCurrency(lot.currentPrice)}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[11px] text-[#5a6577] tabular-nums">
                                {lot.status === 'encerrado'
                                  ? lot.needsRepublish
                                    ? 'Republicar Dia 15/30'
                                    : lot.paymentStatus === 'pendente'
                                      ? 'Prazo pag. 5h'
                                      : 'Ver comprovante'
                                  : lot.isRelance
                                    ? 'Relance 50%'
                                    : `${getCycleDayLabel(lot.releaseDay, lot.scheduledDate)}`}
                              </p>
                              <p className={`inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums ${finalStretch ? 'text-[#9a7200]' : 'text-[#0b3b8c]'}`}>
                                {finalStretch ? (
                                  <span className="w-4 h-4 inline-block shrink-0">
                                    <AuraraCreatureSVG compact flying className="w-full h-full" />
                                  </span>
                                ) : (
                                  <Clock className="w-3 h-3" />
                                )}
                                {lot.status === 'encerrado'
                                  ? 'Encerrado'
                                  : lot.status === 'breve'
                                    ? `Inicia em ${formatCountdown(remaining)}`
                                    : finalStretch
                                      ? `Reta final · ${formatCountdown(remaining)}`
                                      : formatCountdown(remaining)}
                              </p>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* #16 Social Proof Honest Spaces & #17 Anti-Fraud Strip */}
            {activeTab === 'inicio' && !query && (
              <section className="space-y-3 pt-2">
                <div className="bg-[#fff9e6] border border-[#f4b400] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-[#9a7200] shrink-0 mt-0.5" />
                    <p className="text-xs text-[#17202e] leading-relaxed">
                      <strong>Aviso contra golpes:</strong> o ArremateJá nunca pede Pix fora dos canais oficiais. Suporte: <strong>{supportContact}</strong>
                    </p>
                  </div>
                  <button type="button" onClick={() => openInfoHub('faq')} className="text-xs font-extrabold text-[#0b3b8c] underline shrink-0 cursor-pointer">
                    Ver FAQ & LGPD
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SOCIAL_PROOF_SLOTS.map((slot) => (
                    <div key={slot.id} className="bg-white rounded-2xl p-3.5 border border-dashed border-[#c8d3e3]">
                      <p className="text-[11px] font-extrabold text-[#0b3b8c]">{slot.label}</p>
                      <p className="text-[11px] text-[#5a6577] leading-snug mt-0.5">{slot.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Footer with links to Legend, FAQ/LGPD, Adjustments, and Admin Panel */}
      <footer className="max-w-5xl mx-auto px-4 pt-6 pb-24 md:pb-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-semibold text-[#0b3b8c]">
        <button type="button" onClick={() => setOverlayPage('legend')} className="inline-flex items-center gap-1.5 cursor-pointer hover:text-[#008744]">
          <span className="w-5 h-5 inline-block shrink-0">
            <AuraraCreatureSVG compact className="w-full h-full" />
          </span>
          A Lenda de Guarion
        </button>
        <button type="button" onClick={() => openInfoHub('faq')} className="cursor-pointer hover:text-[#008744]">
          FAQ
        </button>
        <button type="button" onClick={() => openInfoHub('termos')} className="cursor-pointer hover:text-[#008744]">
          Termos & LGPD
        </button>
        <button type="button" onClick={() => openInfoHub('ajustes')} className="cursor-pointer hover:text-[#008744]">
          Ajustes / Letra maior
        </button>
        <button type="button" onClick={() => setShowWelcomeIntro(true)} className="cursor-pointer hover:text-[#008744]">
          Ouvir apresentação
        </button>
        <button type="button" onClick={() => setOverlayPage('admin')} className="inline-flex items-center gap-1 cursor-pointer text-[#5a6577] hover:text-[#0b3b8c]">
          <Lock className="w-3.5 h-3.5" />
          Acesso Restrito
        </button>
      </footer>

      {notice && (
        <div role="status" className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] bg-[#082a66] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg text-center">
          {notice}
        </div>
      )}

      {/* First-visit Guarion Welcome Presentation with natural voice */}
      <GuarionWelcomeIntro
        visible={showWelcomeIntro}
        onClose={handleCloseWelcomeIntro}
      />

      {/* Non-blocking Guarion Companion (hidden automatically in Lite Mode or during Welcome Intro) */}
      <AuraraCompanion
        targetLotIds={bestOfferTargetIds}
        active={!liteMode && !showWelcomeIntro && activeTab !== 'conta' && !selectedLotId && overlayPage === 'none'}
        audioEnabled={auraraAudioEnabled}
        firstVisit={firstVisit}
        onDismissFirstVisit={handleDismissFirstVisit}
        onLandLot={setGoldenLotId}
        onOpenLotById={(id) => {
          const found = lots.find((l) => l.id === id);
          if (found) openLot(found);
        }}
        onToggleAudio={() => setAuraraAudioEnabled((prev) => !prev)}
        onOpenLegend={() => setOverlayPage('legend')}
        onOpenTelegram={handleOpenTelegram}
        onOpenRules={() => {
          setOverlayPage('legend');
          window.setTimeout(() => {
            document.getElementById('regras-r1')?.scrollIntoView({behavior: 'smooth'});
          }, 120);
        }}
      />

      {/* Mobile Bottom Navigation */}
      <nav aria-label="Navegação principal" className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#e2e7ef] grid grid-cols-5 items-center">
        {[
          {id: 'inicio', label: 'Início', icon: Home},
          {id: 'agenda', label: 'Agenda', icon: Calendar},
          {id: 'destaques', label: 'Destaques', icon: Gavel},
          {id: 'favoritos', label: 'Favoritos', icon: Heart},
          {id: 'conta', label: 'Conta', icon: User},
        ].map((item) => {
          const Icon = item.icon;
          const isActive = item.id !== 'agenda' && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'agenda') {
                  openInfoHub('agenda');
                  return;
                }
                setActiveTab(item.id as BottomTab);
                if (item.id === 'inicio') {
                  window.scrollTo({top: 0, behavior: 'smooth'});
                } else if (item.id !== 'conta') {
                  scrollToLots();
                }
              }}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                isActive ? 'text-[#008744]' : 'text-[#5a6577]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
