import {FormEvent, useMemo, useState} from 'react';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckSquare,
  ChevronLeft,
  Clock,
  Copy,
  Download,
  Edit3,
  Gavel,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Square,
  ToggleLeft,
  ToggleRight,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ADMIN_TOTAL_PERMISSIONS,
  AuctionLot,
  BRAZIL_STATES,
  DEFAULT_CATEGORY_AVAILABILITY,
  MOBILE_QA_CHECKLIST,
  PUBLISH_CHECKLIST,
  SellRequest,
  StaffMember,
  StaffPermissions,
  calculateRelanceStart,
  formatCurrency,
  formatDeadlineCountdown,
  formatShortBrDate,
  getCycleDateInfo,
  getCycleDayLabel,
  getNextUpcomingCycleDate,
} from '../data/lots';
import {hashPassword} from '../utils/authCrypto';
import LotMediaEditor from './LotMediaEditor';

type AdminTab =
  | 'visao'
  | 'lotes'
  | 'solicitacoes'
  | 'pagamentos'
  | 'estados'
  | 'equipe'
  | 'pacotes';

interface AdminPanelViewProps {
  currentStaff: StaffMember;
  lots: AuctionLot[];
  nowMs: number;
  enabledCategories: Record<string, boolean>;
  enabledStates: Record<string, boolean>;
  sellRequests: SellRequest[];
  telegramUrl: string;
  supportContact: string;
  checkedIds: string[];
  staffMembers: StaffMember[];
  onLogoutStaff: () => void;
  onAddStaff: (member: StaffMember) => void;
  onUpdateStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: string) => void;
  onToggleCategory: (categoryId: string) => void;
  onToggleState: (uf: string) => void;
  onSetAllStates: (enabled: boolean) => void;
  onUpdateSellRequestStatus: (id: string, status: SellRequest['status']) => void;
  onDeleteSellRequest: (id: string) => void;
  onSaveSettings: (telegramUrl: string, supportContact: string) => void;
  onSaveLot: (lot: AuctionLot, isEdit: boolean) => void;
  onDeleteLot: (lotId: string) => void;
  onCloseLot: (lotId: string) => void;
  onRepublishLot: (lotId: string, day: 15 | 30) => void;
  onConfirmPayment: (lotId: string) => void;
  onTriggerRelance: (lotId: string) => void;
  onToggleCheck: (id: string) => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

const PERMISSION_LABELS: {key: keyof StaffPermissions; label: string}[] = [
  {key: 'canCreateEditLots', label: 'Cadastrar e corrigir lotes (fotos/vídeos)'},
  {key: 'canScheduleCycles', label: 'Agendar dia útil 15/30 e republicar'},
  {key: 'canConfirmPayments', label: 'Confirmar pagamento 5h e relance 50%'},
  {key: 'canCloseLots', label: 'Encerrar lotes manualmente'},
  {key: 'canManageCategories', label: 'Gerenciar categorias e estados (27 UF)'},
  {key: 'canManageSettings', label: 'Editar links oficiais (Telegram/suporte)'},
  {key: 'canManageTeam', label: 'Gerenciar operadores (exclusivo Diretor Geral)'},
];

