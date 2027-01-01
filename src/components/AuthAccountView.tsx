import {FormEvent, useState} from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Gavel,
  Heart,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Store,
  User,
} from 'lucide-react';
import {
  AuctionLot,
  BRAZIL_STATES,
  SellRequest,
  formatCurrency,
  formatDeadlineCountdown,
  getCycleDayLabel,
  getNextUpcomingCycleDate,
} from '../data/lots';
import {AuraraCreatureSVG} from './AuraraMascot';

export interface PreviewUser {
  name: string;
  email: string;
  state: string;
  verified?: boolean;
}

export interface MyBidRecord {
  lotId: string;
  amount: number;
  maxAutoBid?: number;
  status: 'ganhando' | 'superado' | 'arrematado' | 'expirado';
  timeLabel: string;
}

interface AuthAccountViewProps {
  user: PreviewUser | null;
  lots: AuctionLot[];
  nowMs: number;
  favoriteLots: AuctionLot[];
  myBids: MyBidRecord[];
  enabledStates: Record<string, boolean>;
  supportContact: string;
  sellRequests: SellRequest[];
  darkMode: boolean;
  largeText: boolean;
  onLogin: (user: PreviewUser) => void;
  onLogout: () => void;
  onOpenLot: (lot: AuctionLot) => void;
  onSubmitSellRequest: (req: SellRequest) => void;
  onRepublishLot: (lotId: string, day: 15 | 30) => void;
  onOpenTelegram: () => void;
  onOpenLegend: () => void;
  onOpenInfoHub: (tab?: 'agenda' | 'faq' | 'termos' | 'ajustes') => void;
  onOpenAdmin: () => void;
  onToggleDarkMode: () => void;
  onToggleLargeText: () => void;
  onNotify: (msg: string) => void;
}

const SELL_CATEGORY_OPTIONS = [
  'Pedras preciosas & brutas',
  'Produtos artesanais',
  'Moedas de colecionador',
  'Antiguidades',
  'Produtos novos',
  'Produtos usados',
  'Luxo',
  'Imóveis / Terrenos',
  'Veículos / Máquinas',
  'Viagens',
  'Outros',
];

export default function AuthAccountView({
  user,
  lots,
  nowMs,
  favoriteLots,
  myBids,
  enabledStates,
  supportContact,
  sellRequests,
  darkMode,
  largeText,
  onLogin,
  onLogout,
  onOpenLot,
  onSubmitSellRequest,
  onRepublishLot,
  onOpenTelegram,
  onOpenLegend,
  onOpenInfoHub,
  onOpenAdmin,
  onToggleDarkMode,
  onToggleLargeText,
  onNotify,
}: AuthAccountViewProps) {
  const activeStates = BRAZIL_STATES.filter((st) => enabledStates[st.uf] !== false);
  const defaultStateUf = activeStates[0]?.uf ?? 'SP';

  const [mode, setMode] = useState<'entrar' | 'cadastrar'>('entrar');
  const [subTab, setSubTab] = useState<'lances' | 'vender' | 'favoritos'>('lances');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [stateUf, setStateUf] = useState(defaultStateUf);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Contact-before-selling request form
  const [sellPhone, setSellPhone] = useState('');
  const [sellState, setSellState] = useState(defaultStateUf);
  const [sellCategory, setSellCategory] = useState(SELL_CATEGORY_OPTIONS[0]);
  const [sellDescription, setSellDescription] = useState('');
  const [copiedMsg, setCopiedMsg] = useState(false);

  const nextCycle = getNextUpcomingCycleDate(new Date(nowMs));
  const mySellerLots = user ? lots.filter((l) => l.ownerId === user.email) : [];
  const mySellRequests = user
    ? sellRequests.filter((r) => r.userEmail === user.email)
    : [];

  const handleCreateSellRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (sellPhone.trim().length < 8) {
      onNotify('Informe seu WhatsApp ou telefone para nossa equipe retornar.');
      return;
    }
    if (sellDescription.trim().length < 10) {
      onNotify('Descreva rapidamente o item que deseja vender.');
      return;
    }
    const req: SellRequest = {
      id: `sell-${Date.now()}`,
      userName: user.name,
      userEmail: user.email,
      phone: sellPhone.trim(),
      state: sellState,
      categoryLabel: sellCategory,
      description: sellDescription.trim(),
      status: 'pendente',
      createdAt: new Date().toISOString(),
    };
    onSubmitSellRequest(req);
    setSellPhone('');
    setSellDescription('');
    onNotify('Solicitação enviada! Nossa equipe entrará em contato antes de publicar.');
  };

  const buildReadyContactMessage = () => {
    const who = user ? `${user.name} (${user.email})` : 'Cliente ArremateJá';
    return `Olá, equipe ArremateJá! Quero vender um item na plataforma.\nCliente: ${who}\nEstado: ${sellState}\nCategoria: ${sellCategory}\nTelefone/WhatsApp: ${sellPhone || '(informar)'}\nDescrição: ${sellDescription || '(descrever item, fotos e vídeos disponíveis)'}`;
  };

  const handleCopySellMessage = async () => {
    try {
      await navigator.clipboard?.writeText(buildReadyContactMessage());
      setCopiedMsg(true);
      onNotify('Mensagem copiada! Envie para o nosso contato oficial.');
      window.setTimeout(() => setCopiedMsg(false), 2200);
    } catch {
      onNotify('Não foi possível copiar automaticamente.');
    }
  };

  const getOfficialContactHref = () => {
    const clean = supportContact.trim();
    if (clean.includes('@')) {
      return `mailto:${clean}?subject=${encodeURIComponent('Quero vender no ArremateJá')}&body=${encodeURIComponent(buildReadyContactMessage())}`;
    }
    const digits = clean.replace(/\D/g, '');
    if (digits.length >= 10) {
      return `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}?text=${encodeURIComponent(buildReadyContactMessage())}`;
    }
    return '';
  };
  const officialHref = getOfficialContactHref();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim().includes('@')) {
      setError('Digite um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (mode === 'cadastrar' && name.trim().length < 2) {
      setError('Digite seu nome completo para criar a conta.');
      return;
    }
    const displayName =
      mode === 'cadastrar'
        ? name.trim()
        : email.split('@')[0].replace(/[._-]/g, ' ');
    onLogin({
      name: displayName,
      email: email.trim().toLowerCase(),
      state: stateUf,
      verified: false,
    });
    onNotify(
      mode === 'cadastrar'
        ? 'Conta criada! Você já pode comprar e vender no ArremateJá.'
        : 'Sessão iniciada como Comprador & Vendedor!',
    );
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {user ? (
        <>
          <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.06)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#008744] to-[#0b3b8c] text-white text-xl font-extrabold flex items-center justify-center shrink-0">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#17202e] capitalize">{user.name}</h2>
                <p className="text-xs text-[#5a6577]">{user.email}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0b3b8c]">
                    <MapPin className="w-3.5 h-3.5 text-[#008744]" />
                    {user.state}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-[#e6f5ed] text-[#006633] text-[10px] font-extrabold">
                    Comprador & Vendedor
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onNotify('Você saiu da conta.');
              }}
              className="h-10 px-4 rounded-xl border border-[#e2e7ef] text-xs font-bold text-[#5a6577] hover:bg-[#f3f5f7] inline-flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-center"
            >
              <LogOut className="w-4 h-4" />
              Sair
            </button>
          </section>

          {/* Unified Buyer & Seller Panel */}
          <section className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] space-y-3">
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#f3f5f7] rounded-xl">
              <button
                type="button"
                onClick={() => setSubTab('lances')}
                className={`h-9 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  subTab === 'lances' ? 'bg-white text-[#0b3b8c] shadow-sm' : 'text-[#5a6577]'
                }`}
              >
                <Gavel className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Comprar ({myBids.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('vender')}
                className={`h-9 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  subTab === 'vender' ? 'bg-white text-[#008744] shadow-sm' : 'text-[#5a6577]'
                }`}
              >
                <Store className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Vender ({mySellRequests.length + mySellerLots.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSubTab('favoritos')}
                className={`h-9 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  subTab === 'favoritos' ? 'bg-white text-[#0b3b8c] shadow-sm' : 'text-[#5a6577]'
                }`}
              >
                <Heart className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Favoritos ({favoriteLots.length})</span>
              </button>
            </div>

            {subTab === 'lances' && (
              myBids.length === 0 ? (
                <p className="text-xs text-[#5a6577] py-4 text-center">
                  Você ainda não deu lances. Todo comprador também pode vender clicando na aba <strong>Vender</strong>!
                </p>
              ) : (
                <div className="divide-y divide-[#eef1f5]">
                  {myBids.map((bid) => {
                    const lot = lots.find((l) => l.id === bid.lotId);
                    if (!lot) return null;
                    const awaitingPay =
                      bid.status === 'arrematado' && lot.paymentStatus === 'pendente';
                    return (
                      <div
                        key={bid.lotId}
                        className="py-3 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#17202e] truncate">{lot.title}</p>
                          <p className="text-[11px] text-[#5a6577]">
                            Seu lance: {formatCurrency(bid.amount)}
                            {bid.maxAutoBid ? ` · Teto: ${formatCurrency(bid.maxAutoBid)}` : ''}
                          </p>
                          <p
                            className={`text-[11px] font-extrabold mt-0.5 ${
                              bid.status === 'ganhando'
                                ? 'text-[#008744]'
                                : bid.status === 'superado' || bid.status === 'expirado'
                                  ? 'text-[#b42318]'
                                  : 'text-[#0b3b8c]'
                            }`}
                          >
                            {bid.status === 'ganhando'
                              ? 'Ganhando'
                              : bid.status === 'superado'
                                ? 'Superado — cubra até 23:59'
                                : bid.status === 'expirado'
                                  ? 'Prazo 5h expirado (foi para relance 50%)'
                                  : lot.paymentStatus === 'pago'
                                    ? 'Arrematado · Pago'
                                    : 'Arrematado · Aguardando pagamento (5h)'}
                          </p>
                          {awaitingPay && (
                            <p className="text-[10px] font-bold text-[#9a7200] tabular-nums mt-0.5">
                              Pague em até: {formatDeadlineCountdown(lot.paymentDeadlineAt, nowMs)}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenLot(lot)}
                          className="h-8 px-3 rounded-lg bg-[#0b3b8c] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {bid.status === 'arrematado' ? (
                            <>
                              <Receipt className="w-3 h-3" />
                              Comprovante
                            </>
                          ) : bid.status === 'superado' ? (
                            'Cobrir agora'
                          ) : (
                            'Abrir'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {subTab === 'vender' && (
              <div className="space-y-3">
                <div className="bg-[#fff9e6] border border-[#f4b400] rounded-xl p-3 text-[11px] text-[#17202e] leading-relaxed">
                  <strong>Para vender, fale primeiro com nossa equipe:</strong> mesmo sendo comprador cadastrado, não é publicação direta. Envie seu interesse abaixo para analisarmos seu item (novos, usados, antiguidades, pedras preciosas/brutas, artesanato, moedas de colecionador etc.) e combinarmos a entrada no ciclo <strong>Dia 15 ou Dia 30</strong>.
                </div>

                <form
                  onSubmit={handleCreateSellRequest}
                  className="rounded-2xl border border-[#e2e7ef] bg-[#f8fafc] p-3.5 space-y-2.5"
                >
                  <p className="text-xs font-extrabold text-[#0b3b8c] inline-flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4 text-[#008744]" />
                    Solicitar contato para vender um item
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="tel"
                      value={sellPhone}
                      onChange={(e) => setSellPhone(e.target.value)}
                      placeholder="WhatsApp / telefone com DDD"
                      className="h-10 px-3 rounded-xl border border-[#e2e7ef] bg-white text-xs"
                    />
                    <select
                      value={sellState}
                      onChange={(e) => setSellState(e.target.value)}
                      className="h-10 px-3 rounded-xl border border-[#e2e7ef] bg-white text-xs"
                    >
                      {(activeStates.length > 0 ? activeStates : BRAZIL_STATES).map((st) => (
                        <option key={st.uf} value={st.uf}>
                          {st.uf} — {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <select
                    value={sellCategory}
                    onChange={(e) => setSellCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#e2e7ef] bg-white text-xs"
                  >
                    {SELL_CATEGORY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    value={sellDescription}
                    onChange={(e) => setSellDescription(e.target.value)}
                    placeholder="Conte o que deseja vender (ex.: pedra bruta de ametista, moeda antiga, peça artesanal, estado de conservação...)"
                    className="w-full p-3 rounded-xl border border-[#e2e7ef] bg-white text-xs resize-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      className="flex-1 min-w-[160px] h-10 px-4 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-xs font-extrabold cursor-pointer"
                    >
                      Enviar solicitação à equipe
                    </button>
                    <button
                      type="button"
                      onClick={handleCopySellMessage}
                      className="h-10 px-3 rounded-xl border border-[#e2e7ef] bg-white text-[#0b3b8c] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedMsg ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedMsg ? 'Copiada!' : 'Copiar mensagem'}
                    </button>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5a6577]">
                    <span>
                      Contato oficial: <strong className="text-[#0b3b8c]">{supportContact}</strong>
                    </span>
                    {officialHref && (
                      <a
                        href={officialHref}
                        target={officialHref.startsWith('http') ? '_blank' : undefined}
                        rel="noreferrer"
                        className="font-extrabold text-[#008744] underline"
                      >
                        Falar diretamente agora
                      </a>
                    )}
                  </div>
                </form>

                {mySellRequests.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-extrabold text-[#17202e]">
                      Suas solicitações enviadas ({mySellRequests.length})
                    </p>
                    <div className="divide-y divide-[#eef1f5]">
                      {mySellRequests.map((req) => (
                        <div key={req.id} className="py-2.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#17202e]">
                              {req.categoryLabel} · {req.state}
                            </p>
                            <p className="text-[11px] text-[#5a6577] line-clamp-2">
                              {req.description}
                            </p>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-extrabold shrink-0 ${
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
                                ? 'Em contato'
                                : 'Aguardando'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {mySellerLots.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#eef1f5]">
                    <p className="text-xs font-extrabold text-[#17202e]">
                      Seus lotes já publicados pela equipe ({mySellerLots.length})
                    </p>
                    <div className="divide-y divide-[#eef1f5]">
                      {mySellerLots.map((lot) => (
                        <div
                          key={lot.id}
                          className="py-3 flex flex-wrap items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={lot.image}
                              alt={lot.imageAlt}
                              className="w-12 h-10 rounded-lg object-cover shrink-0 bg-[#e8eef8]"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#17202e] truncate">
                                {lot.title}
                              </p>
                              <p className="text-[11px] text-[#5a6577]">
                                {formatCurrency(lot.currentPrice)} · {lot.bids} lance(s) ·{' '}
                                {getCycleDayLabel(lot.releaseDay, lot.scheduledDate)}
                              </p>
                              {lot.needsRepublish && (
                                <p className="text-[10px] font-bold text-[#b42318] inline-flex items-center gap-1">
                                  <AlertTriangle className="w-3 h-3" />
                                  Encerrou sem lances — aviso de republicação
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {lot.needsRepublish && (
                              <button
                                type="button"
                                onClick={() => onRepublishLot(lot.id, nextCycle.day)}
                                className="h-8 px-2.5 rounded-lg bg-[#008744] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Republicar
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onOpenLot(lot)}
                              className="h-8 px-2.5 rounded-lg bg-[#f3f5f7] text-[#17202e] text-[11px] font-bold cursor-pointer"
                            >
                              Ver
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {subTab === 'favoritos' && (
              favoriteLots.length === 0 ? (
                <p className="text-xs text-[#5a6577] py-4 text-center">
                  Toque no coração de um leilão para salvar aqui.
                </p>
              ) : (
                <div className="divide-y divide-[#eef1f5]">
                  {favoriteLots.map((lot) => (
                    <button
                      key={lot.id}
                      type="button"
                      onClick={() => onOpenLot(lot)}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-[#f8fafc] rounded-lg px-1 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#17202e] truncate">{lot.title}</p>
                        <p className="text-[11px] text-[#5a6577]">
                          {lot.city}, {lot.state} · {getCycleDayLabel(lot.releaseDay, lot.scheduledDate)}
                        </p>
                      </div>
                      <p className="text-sm font-extrabold text-[#008744] tabular-nums shrink-0">
                        {formatCurrency(lot.currentPrice)}
                      </p>
                    </button>
                  ))}
                </div>
              )
            )}
          </section>
        </>
      ) : (
        <section className="max-w-md mx-auto bg-white rounded-2xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(11,59,140,0.08)] space-y-5">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#008744] to-[#0b3b8c] text-white mx-auto flex items-center justify-center mb-3">
              <User className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-extrabold text-[#0b3b8c]">
              {mode === 'entrar' ? 'Área do Cliente · Entrar' : 'Criar conta de Cliente'}
            </h2>
            <p className="text-xs text-[#5a6577] mt-1">
              Login exclusivo para <strong>compradores</strong> e interessados em vender. Operadores entram pelo <em>Acesso Restrito</em>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#f3f5f7] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('entrar');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'entrar' ? 'bg-white text-[#0b3b8c] shadow-sm' : 'text-[#5a6577]'
              }`}
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('cadastrar');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-bold cursor-pointer ${
                mode === 'cadastrar' ? 'bg-white text-[#0b3b8c] shadow-sm' : 'text-[#5a6577]'
              }`}
            >
              Criar conta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'cadastrar' && (
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome completo"
                className="w-full h-11 px-3.5 rounded-xl border border-[#e2e7ef] text-sm"
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className="w-full h-11 px-3.5 rounded-xl border border-[#e2e7ef] text-sm"
            />
            {mode === 'cadastrar' && (
              <select
                value={stateUf}
                onChange={(e) => setStateUf(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-[#e2e7ef] bg-white text-sm"
              >
                {(activeStates.length > 0 ? activeStates : BRAZIL_STATES).map((st) => (
                  <option key={st.uf} value={st.uf}>
                    {st.uf} — {st.name}
                  </option>
                ))}
              </select>
            )}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha (mínimo 6 caracteres)"
              className="w-full h-11 px-3.5 rounded-xl border border-[#e2e7ef] text-sm"
            />
            {error && (
              <p className="text-xs font-semibold text-[#b42318] bg-[#fef3f2] border border-[#fecdca] rounded-xl px-3 py-2">
                {error}
              </p>
            )}
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#008744] text-white text-sm font-extrabold cursor-pointer"
            >
              {mode === 'entrar' ? 'Entrar agora' : 'Criar minha conta'}
            </button>
          </form>

          <div className="pt-3 border-t border-[#eef1f5] flex items-center gap-2.5 text-[11px] text-[#5a6577]">
            <div className="w-10 h-9 shrink-0">
              <AuraraCreatureSVG compact className="w-full h-full" />
            </div>
            <div>
              <p className="font-bold text-[#0b3b8c] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#008744]" />
                Selo Guarion · Comprador & Vendedor
              </p>
              <p>Todo comprador pode entrar em contato para vender com nossa equipe.</p>
            </div>
          </div>
        </section>
      )}

      {/* Quick Shortcuts Card */}
      <section className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={onOpenLegend}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer border border-[#f4b400]/50"
        >
          <BookOpen className="w-4 h-4 text-[#c79100]" />
          <p className="text-xs font-extrabold text-[#0b3b8c]">A Lenda de Guarion</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenInfoHub('agenda')}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer"
        >
          <Calendar className="w-4 h-4 text-[#008744]" />
          <p className="text-xs font-extrabold text-[#17202e]">Agenda Dia 15/30</p>
        </button>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer"
        >
          <Lock className="w-4 h-4 text-[#0b3b8c]" />
          <p className="text-xs font-extrabold text-[#17202e]">Acesso Restrito · Gestão</p>
        </button>

        <button
          type="button"
          onClick={onOpenTelegram}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer"
        >
          <Send className="w-4 h-4 text-[#0b3b8c]" />
          <p className="text-xs font-extrabold text-[#17202e]">Telegram</p>
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer"
        >
          <Moon className="w-4 h-4 text-[#0b3b8c]" />
          <p className="text-xs font-extrabold text-[#17202e]">
            {darkMode ? 'Tema Claro' : 'Modo Escuro'}
          </p>
        </button>

        <button
          type="button"
          onClick={onToggleLargeText}
          className="bg-white rounded-2xl p-3.5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] text-left space-y-1 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4 text-[#008744]" />
          <p className="text-xs font-extrabold text-[#17202e]">
            {largeText ? 'Letra Normal' : 'Letra Maior'}
          </p>
        </button>
      </section>
    </div>
  );
}