export default function AdminPanelView({
  currentStaff,
  lots,
  nowMs,
  enabledCategories,
  enabledStates,
  sellRequests,
  telegramUrl,
  supportContact,
  checkedIds,
  staffMembers,
  onLogoutStaff,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onToggleCategory,
  onToggleState,
  onSetAllStates,
  onUpdateSellRequestStatus,
  onDeleteSellRequest,
  onSaveSettings,
  onSaveLot,
  onDeleteLot,
  onCloseLot,
  onRepublishLot,
  onConfirmPayment,
  onTriggerRelance,
  onToggleCheck,
  onBack,
  onNotify,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>('visao');
  const [tgInput, setTgInput] = useState(telegramUrl);
  const [supInput, setSupInput] = useState(supportContact);
  const [editingLot, setEditingLot] = useState<AuctionLot | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [copiedTgText, setCopiedTgText] = useState(false);

  // Lots filters
  const [lotSearch, setLotSearch] = useState('');
  const [lotFilter, setLotFilter] = useState<
    'todos' | 'breve' | 'ativo' | 'encerrado' | 'relance' | 'republicar'
  >('todos');

  // Sell requests filter
  const [reqFilter, setReqFilter] = useState<'todos' | SellRequest['status']>('todos');

  // Team creation state
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffUser, setNewStaffUser] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Operador de lotes');
  const [newStaffPass, setNewStaffPass] = useState('');
  const [resetPassId, setResetPassId] = useState<string | null>(null);
  const [resetPassVal, setResetPassVal] = useState('');

  const isDirector = Boolean(currentStaff.isTotalAdmin);
  const perms: StaffPermissions = isDirector
    ? ADMIN_TOTAL_PERMISSIONS
    : currentStaff.permissions;

  const info15 = getCycleDateInfo(15, new Date(nowMs));
  const info30 = getCycleDateInfo(30, new Date(nowMs));
  const nextCycle = getNextUpcomingCycleDate(new Date(nowMs));

  const activeLots = lots.filter((l) => l.status === 'ativo');
  const scheduledLots = lots.filter((l) => l.status === 'breve');
  const closedLots = lots.filter((l) => l.status === 'encerrado');
  const republishLots = lots.filter((l) => l.status === 'encerrado' && l.needsRepublish);
  const pendingPaymentLots = lots.filter(
    (l) => l.status === 'encerrado' && l.bids > 0 && l.paymentStatus === 'pendente',
  );
  const paidOrExpiredLots = lots.filter(
    (l) =>
      l.status === 'encerrado' &&
      l.bids > 0 &&
      (l.paymentStatus === 'pago' || l.paymentStatus === 'expirado'),
  );
  const pendingSellRequests = sellRequests.filter((r) => r.status === 'pendente');
  const enabledStatesCount = BRAZIL_STATES.filter(
    (s) => enabledStates[s.uf] !== false,
  ).length;
  const statesPct = Math.round((enabledStatesCount / BRAZIL_STATES.length) * 100);

  const filteredLots = useMemo(() => {
    const q = lotSearch.trim().toLowerCase();
    return lots.filter((l) => {
      if (lotFilter === 'breve' && l.status !== 'breve') return false;
      if (lotFilter === 'ativo' && l.status !== 'ativo') return false;
      if (lotFilter === 'encerrado' && l.status !== 'encerrado') return false;
      if (lotFilter === 'relance' && !l.isRelance) return false;
      if (lotFilter === 'republicar' && !l.needsRepublish) return false;
      if (q) {
        const hay = `${l.code} ${l.title} ${l.city} ${l.state} ${l.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [lots, lotFilter, lotSearch]);

  const filteredRequests = useMemo(() => {
    if (reqFilter === 'todos') return sellRequests;
    return sellRequests.filter((r) => r.status === reqFilter);
  }, [sellRequests, reqFilter]);

  const totalLotsSafe = Math.max(1, lots.length);
  const pctActive = Math.round((activeLots.length / totalLotsSafe) * 100);
  const pctScheduled = Math.round((scheduledLots.length / totalLotsSafe) * 100);
  const pctClosed = Math.round((closedLots.length / totalLotsSafe) * 100);

  const handleSaveConfig = (e: FormEvent) => {
    e.preventDefault();
    if (!perms.canManageSettings) {
      onNotify('Seu perfil de operador não pode alterar links oficiais.');
      return;
    }
    onSaveSettings(tgInput.trim(), supInput.trim());
    onNotify('Canais oficiais atualizados com sucesso!');
  };

  const handleAddOperator = async (e: FormEvent) => {
    e.preventDefault();
    if (!isDirector) {
      onNotify('Apenas o Diretor Geral pode cadastrar operadores.');
      return;
    }
    const cleanUser = newStaffUser.trim().toLowerCase().replace(/\s+/g, '');
    if (newStaffName.trim().length < 2 || cleanUser.length < 3) {
      onNotify('Informe nome completo e usuário de login (mín. 3 caracteres).');
      return;
    }
    if (!newStaffEmail.includes('@')) {
      onNotify('Informe um e-mail válido.');
      return;
    }
    if (newStaffPass.length < 6) {
      onNotify('Crie uma senha inicial com pelo menos 6 caracteres.');
      return;
    }
    if (
      staffMembers.some(
        (m) =>
          m.username.toLowerCase() === cleanUser ||
          m.email.toLowerCase() === newStaffEmail.trim().toLowerCase(),
      )
    ) {
      onNotify('Já existe um operador com este usuário ou e-mail.');
      return;
    }
    const passwordHash = await hashPassword(newStaffPass);
    onAddStaff({
      id: `op-${Date.now()}`,
      name: newStaffName.trim(),
      username: cleanUser,
      email: newStaffEmail.trim().toLowerCase(),
      roleLabel: newStaffRole.trim() || 'Operador',
      passwordHash,
      isTotalAdmin: false,
      active: true,
      createdAt: new Date().toISOString(),
      permissions: {
        canCreateEditLots: true,
        canScheduleCycles: true,
        canConfirmPayments: false,
        canManageCategories: false,
        canManageSettings: false,
        canCloseLots: false,
        canManageTeam: false,
      },
    });
    setNewStaffName('');
    setNewStaffUser('');
    setNewStaffEmail('');
    setNewStaffPass('');
    onNotify(`Operador "${cleanUser}" criado com login e senha!`);
  };

  const handleConfirmResetPassword = async (member: StaffMember) => {
    if (resetPassVal.length < 6) {
      onNotify('A nova senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    const passwordHash = await hashPassword(resetPassVal);
    onUpdateStaff({...member, passwordHash});
    setResetPassId(null);
    setResetPassVal('');
    onNotify(`Senha de ${member.name} redefinida com sucesso.`);
  };

  const buildTelegramScheduleText = () => {
    const header = `📅 AGENDA ARREMATEJÁ · Próximo ciclo útil: Dia ${nextCycle.day} (${formatShortBrDate(nextCycle.date)})\n⏰ Horário fixo: 00:01 às 23:59 (sem prorrogação)\n`;
    if (!scheduledLots.length) {
      return `${header}\nNenhum lote agendado para divulgação ainda.`;
    }
    const items = scheduledLots.map(
      (l) =>
        `• ${l.code} — ${l.title}\n  ${getCycleDayLabel(l.releaseDay, l.scheduledDate)} | Inicial: ${formatCurrency(l.initialPrice)} | ${l.city}/${l.state}`,
    );
    return `${header}\n${items.join('\n\n')}`;
  };

  const handleCopyTelegramQueue = async () => {
    try {
      await navigator.clipboard?.writeText(buildTelegramScheduleText());
      setCopiedTgText(true);
      onNotify('Agenda pronta copiada para o projeto do Telegram!');
      window.setTimeout(() => setCopiedTgText(false), 2200);
    } catch {
      onNotify('Não foi possível copiar automaticamente.');
    }
  };

  const handleExportTelegramJson = () => {
    const payload = {
      generatedAt: new Date(nowMs).toISOString(),
      nextBusinessCycle: {
        day: nextCycle.day,
        date: nextCycle.date,
        opensAt: '00:01',
        closesAt: '23:59',
      },
      note: 'Arquivo isolado para integração futura com projeto separado do Telegram.',
      scheduledLots: scheduledLots.map((l) => ({
        code: l.code,
        title: l.title,
        category: l.category,
        city: l.city,
        state: l.state,
        releaseDay: l.releaseDay ?? 15,
        scheduledDate: l.scheduledDate ?? nextCycle.date,
        opensAt: l.opensAt,
        closesAt: l.closesAt,
        initialPrice: l.initialPrice,
        isRelance: Boolean(l.isRelance),
        photosCount: l.gallery?.length ?? 1,
        videosCount: l.videos?.length ?? 0,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arremateja-agenda-telegram-${nextCycle.date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    onNotify('JSON exportado para o projeto separado do Telegram!');
  };

  const navItems: {id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number}[] = [
    {id: 'visao', label: 'Visão Geral', icon: LayoutDashboard},
    {id: 'lotes', label: 'Lotes & Agenda', icon: Package, badge: scheduledLots.length},
    {id: 'solicitacoes', label: 'Solicitações', icon: MessageCircle, badge: pendingSellRequests.length || undefined},
    {
      id: 'pagamentos',
      label: '5h & Relance',
      icon: Clock,
      badge: pendingPaymentLots.length + republishLots.length || undefined,
    },
    {id: 'estados', label: 'Estados & Links', icon: MapPin},
    {id: 'equipe', label: 'Equipe & Acessos', icon: Users, badge: staffMembers.length || undefined},
    {id: 'pacotes', label: 'Pacotes & Check', icon: Download},
  ];

  const getContactHref = (req: SellRequest) => {
    const digits = req.phone.replace(/\D/g, '');
    if (digits.length >= 10) {
      const msg = `Olá ${req.userName}, recebemos sua solicitação no ArremateJá sobre "${req.categoryLabel}" (${req.state}). Vamos combinar os detalhes!`;
      return `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}?text=${encodeURIComponent(msg)}`;
    }
    return `mailto:${req.userEmail}`;
  };

  return (
    <div className="min-h-screen bg-[#eef2f7] text-[#17202e] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-[#061836] text-white sticky top-0 h-screen">
        <div className="h-16 px-5 border-b border-white/10 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#008744] to-[#1a56c4] text-white text-xs font-extrabold flex items-center justify-center shadow">
            AJ
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold leading-tight">Central de Controle</p>
            <p className="text-[10px] text-[#ffd54f] font-semibold truncate">
              {isDirector ? 'Diretor Geral · Total' : currentStaff.roleLabel}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full h-11 px-3 rounded-xl flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0b3b8c] text-white shadow-sm ring-1 ring-white/15'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      item.id === 'solicitacoes' || item.id === 'pagamentos'
                        ? 'bg-[#f4b400] text-[#17202e]'
                        : 'bg-white/15 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <div className="px-3 py-2.5 rounded-xl bg-white/8 text-[11px]">
            <p className="font-extrabold text-white truncate">{currentStaff.name}</p>
            <p className="text-white/65 truncate">@{currentStaff.username}</p>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onBack}
              className="h-9 rounded-lg bg-white/10 hover:bg-white/15 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Site
            </button>
            <button
              type="button"
              onClick={onLogoutStaff}
              className="h-9 rounded-lg bg-[#b42318]/80 hover:bg-[#b42318] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Executive Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#dde3ec] px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="lg:hidden h-9 px-2.5 rounded-xl bg-[#f3f5f7] text-[#0b3b8c] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              Site
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-[#0b3b8c] truncate">
                {navItems.find((i) => i.id === tab)?.label}
              </h1>
              <p className="text-[11px] text-[#5a6577] truncate">
                Próximo ciclo útil: <strong>Dia {nextCycle.day} ({formatShortBrDate(nextCycle.date)})</strong> · 00:01–23:59
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#e6f5ed] text-[#006633] text-[11px] font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isDirector ? 'Diretor Geral' : currentStaff.roleLabel}
            </span>
            <button
              type="button"
              onClick={onLogoutStaff}
              className="h-9 px-3 rounded-xl bg-[#fef3f2] text-[#b42318] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <nav className="lg:hidden bg-white border-b border-[#dde3ec] px-3 py-2 flex gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`h-9 px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'bg-[#0b3b8c] text-white' : 'bg-[#f3f5f7] text-[#5a6577]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 rounded-full bg-[#f4b400] text-[#17202e] text-[10px] font-extrabold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Content Area */}
        <main className="p-4 lg:p-6 max-w-6xl w-full mx-auto space-y-5 pb-14">
          {/* TAB 1: VISÃO GERAL */}
          {tab === 'visao' && (
            <div className="space-y-5">
              {/* Hero Welcome */}
              <section className="rounded-2xl bg-gradient-to-r from-[#061836] via-[#0b3b8c] to-[#006633] p-5 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold text-[#ffd54f] uppercase tracking-wider">
                    Bem-vindo, {currentStaff.name}
                  </p>
                  <h2 className="text-lg sm:text-xl font-extrabold">
                    Operação sincronizada · Dias úteis 15 e 30
                  </h2>
                  <p className="text-xs text-white/85 max-w-xl leading-relaxed">
                    Publicação imediata está desativada: todo novo lote entra obrigatoriamente no próximo dia útil 15 ou 30 (00:01–23:59, sem prorrogação).
                  </p>
                </div>
                {perms.canCreateEditLots && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('lotes');
                      setEditingLot(null);
                      setShowCreateForm(true);
                    }}
                    className="h-11 px-5 rounded-xl bg-[#f4b400] hover:bg-[#e0a500] text-[#17202e] text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    + Agendar novo lote (15/30)
                  </button>
                )}
              </section>

              {/* KPI Cards */}
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Agendados 15/30',
                    value: scheduledLots.length,
                    sub: `Próximo: ${formatShortBrDate(nextCycle.date)}`,
                    accent: 'text-[#0b3b8c]',
                    bg: 'bg-[#e8eef8]',
                    icon: Calendar,
                    go: 'lotes' as AdminTab,
                  },
                  {
                    label: 'Em andamento',
                    value: activeLots.length,
                    sub: 'Encerra às 23:59',
                    accent: 'text-[#008744]',
                    bg: 'bg-[#e6f5ed]',
                    icon: TrendingUp,
                    go: 'lotes' as AdminTab,
                  },
                  {
                    label: 'Solicitações pendentes',
                    value: pendingSellRequests.length,
                    sub: `${sellRequests.length} no total`,
                    accent: 'text-[#9a7200]',
                    bg: 'bg-[#fff6d6]',
                    icon: MessageCircle,
                    go: 'solicitacoes' as AdminTab,
                  },
                  {
                    label: 'Prazo 5h / Republicar',
                    value: pendingPaymentLots.length + republishLots.length,
                    sub: `${republishLots.length} sem lances`,
                    accent: 'text-[#b42318]',
                    bg: 'bg-[#fef3f2]',
                    icon: Clock,
                    go: 'pagamentos' as AdminTab,
                  },
                ].map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.label}
                      type="button"
                      onClick={() => setTab(card.go)}
                      className="text-left bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] hover:border-[#0b3b8c]/35 transition-colors cursor-pointer space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#5a6577]">
                          {card.label}
                        </span>
                        <span className={`w-8 h-8 rounded-xl ${card.bg} ${card.accent} flex items-center justify-center`}>
                          <Icon className="w-4 h-4" />
                        </span>
                      </div>
                      <p className={`text-2xl font-extrabold tabular-nums ${card.accent}`}>
                        {card.value}
                      </p>
                      <p className="text-[11px] text-[#5a6577]">{card.sub}</p>
                    </button>
                  );
                })}
              </section>

              {/* Progress Bars + Cycle Cards */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-4">
                  <h3 className="text-sm font-extrabold text-[#17202e]">
                    Saúde do catálogo e cobertura nacional
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>Estados parceiros ativos</span>
                        <span className="text-[#008744]">
                          {enabledStatesCount}/27 ({statesPct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef2f7] overflow-hidden">
                        <div className="h-full bg-[#008744] rounded-full transition-all" style={{width: `${statesPct}%`}} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>Lotes agendados (em divulgação)</span>
                        <span className="text-[#0b3b8c]">{scheduledLots.length} ({pctScheduled}%)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef2f7] overflow-hidden">
                        <div className="h-full bg-[#0b3b8c] rounded-full" style={{width: `${pctScheduled}%`}} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>Lotes em andamento</span>
                        <span className="text-[#008744]">{activeLots.length} ({pctActive}%)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef2f7] overflow-hidden">
                        <div className="h-full bg-[#12a150] rounded-full" style={{width: `${pctActive}%`}} />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span>Lotes encerrados</span>
                        <span className="text-[#5a6577]">{closedLots.length} ({pctClosed}%)</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#eef2f7] overflow-hidden">
                        <div className="h-full bg-[#8c96a6] rounded-full" style={{width: `${pctClosed}%`}} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3">
                  <h3 className="text-sm font-extrabold text-[#17202e] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#0b3b8c]" />
                    Próximos ciclos úteis oficiais
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#f3f7fd] border border-[#0b3b8c]/20 p-3.5 space-y-1">
                      <p className="text-[11px] font-extrabold text-[#0b3b8c]">CICLO DIA 15</p>
                      <p className="text-lg font-extrabold text-[#17202e] tabular-nums">
                        {formatShortBrDate(info15.isoDate)}
                      </p>
                      <p className="text-[11px] text-[#5a6577] capitalize">
                        {info15.weekdayName}
                        {info15.rolledFromWeekend ? ' · ajustado do fim de semana' : ''}
                      </p>
                      <p className="text-[10px] font-bold text-[#008744]">00:01 às 23:59</p>
                    </div>
                    <div className="rounded-xl bg-[#eef8f2] border border-[#008744]/20 p-3.5 space-y-1">
                      <p className="text-[11px] font-extrabold text-[#006633]">CICLO DIA 30</p>
                      <p className="text-lg font-extrabold text-[#17202e] tabular-nums">
                        {formatShortBrDate(info30.isoDate)}
                      </p>
                      <p className="text-[11px] text-[#5a6577] capitalize">
                        {info30.weekdayName}
                        {info30.rolledFromWeekend ? ' · ajustado do fim de semana' : ''}
                      </p>
                      <p className="text-[10px] font-bold text-[#008744]">00:01 às 23:59</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#5a6577] pt-1">
                    <strong>Regra fixa:</strong> não é permitido publicar imediatamente. Todos os lotes aguardam a abertura às 00:01 do próximo dia útil 15 ou 30.
                  </p>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: LOTES & AGENDA */}
          {tab === 'lotes' && (
            <div className="space-y-4">
              {perms.canCreateEditLots ? (
                editingLot ? (
                  <LotMediaEditor
                    initialLot={editingLot}
                    mode="admin"
                    onSave={(updated, isEdit) => {
                      onSaveLot(updated, isEdit);
                      setEditingLot(null);
                    }}
                    onCancel={() => setEditingLot(null)}
                    onNotify={onNotify}
                  />
                ) : showCreateForm ? (
                  <LotMediaEditor
                    mode="admin"
                    onSave={(created, isEdit) => {
                      onSaveLot(created, isEdit);
                      setShowCreateForm(false);
                    }}
                    onCancel={() => setShowCreateForm(false)}
                    onNotify={onNotify}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(true)}
                    className="w-full h-12 rounded-2xl bg-[#008744] hover:bg-[#006633] text-white text-xs font-extrabold cursor-pointer shadow-sm"
                  >
                    + Agendar novo lote (próximo dia útil 15 ou 30 · até 12 fotos e 6 vídeos)
                  </button>
                )
              ) : (
                <div className="bg-white rounded-2xl p-4 text-xs text-[#5a6577]">
                  Seu perfil de operador não tem permissão para cadastrar ou editar lotes.
                </div>
              )}

              <section className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <h2 className="text-sm font-extrabold text-[#17202e] flex items-center gap-1.5">
                    <Gavel className="w-4 h-4 text-[#008744]" />
                    Catálogo de lotes ({filteredLots.length}/{lots.length})
                  </h2>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#8c96a6] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={lotSearch}
                      onChange={(e) => setLotSearch(e.target.value)}
                      placeholder="Buscar código, título ou UF..."
                      className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#dce3ed] text-xs"
                    />
                  </div>
                </div>

                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                  {[
                    {id: 'todos', label: 'Todos'},
                    {id: 'breve', label: `Agendados (${scheduledLots.length})`},
                    {id: 'ativo', label: `Ativos (${activeLots.length})`},
                    {id: 'encerrado', label: `Encerrados (${closedLots.length})`},
                    {id: 'relance', label: 'Relance 50%'},
                    {id: 'republicar', label: `Republicar (${republishLots.length})`},
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setLotFilter(chip.id as typeof lotFilter)}
                      className={`h-8 px-3 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer border ${
                        lotFilter === chip.id
                          ? 'bg-[#0b3b8c] text-white border-[#0b3b8c]'
                          : 'bg-[#f8fafc] text-[#5a6577] border-[#e2e7ef]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-[#eef1f5]">
                  {filteredLots.length === 0 ? (
                    <p className="text-xs text-[#5a6577] py-6 text-center">
                      Nenhum lote encontrado com este filtro.
                    </p>
                  ) : (
                    filteredLots.map((lot) => (
                      <div
                        key={lot.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <img
                            src={lot.image}
                            alt={lot.imageAlt}
                            className="w-16 h-12 rounded-xl object-cover shrink-0 bg-[#e8eef8]"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#17202e] truncate">
                              {lot.title}
                            </p>
                            <p className="text-[11px] text-[#5a6577]">
                              {lot.code} · {lot.city}/{lot.state} · {formatCurrency(lot.currentPrice)} · {lot.bids} lance(s) · {lot.gallery?.length ?? 1} foto(s) · {lot.videos?.length ?? 0} vídeo(s)
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-bold">
                              <span
                                className={`px-2 py-0.5 rounded-md ${
                                  lot.status === 'ativo'
                                    ? 'bg-[#e6f5ed] text-[#006633]'
                                    : lot.status === 'breve'
                                      ? 'bg-[#e8eef8] text-[#0b3b8c]'
                                      : 'bg-[#eef1f5] text-[#5a6577]'
                                }`}
                              >
                                {lot.status === 'ativo'
                                  ? 'Ativo'
                                  : lot.status === 'breve'
                                    ? 'Agendado'
                                    : 'Encerrado'}
                              </span>
                              <span className="text-[#0b3b8c]">
                                {getCycleDayLabel(lot.releaseDay, lot.scheduledDate)} · 00:01–23:59
                              </span>
                              {lot.isRelance && (
                                <span className="px-1.5 py-0.5 rounded bg-[#fff6d6] text-[#805b00]">
                                  Relance 50%
                                </span>
                              )}
                              {lot.needsRepublish && (
                                <span className="px-1.5 py-0.5 rounded bg-[#fef3f2] text-[#b42318]">
                                  Aviso de republicação
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                          {perms.canCreateEditLots && (
                            <button
                              type="button"
                              onClick={() => {
                                setShowCreateForm(false);
                                setEditingLot(lot);
                                window.scrollTo({top: 0, behavior: 'smooth'});
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#e8eef8] text-[#0b3b8c] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              Corrigir
                            </button>
                          )}
                          {lot.status === 'ativo' && perms.canCloseLots && (
                            <button
                              type="button"
                              onClick={() => onCloseLot(lot.id)}
                              className="h-8 px-2.5 rounded-lg bg-[#0b3b8c] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Encerrar
                            </button>
                          )}
                          {lot.status === 'encerrado' && lot.needsRepublish && perms.canScheduleCycles && (
                            <button
                              type="button"
                              onClick={() => onRepublishLot(lot.id, nextCycle.day)}
                              className="h-8 px-2.5 rounded-lg bg-[#008744] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Dia {nextCycle.day} útil
                            </button>
                          )}
                          {isDirector && (
                            <button
                              type="button"
                              title="Excluir lote"
                              onClick={() => onDeleteLot(lot.id)}
                              className="w-8 h-8 rounded-lg bg-[#fef3f2] text-[#b42318] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: SOLICITAÇÕES DE VENDA */}
          {tab === 'solicitacoes' && (
            <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4 text-[#008744]" />
                    Solicitações de contato para venda ({sellRequests.length})
                  </h2>
                  <p className="text-xs text-[#5a6577]">
                    Todo cliente que quer vender envia solicitação aqui antes de o item ser agendado no próximo dia útil 15 ou 30.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['todos', 'pendente', 'contatado', 'aprovado'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setReqFilter(st)}
                      className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer border capitalize ${
                        reqFilter === st
                          ? 'bg-[#0b3b8c] text-white border-[#0b3b8c]'
                          : 'bg-[#f8fafc] text-[#5a6577] border-[#e2e7ef]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredRequests.length === 0 ? (
                <p className="text-xs text-[#5a6577] py-8 text-center">
                  Nenhuma solicitação nesta seleção.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-2xl border border-[#e2e7ef] bg-[#f8fafc] p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#17202e]">
                            {req.userName} · {req.state}
                          </p>
                          <p className="text-[11px] font-semibold text-[#0b3b8c]">
                            {req.categoryLabel}
                          </p>
                          <p className="text-[11px] text-[#5a6577]">
                            {req.phone} · {req.userEmail}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                            req.status === 'aprovado'
                              ? 'bg-[#e6f5ed] text-[#006633]'
                              : req.status === 'contatado'
                                ? 'bg-[#e8eef8] text-[#0b3b8c]'
                                : 'bg-[#fff6d6] text-[#805b00]'
                          }`}
                        >
                          {req.status === 'aprovado'
                            ? 'Aprovado'
                            : req.status === 'contatado'
                              ? 'Contatado'
                              : 'Pendente'}
                        </span>
                      </div>

                      <p className="text-xs text-[#394558] leading-relaxed bg-white rounded-xl p-2.5 border border-[#eef1f5]">
                        {req.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['pendente', 'contatado', 'aprovado'] as SellRequest['status'][]).map(
                          (st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => onUpdateSellRequestStatus(req.id, st)}
                              className={`h-7 px-2.5 rounded-lg text-[10px] font-bold cursor-pointer border capitalize ${
                                req.status === st
                                  ? 'bg-[#0b3b8c] text-white border-[#0b3b8c]'
                                  : 'bg-white text-[#5a6577] border-[#dce3ed]'
                              }`}
                            >
                              {st}
                            </button>
                          ),
                        )}
                        <a
                          href={getContactHref(req)}
                          target="_blank"
                          rel="noreferrer"
                          className="h-7 px-2.5 rounded-lg bg-[#008744] text-white text-[10px] font-bold inline-flex items-center gap-1"
                        >
                          Chamar
                        </a>
                        {isDirector && (
                          <button
                            type="button"
                            onClick={() => onDeleteSellRequest(req.id)}
                            className="h-7 w-7 rounded-lg bg-[#fef3f2] text-[#b42318] flex items-center justify-center cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 4: 5H & RELANCE */}
          {tab === 'pagamentos' && (
            <div className="space-y-4">
              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    Aguardando pagamento (prazo 5 horas)
                  </h2>
                  <p className="text-xs text-[#5a6577]">
                    Sem pagamento em até 5h, o lote vai automaticamente para o próximo dia útil 15 ou 30 em <strong>relance 50%</strong> da diferença (não volta para R$ 1,00).
                  </p>
                </div>

                {pendingPaymentLots.length === 0 ? (
                  <p className="text-xs text-[#5a6577] py-2">
                    Nenhum lote aguardando confirmação de pagamento agora.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {pendingPaymentLots.map((lot) => {
                      const calc = calculateRelanceStart(lot.initialPrice, lot.currentPrice);
                      return (
                        <div key={lot.id} className="rounded-xl border border-[#f4b400] bg-[#fffdf5] p-3.5 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-extrabold text-[#17202e]">
                                {lot.code} · {lot.title}
                              </p>
                              <p className="text-[11px] text-[#5a6577]">
                                Vencedor: <strong>{lot.winnerName ?? 'Participante'}</strong> · Valor:{' '}
                                <strong className="text-[#008744]">{formatCurrency(lot.currentPrice)}</strong>
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-[#fff6d6] text-[#805b00] text-[11px] font-extrabold tabular-nums">
                              Prazo: {formatDeadlineCountdown(lot.paymentDeadlineAt, nowMs)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#394558]">
                            Relance se não pagar: {formatCurrency(lot.initialPrice)} + 50% de {formatCurrency(calc.diff)} ={' '}
                            <strong className="text-[#0b3b8c]">{formatCurrency(calc.relanceStart)}</strong> (próximo Dia {nextCycle.day} útil · {formatShortBrDate(nextCycle.date)}).
                          </p>
                          {perms.canConfirmPayments && (
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => onConfirmPayment(lot.id)}
                                className="h-8 px-3 rounded-lg bg-[#008744] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Confirmar pagamento
                              </button>
                              <button
                                type="button"
                                onClick={() => onTriggerRelance(lot.id)}
                                className="h-8 px-3 rounded-lg bg-[#b42318] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Não pagou → Relance {formatCurrency(calc.relanceStart)}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-2.5">
                <h2 className="text-sm font-extrabold text-[#b42318] flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Sem lances · Republicar no próximo dia útil ({republishLots.length})
                </h2>
                {republishLots.length === 0 ? (
                  <p className="text-xs text-[#5a6577]">
                    Nenhum lote aguardando republicação por falta de lances.
                  </p>
                ) : (
                  <div className="divide-y divide-[#eef1f5]">
                    {republishLots.map((lot) => (
                      <div key={lot.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-[#17202e]">
                            {lot.code} · {lot.title}
                          </p>
                          <p className="text-[11px] text-[#5a6577]">
                            Encerrou sem lances · Inicial {formatCurrency(lot.initialPrice)}
                          </p>
                        </div>
                        {perms.canScheduleCycles && (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => onRepublishLot(lot.id, 15)}
                              className="h-8 px-2.5 rounded-lg bg-[#0b3b8c] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Dia 15 ({formatShortBrDate(info15.isoDate)})
                            </button>
                            <button
                              type="button"
                              onClick={() => onRepublishLot(lot.id, 30)}
                              className="h-8 px-2.5 rounded-lg bg-[#008744] text-white text-[11px] font-bold cursor-pointer"
                            >
                              Dia 30 ({formatShortBrDate(info30.isoDate)})
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {paidOrExpiredLots.length > 0 && (
                <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-2">
                  <h2 className="text-sm font-extrabold text-[#17202e]">Histórico recente</h2>
                  <div className="divide-y divide-[#eef1f5]">
                    {paidOrExpiredLots.map((lot) => (
                      <div key={lot.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold">{lot.code} · {lot.title}</span>
                        <span className={`px-2 py-0.5 rounded font-bold shrink-0 ${lot.paymentStatus === 'pago' ? 'bg-[#e6f5ed] text-[#006633]' : 'bg-[#fef3f2] text-[#b42318]'}`}>
                          {lot.paymentStatus === 'pago' ? 'Pago' : 'Expirado'}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* TAB 5: ESTADOS, CATEGORIAS & LINKS */}
          {tab === 'estados' && (
            <div className="space-y-4">
              {/* 27 UF */}
              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#008744]" />
                      Estados atendidos ({enabledStatesCount} de 27 ativos · {statesPct}%)
                    </h2>
                    <p className="text-xs text-[#5a6577]">
                      Estados desmarcados ficam ocultos no filtro público e no catálogo.
                    </p>
                  </div>
                  {perms.canManageCategories && (
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => onSetAllStates(true)} className="h-8 px-2.5 rounded-lg bg-[#e6f5ed] text-[#006633] text-[11px] font-bold cursor-pointer">
                        Marcar todos
                      </button>
                      <button type="button" onClick={() => onSetAllStates(false)} className="h-8 px-2.5 rounded-lg bg-[#fef3f2] text-[#b42318] text-[11px] font-bold cursor-pointer">
                        Desmarcar todos
                      </button>
                    </div>
                  )}
                </div>

                <div className="h-2 rounded-full bg-[#eef2f7] overflow-hidden">
                  <div className="h-full bg-[#008744] transition-all" style={{width: `${statesPct}%`}} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {BRAZIL_STATES.map((st) => {
                    const active = enabledStates[st.uf] !== false;
                    return (
                      <button
                        key={st.uf}
                        type="button"
                        disabled={!perms.canManageCategories}
                        onClick={() => onToggleState(st.uf)}
                        className={`px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-1.5 text-xs cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'border-[#008744]/40 bg-[#e6f5ed]/65 text-[#006633]'
                            : 'border-[#e2e7ef] bg-[#f8fafc] text-[#8c96a6]'
                        }`}
                      >
                        <span className="truncate">
                          <strong className="font-extrabold">{st.uf}</strong> · {st.name}
                        </span>
                        {active ? (
                          <CheckSquare className="w-4 h-4 shrink-0 text-[#008744]" />
                        ) : (
                          <Square className="w-4 h-4 shrink-0 text-[#98a2b3]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <form
                  onSubmit={handleSaveConfig}
                  className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3"
                >
                  <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                    <Send className="w-4 h-4" />
                    Canais oficiais
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Link do canal do Telegram</label>
                    <input type="url" disabled={!perms.canManageSettings} value={tgInput} onChange={(e) => setTgInput(e.target.value)} placeholder="https://t.me/seu_canal" className="w-full h-10 px-3 rounded-xl border border-[#e2e7ef] disabled:bg-[#f3f5f7] text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">WhatsApp ou E-mail oficial</label>
                    <input type="text" disabled={!perms.canManageSettings} value={supInput} onChange={(e) => setSupInput(e.target.value)} placeholder="suporte@arremateja.com.br" className="w-full h-10 px-3 rounded-xl border border-[#e2e7ef] disabled:bg-[#f3f5f7] text-xs" />
                  </div>
                  {perms.canManageSettings && (
                    <button type="submit" className="h-10 px-4 rounded-xl bg-[#008744] text-white text-xs font-bold cursor-pointer">
                      Salvar canais
                    </button>
                  )}
                </form>

                <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-dashed border-[#0b3b8c]/40 space-y-3">
                  <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                    <Send className="w-4 h-4" />
                    Exportação isolada p/ Telegram
                  </h2>
                  <p className="text-xs text-[#5a6577] leading-relaxed">
                    Mantém o bot/divulgação do Telegram separado deste site. Exporte os <strong>{scheduledLots.length}</strong> lote(s) agendados do ciclo útil em texto ou JSON (sem tokens aqui).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={handleCopyTelegramQueue} className="h-9 px-3.5 rounded-xl bg-[#0b3b8c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                      {copiedTgText ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedTgText ? 'Copiado!' : 'Copiar agenda'}
                    </button>
                    <button type="button" onClick={handleExportTelegramJson} className="h-9 px-3.5 rounded-xl bg-[#e8eef8] text-[#0b3b8c] text-xs font-bold cursor-pointer">
                      Exportar JSON
                    </button>
                  </div>
                </section>
              </div>

              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-2">
                <h2 className="text-sm font-extrabold text-[#17202e]">Categorias disponíveis</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-[#eef1f5]">
                  {DEFAULT_CATEGORY_AVAILABILITY.map((cat) => {
                    const enabled = enabledCategories[cat.id] !== false;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={!perms.canManageCategories}
                        onClick={() => onToggleCategory(cat.id)}
                        className="w-full py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-60"
                      >
                        <span className="text-xs font-bold text-[#17202e]">{cat.label}</span>
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${enabled ? 'text-[#008744]' : 'text-[#8c96a6]'}`}>
                          {enabled ? 'Liberada' : 'Oculta'}
                          {enabled ? <ToggleRight className="w-6 h-6" /> : <ToggleLeft className="w-6 h-6" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 6: EQUIPE & OPERADORES (LOGIN + SENHA) */}
          {tab === 'equipe' && (
            <div className="space-y-4">
              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-1.5">
                <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  Operadores com login e senha próprios
                </h2>
                <p className="text-xs text-[#5a6577]">
                  Somente o <strong>Diretor Geral</strong> cria operadores, define usuário/senha (salvos com hash SHA-256) e escolhe exatamente quais áreas cada um pode acessar.
                </p>
              </section>

              {isDirector ? (
                <form
                  onSubmit={handleAddOperator}
                  className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3"
                >
                  <h3 className="text-xs font-extrabold text-[#17202e] inline-flex items-center gap-1.5">
                    <UserPlus className="w-4 h-4 text-[#008744]" />
                    Criar acesso para novo Operador
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    <input type="text" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} placeholder="Nome completo" className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs" />
                    <input type="text" value={newStaffUser} onChange={(e) => setNewStaffUser(e.target.value)} placeholder="Usuário de login (ex.: operador1)" className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs" />
                    <input type="email" value={newStaffEmail} onChange={(e) => setNewStaffEmail(e.target.value)} placeholder="email@empresa.com" className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs" />
                    <input type="text" value={newStaffRole} onChange={(e) => setNewStaffRole(e.target.value)} placeholder="Cargo (ex.: Atendimento)" className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs" />
                    <input type="password" value={newStaffPass} onChange={(e) => setNewStaffPass(e.target.value)} placeholder="Senha inicial (mín. 6)" className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs" />
                    <button type="submit" className="h-10 px-4 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-xs font-extrabold cursor-pointer">
                      Criar Operador
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-white rounded-2xl p-4 text-xs text-[#5a6577]">
                  Apenas o <strong>Diretor Geral</strong> pode criar ou editar permissões de operadores.
                </div>
              )}

              <div className="space-y-3">
                {staffMembers.length === 0 ? (
                  <div className="bg-white rounded-2xl p-6 text-center text-xs text-[#5a6577] border border-[#e5eaf2]">
                    Nenhum operador cadastrado ainda. Hoje somente o <strong>Diretor Geral</strong> possui acesso à Central de Controle.
                  </div>
                ) : (
                  staffMembers.map((member) => (
                    <section key={member.id} className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-extrabold text-[#17202e]">{member.name}</p>
                          <p className="text-[11px] text-[#5a6577]">
                            {member.roleLabel} · Login: <strong>@{member.username}</strong> · {member.email}
                          </p>
                        </div>
                        {isDirector && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onUpdateStaff({...member, active: !member.active})}
                              className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer ${member.active ? 'bg-[#e6f5ed] text-[#006633]' : 'bg-[#eef1f5] text-[#5a6577]'}`}
                            >
                              {member.active ? 'Ativo' : 'Bloqueado'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetPassId(resetPassId === member.id ? null : member.id);
                                setResetPassVal('');
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#e8eef8] text-[#0b3b8c] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              Redefinir senha
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteStaff(member.id)}
                              className="w-8 h-8 rounded-lg bg-[#fef3f2] text-[#b42318] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      {resetPassId === member.id && isDirector && (
                        <div className="flex flex-wrap gap-2 p-2.5 rounded-xl bg-[#f3f7fd] border border-[#0b3b8c]/20">
                          <input
                            type="password"
                            value={resetPassVal}
                            onChange={(e) => setResetPassVal(e.target.value)}
                            placeholder="Nova senha (mín. 6)"
                            className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[#dce3ed] bg-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => void handleConfirmResetPassword(member)}
                            className="h-9 px-3.5 rounded-lg bg-[#0b3b8c] text-white text-xs font-bold cursor-pointer"
                          >
                            Salvar nova senha
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-[#eef1f5]">
                        {PERMISSION_LABELS.map((perm) => {
                          const checked = member.permissions[perm.key];
                          const locked = !isDirector || perm.key === 'canManageTeam';
                          return (
                            <button
                              key={perm.key}
                              type="button"
                              disabled={locked}
                              onClick={() =>
                                onUpdateStaff({
                                  ...member,
                                  permissions: {...member.permissions, [perm.key]: !checked},
                                })
                              }
                              className="flex items-center gap-2 py-1 text-left text-[11px] cursor-pointer disabled:opacity-60"
                            >
                              {checked ? (
                                <CheckSquare className="w-4 h-4 text-[#008744] shrink-0" />
                              ) : (
                                <Square className="w-4 h-4 text-[#8c96a6] shrink-0" />
                              )}
                              <span>{perm.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 7: PACOTES ZIP & CHECKLISTS */}
          {tab === 'pacotes' && (
            <div className="space-y-4">
              <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#0b3b8c]/20 space-y-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-[#008744]" />
                    Pacotes ZIP prontos (atualizados)
                  </h2>
                  <p className="text-xs text-[#5a6577] mt-0.5 leading-relaxed">
                    Baixe o pacote completo do site (já organizado em pastas, pronto para rodar e publicar no GitHub Pages) e o pacote separado do banco Supabase.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={`${import.meta.env.BASE_URL}downloads/arremateja-site-copilot.zip`}
                    download="arremateja-site-copilot.zip"
                    className="h-11 px-4 rounded-xl bg-[#0b3b8c] hover:bg-[#082a66] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    Baixar Site + Copilot (.zip)
                  </a>
                  <a
                    href={`${import.meta.env.BASE_URL}downloads/arremateja-supabase-ia.zip`}
                    download="arremateja-supabase-ia.zip"
                    className="h-11 px-4 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    Baixar Supabase + IA (.zip)
                  </a>
                </div>
              </section>

              {[
                {title: 'Checklist de testes no celular', items: MOBILE_QA_CHECKLIST},
                {title: 'Checklist final de publicação', items: PUBLISH_CHECKLIST},
              ].map((group) => (
                <section key={group.title} className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] border border-[#e5eaf2] space-y-2">
                  <h2 className="text-sm font-extrabold text-[#0b3b8c]">{group.title}</h2>
                  <div className="divide-y divide-[#eef1f5]">
                    {group.items.map((item) => {
                      const done = checkedIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onToggleCheck(item.id)}
                          className="w-full py-2.5 flex items-start gap-2.5 text-left cursor-pointer"
                        >
                          {done ? (
                            <CheckSquare className="w-4 h-4 text-[#008744] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-[#8c96a6] shrink-0 mt-0.5" />
                          )}
                          <span className={`text-xs leading-relaxed ${done ? 'line-through text-[#8c96a6]' : 'text-[#17202e] font-medium'}`}>
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
