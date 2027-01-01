import {useCallback, useEffect, useState} from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Film,
  Gavel,
  Heart,
  HelpCircle,
  MapPin,
  Plane,
  Receipt,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  AUCTION_RULES,
  AuctionLot,
  formatCountdown,
  formatCurrency,
  formatDeadlineCountdown,
  getCycleDayLabel,
  getLotSecondsRemaining,
} from '../data/lots';
import {AuraraCreatureSVG, GuarionCelebration} from './AuraraMascot';

type DetailTab = 'detalhes' | 'regras' | 'historico';

interface LotDetailViewProps {
  lot: AuctionLot;
  elapsed: number;
  nowMs: number;
  isFavorite: boolean;
  supportContact: string;
  onBack: () => void;
  onToggleFavorite: (id: string) => void;
  onPlaceBid: (lotId: string, amount: number, maxAutoBid?: number) => {
    ok: boolean;
    message: string;
  };
  onNotify: (message: string) => void;
}

export default function LotDetailView({
  lot,
  elapsed,
  nowMs,
  isFavorite,
  supportContact,
  onBack,
  onToggleFavorite,
  onPlaceBid,
  onNotify,
}: LotDetailViewProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<DetailTab>('detalhes');
  const [showBidSheet, setShowBidSheet] = useState(false);
  const [showHelpSheet, setShowHelpSheet] = useState(false);
  const [showShareCard, setShowShareCard] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMsg, setCelebrationMsg] = useState('');
  const [cooldown, setCooldown] = useState(false);
  const [autoBidEnabled, setAutoBidEnabled] = useState(false);
  const [bidAmountInput, setBidAmountInput] = useState('');
  const [maxAutoInput, setMaxAutoInput] = useState('');

  const remaining = getLotSecondsRemaining(lot, nowMs, elapsed);
  const isClosed = lot.status === 'encerrado';
  const isFinalStretch = lot.status === 'ativo' && remaining > 0 && remaining <= 10800;
  const nextMinBid = lot.bids === 0 ? lot.initialPrice : lot.currentPrice + lot.minIncrement;
  const totalPhotos = lot.gallery.length;
  const totalVideos = lot.videos?.length ?? 0;
  const currentPhoto = lot.gallery[photoIndex] ?? lot.gallery[0];
  const handleCelebrationDone = useCallback(() => setShowCelebration(false), []);

  useEffect(() => {
    setBidAmountInput(String(nextMinBid));
  }, [nextMinBid, lot.id]);

  const parsedBid = Math.max(nextMinBid, Number(bidAmountInput) || nextMinBid);
  const parsedMaxAuto = autoBidEnabled ? Math.max(parsedBid, Number(maxAutoInput) || parsedBid) : undefined;
  const estFee = lot.estimatedFee ?? 0;
  const estTotal = parsedBid + estFee;

  const shareText = `✨ OFERTA OURO · GUARION · ARREMATEJÁ\n${lot.title}\n💰 Atual: ${formatCurrency(lot.currentPrice)} (Inicial: ${formatCurrency(lot.initialPrice)})\n📍 ${lot.city}, ${lot.state}\nAcompanhe antes que acabe!`;
  const receiptText = `COMPROVANTE DIGITAL ARREMATEJÁ\nLote: ${lot.code}\nItem: ${lot.title}\nVencedor: ${lot.winnerName ?? 'Seu lance (prévia)'}\nValor final: ${formatCurrency(lot.currentPrice)}\nStatus: ${lot.closedAtLabel ?? 'Encerrado'}\nSuporte oficial: ${supportContact || 'Canais oficiais do site'}`;

  const handleCopyShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareText);
        setCopiedShare(true);
        onNotify('Texto pronto copiado para WhatsApp e Telegram!');
        window.setTimeout(() => setCopiedShare(false), 2200);
        return;
      }
      onNotify('Copie o resumo do cartão para compartilhar nos grupos.');
    } catch {
      onNotify('Use o menu do celular para compartilhar.');
    }
  };

  const handleCopyReceipt = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(receiptText);
        setCopiedReceipt(true);
        onNotify('Comprovante digital copiado!');
        window.setTimeout(() => setCopiedReceipt(false), 2200);
      }
    } catch {
      onNotify('Comprovante pronto para salvar em captura de tela.');
    }
  };

  const handleNativeShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({title: `${lot.title} · ArremateJá`, text: shareText});
      } else {
        await handleCopyShare();
      }
    } catch {
      // dismissed
    }
  };

  const handleConfirmBid = () => {
    if (cooldown || isClosed) return;
    setCooldown(true);
    window.setTimeout(() => setCooldown(false), 1500);

    const res = onPlaceBid(lot.id, parsedBid, parsedMaxAuto);
    if (res.ok) {
      setShowBidSheet(false);
      setCelebrationMsg(
        parsedMaxAuto
          ? `Lance e teto automático até ${formatCurrency(parsedMaxAuto)} registrados!`
          : `Lance de ${formatCurrency(parsedBid)} registrado na prévia!`,
      );
      setShowCelebration(true);
    } else {
      onNotify(res.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f7] text-[#17202e] pb-24">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e2e7ef]">
        <div className="max-w-5xl mx-auto h-full px-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar para a lista"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#17202e] hover:bg-[#f3f5f7] cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <p className="text-sm font-bold text-[#17202e] truncate">Lote {lot.code}</p>
          <button
            type="button"
            onClick={() => setShowShareCard(true)}
            aria-label="Abrir cartão para compartilhar"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#17202e] hover:bg-[#f3f5f7] cursor-pointer shrink-0"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto lg:px-4 lg:pt-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-6 items-start">
          {/* Gallery */}
          <div className="lg:col-span-7 bg-white lg:rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(11,59,140,0.06)]">
            <div className="relative aspect-[4/3] w-full bg-[#e8eef8] overflow-hidden">
              <img
                src={currentPhoto.src}
                alt={currentPhoto.alt}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {totalPhotos > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Foto anterior"
                    onClick={() =>
                      setPhotoIndex((prev) => (prev === 0 ? totalPhotos - 1 : prev - 1))
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/60 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Próxima foto"
                    onClick={() =>
                      setPhotoIndex((prev) => (prev === totalPhotos - 1 ? 0 : prev + 1))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center hover:bg-black/60 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
              <div className="absolute bottom-3 right-3 bg-black/65 text-white text-xs font-semibold px-2.5 py-1 rounded-lg tabular-nums">
                {photoIndex + 1} / {totalPhotos}
                {totalVideos > 0 ? ` · ${totalVideos} vídeo(s)` : ''}
              </div>
            </div>

            {totalPhotos > 1 && (
              <div className="flex gap-2 p-3 bg-white overflow-x-auto no-scrollbar">
                {lot.gallery.map((photo, idx) => (
                  <button
                    key={`${photo.src.slice(0, 24)}-${idx}`}
                    type="button"
                    onClick={() => setPhotoIndex(idx)}
                    className={`w-16 h-12 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer ${
                      idx === photoIndex ? 'border-[#008744]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Multiple Videos Section */}
            {lot.videos && lot.videos.length > 0 && (
              <div className="p-3 pt-2 border-t border-[#eef1f5] space-y-2 bg-white">
                <p className="text-xs font-extrabold text-[#0b3b8c] inline-flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5" />
                  Vídeos do lote ({lot.videos.length})
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {lot.videos.map((vid) => (
                    <div key={vid.id} className="rounded-xl overflow-hidden border border-[#e2e7ef] bg-[#f8fafc]">
                      <video
                        src={vid.src}
                        poster={vid.poster}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full aspect-video bg-black object-cover"
                      />
                      <p className="px-2.5 py-1.5 text-[11px] font-bold text-[#17202e] truncate">
                        {vid.title}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Summary & Countdown */}
          <div className="lg:col-span-5 space-y-3">
            <div
              className={`px-4 py-3 flex items-center justify-between text-white lg:rounded-t-2xl ${
                isClosed
                  ? 'bg-[#394558]'
                  : isFinalStretch
                    ? 'bg-gradient-to-r from-[#008744] via-[#007a3d] to-[#9a7200]'
                    : lot.status === 'ativo'
                      ? 'bg-[#008744]'
                      : 'bg-[#0b3b8c]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide">
                {isFinalStretch && (
                  <span className="w-6 h-5 shrink-0 inline-block">
                    <AuraraCreatureSVG compact flying className="w-full h-full" />
                  </span>
                )}
                {isClosed
                  ? 'Encerrado · Arrematado'
                  : isFinalStretch
                    ? 'Reta final'
                    : lot.status === 'ativo'
                      ? 'Em andamento'
                      : 'Em breve'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-extrabold tabular-nums">
                <Clock className="w-4 h-4" />
                {isClosed
                  ? lot.closedAtLabel ?? 'Concluído'
                  : `${lot.status === 'breve' ? 'Inicia em ' : 'Encerra em '}${formatCountdown(remaining)}`}
              </span>
            </div>

            <section className="bg-white px-4 pt-4 pb-5 lg:rounded-b-2xl shadow-[0_2px_12px_rgba(11,59,140,0.06)] space-y-4">
              <div>
                <p className="text-xs text-[#5a6577] mb-1">
                  <span className="font-semibold text-[#0b3b8c]">{lot.modality}</span>
                  <span> · </span>
                  <span className="font-semibold text-[#008744]">
                    {lot.condition === 'novo'
                      ? 'Novo'
                      : lot.condition === 'antiguidade'
                        ? 'Antiguidade'
                        : 'Usado'}
                  </span>
                  <span> · </span>
                  <span>{lot.code}</span>
                </p>
                <h1 className="text-lg md:text-xl font-extrabold text-[#17202e] leading-snug">
                  {lot.title}
                </h1>
                <p className="inline-flex items-center gap-1 text-xs text-[#5a6577] mt-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#008744]" />
                  {lot.address}
                </p>
              </div>

              <div className="pt-3 border-t border-[#eef1f5]">
                <p className="text-xs font-medium text-[#5a6577] mb-0.5">
                  {isClosed ? 'Valor final de arremate' : lot.bids === 0 ? 'Abre em' : 'Lance atual'}
                </p>
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <p className="text-[28px] font-extrabold text-[#008744] tabular-nums leading-none">
                    {formatCurrency(lot.currentPrice)}
                  </p>
                  {lot.marketDiscount && (
                    <span className="text-xs font-bold text-[#0b3b8c]">{lot.marketDiscount}</span>
                  )}
                </div>
                <p className="text-xs text-[#5a6577] mt-1.5 tabular-nums">
                  Valor estimado: {formatCurrency(lot.evaluationPrice)} · Inicial: {formatCurrency(lot.initialPrice)}
                </p>
                <p className="text-[11px] text-[#0b3b8c] font-semibold mt-1">
                  {getCycleDayLabel(lot.releaseDay, lot.scheduledDate)} · 00:01 às 23:59 (sem prorrogação)
                </p>
                {lot.isRelance && (
                  <p className="text-[11px] font-bold text-[#805b00] bg-[#fff6d6] rounded-lg px-2.5 py-1 mt-1.5">
                    Relance 50%: último lance não pago {formatCurrency(lot.unpaidBidAmount ?? lot.initialPrice)} → novo inicial {formatCurrency(lot.initialPrice)}
                  </p>
                )}
                {isClosed && lot.needsRepublish && (
                  <p className="text-[11px] font-bold text-[#b42318] bg-[#fef3f2] rounded-lg px-2.5 py-1 mt-1.5">
                    Encerrou sem lances — aviso de republicação para o próximo dia 15 ou 30.
                  </p>
                )}
                {isClosed && lot.bids > 0 && lot.paymentStatus === 'pendente' && (
                  <p className="text-[11px] font-bold text-[#9a7200] bg-[#fff9e6] border border-[#f4b400] rounded-lg px-2.5 py-1 mt-1.5 tabular-nums">
                    Prazo de pagamento (5h): {formatDeadlineCountdown(lot.paymentDeadlineAt, nowMs)}
                  </p>
                )}
                {lot.shippingNote && (
                  <p className="text-[11px] text-[#0b3b8c] font-semibold mt-1">
                    Entrega: {lot.shippingNote}
                  </p>
                )}
              </div>

              {/* #19 Specialized Travel Details */}
              {lot.travelInfo && (
                <div className="rounded-xl bg-[#e8eef8] p-3 space-y-1.5 text-xs">
                  <p className="font-extrabold text-[#0b3b8c] inline-flex items-center gap-1.5">
                    <Plane className="w-3.5 h-3.5" />
                    Informações da viagem
                  </p>
                  <p><strong>Origem:</strong> {lot.travelInfo.origin}</p>
                  <p><strong>Destino:</strong> {lot.travelInfo.destination}</p>
                  <p><strong>Validade:</strong> {lot.travelInfo.travelDates}</p>
                  <p><strong>Remarcação:</strong> {lot.travelInfo.rescheduleRule}</p>
                </div>
              )}

              <div className="grid grid-cols-3 divide-x divide-[#eef1f5] pt-3 border-t border-[#eef1f5] text-center">
                <div>
                  <p className="text-base font-extrabold text-[#17202e] tabular-nums">{lot.registeredCount}</p>
                  <p className="text-[11px] text-[#5a6577]">Inscritos</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-[#17202e] tabular-nums">{lot.bids}</p>
                  <p className="text-[11px] text-[#5a6577]">Lances</p>
                </div>
                <div>
                  <p className="text-base font-extrabold text-[#17202e] tabular-nums">{lot.viewsCount}</p>
                  <p className="text-[11px] text-[#5a6577]">Visualizações</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#eef1f5] text-xs">
                <div>
                  <p className="text-[#5a6577]">Incremento mínimo</p>
                  <p className="font-bold text-[#17202e] tabular-nums mt-0.5">
                    {formatCurrency(lot.minIncrement)}
                  </p>
                </div>
                <div>
                  <p className="text-[#5a6577]">Taxa / Caução estimada</p>
                  <p className="font-bold text-[#17202e] tabular-nums mt-0.5">
                    {formatCurrency(estFee)} · {formatCurrency(lot.depositAmount)}
                  </p>
                </div>
              </div>

              {/* Desktop inline action row */}
              <div className="hidden lg:flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(lot.id)}
                  className={`h-11 px-4 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                    isFavorite
                      ? 'border-[#f4b400] bg-[#fff6d6] text-[#805b00]'
                      : 'border-[#e2e7ef] bg-white text-[#17202e]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#f4b400] text-[#c79100]' : ''}`} />
                  {isFavorite ? 'Salvo' : 'Favoritar'}
                </button>
                {isClosed ? (
                  <button
                    type="button"
                    onClick={() => setShowReceipt(true)}
                    className="flex-1 h-11 rounded-xl bg-[#0b3b8c] hover:bg-[#082a66] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    Ver comprovante digital
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowBidSheet(true)}
                    className="flex-1 h-11 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Gavel className="w-4 h-4" />
                    Participar / Dar lance
                  </button>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Tabs */}
        <section className="mt-3 lg:mt-6 bg-white lg:rounded-2xl shadow-[0_2px_12px_rgba(11,59,140,0.05)] overflow-hidden">
          <div role="tablist" className="grid grid-cols-3 border-b border-[#e2e7ef]">
            {[
              {id: 'detalhes', label: 'Detalhes'},
              {id: 'regras', label: 'Regras'},
              {id: 'historico', label: `Lances (${lot.bidHistory.length})`},
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id as DetailTab)}
                  className={`h-12 text-xs sm:text-sm font-bold border-b-2 cursor-pointer whitespace-nowrap ${
                    active ? 'border-[#008744] text-[#008744]' : 'border-transparent text-[#5a6577]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === 'detalhes' && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-sm font-bold text-[#17202e] mb-2">Descrição do lote</h2>
                  <p className="text-sm text-[#394558] leading-relaxed">{lot.description}</p>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#17202e] mb-2.5">Ficha técnica</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-x-8 border-t border-b border-[#eef1f5]">
                    {lot.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="py-2.5 flex items-center justify-between gap-4 text-sm sm:border-b sm:border-[#eef1f5]"
                      >
                        <span className="text-[#5a6577]">{spec.label}</span>
                        <span className="font-semibold text-[#17202e] text-right">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'regras' && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#fff9e6] border border-[#f4b400]">
                  <div className="w-12 h-11 shrink-0">
                    <AuraraCreatureSVG compact className="w-full h-full" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#0b3b8c]">Selo de confiança Guarion</p>
                    <p className="text-[11px] text-[#5a6577] leading-snug">
                      Ciclo dia 15 e dia 30 (00:01 às 23:59, sem prorrogação), prazo de 5h para pagamento e relance com 50% da diferença.
                    </p>
                  </div>
                </div>
                {AUCTION_RULES.map((rule) => (
                  <div
                    key={rule.title}
                    className="pb-4 border-b border-[#eef1f5] last:border-b-0 last:pb-0 flex gap-3"
                  >
                    <ShieldCheck className="w-5 h-5 text-[#0b3b8c] shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-bold text-[#17202e] mb-1">{rule.title}</h3>
                      <p className="text-xs sm:text-sm text-[#5a6577] leading-relaxed">{rule.text}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'historico' && (
              <div className="space-y-3">
                <p className="text-xs text-[#5a6577] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#0b3b8c]" />
                  Histórico ao vivo nesta prévia local · Servidor multiusuário via Supabase no GitHub Pages
                </p>
                {lot.bidHistory.length === 0 ? (
                  <p className="text-xs text-[#5a6577] py-4 text-center">
                    Ainda sem lances — seja o primeiro a dar lance em R$ 1,00!
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-[#5a6577] border-b border-[#e2e7ef]">
                          <th className="py-2 font-semibold">Participante</th>
                          <th className="py-2 font-semibold">Horário</th>
                          <th className="py-2 font-semibold text-right">Valor</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f0f3f7]">
                        {lot.bidHistory.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-3 font-medium text-[#17202e]">
                              {entry.bidder}
                              {entry.leading && (
                                <span className="ml-2 text-[11px] font-bold text-[#008744]">
                                  Maior lance
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-xs text-[#5a6577] whitespace-nowrap">
                              {entry.timeLabel}
                            </td>
                            <td
                              className={`py-3 text-right font-extrabold tabular-nums whitespace-nowrap ${
                                entry.leading ? 'text-[#008744]' : 'text-[#17202e]'
                              }`}
                            >
                              {formatCurrency(entry.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Fixed Mobile Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[68px] bg-white/95 backdrop-blur-md border-t border-[#e2e7ef] px-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowHelpSheet(true)}
          className="w-14 h-12 rounded-xl flex flex-col items-center justify-center text-[#5a6577] cursor-pointer shrink-0"
        >
          <HelpCircle className="w-5 h-5" />
          <span className="text-[10px] font-semibold mt-0.5">Dúvidas</span>
        </button>

        <button
          type="button"
          onClick={() => onToggleFavorite(lot.id)}
          className="w-14 h-12 rounded-xl flex flex-col items-center justify-center text-[#5a6577] cursor-pointer shrink-0"
        >
          <Heart className={`w-5 h-5 ${isFavorite ? 'fill-[#f4b400] text-[#c79100]' : ''}`} />
          <span className="text-[10px] font-semibold mt-0.5">
            {isFavorite ? 'Salvo' : 'Favoritar'}
          </span>
        </button>

        {isClosed ? (
          <button
            type="button"
            onClick={() => setShowReceipt(true)}
            className="flex-1 h-12 rounded-xl bg-[#0b3b8c] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Receipt className="w-4 h-4" />
            Ver comprovante
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowBidSheet(true)}
            className="flex-1 h-12 rounded-xl bg-[#008744] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gavel className="w-4 h-4" />
            Dar lance agora
          </button>
        )}
      </div>

      {/* Live Preview Bid Sheet with Auto-Bid (#4), No-Surprise Breakdown (#9), Anti-Spam Cooldown (#13) */}
      {showBidSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setShowBidSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 space-y-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#17202e]">Confirmar lance</h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowBidSheet(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5a6577] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#5a6577] mb-1">
                Seu lance (mínimo {formatCurrency(nextMinBid)})
              </label>
              <input
                type="number"
                min={nextMinBid}
                step={lot.minIncrement}
                value={bidAmountInput}
                onChange={(e) => setBidAmountInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-[#e2e7ef] text-lg font-extrabold text-[#008744] tabular-nums"
              />
            </div>

            {/* #4 Auto-bid Max Ceiling */}
            <div className="rounded-xl border border-[#e2e7ef] p-3 space-y-2">
              <label className="flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
                <span>Ativar lance máximo automático</span>
                <input
                  type="checkbox"
                  checked={autoBidEnabled}
                  onChange={(e) => setAutoBidEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#008744]"
                />
              </label>
              {autoBidEnabled && (
                <input
                  type="number"
                  min={parsedBid}
                  value={maxAutoInput}
                  onChange={(e) => setMaxAutoInput(e.target.value)}
                  placeholder={`Teto máximo (ex.: ${parsedBid + lot.minIncrement * 5})`}
                  className="w-full h-10 px-3 rounded-lg border border-[#e2e7ef] text-sm font-bold tabular-nums"
                />
              )}
            </div>

            {/* #9 No-surprise Summary */}
            <div className="bg-[#f3f5f7] rounded-xl p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#5a6577]">Valor do lance</span>
                <span className="font-bold tabular-nums">{formatCurrency(parsedBid)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5a6577]">Taxa / entrega estimada</span>
                <span className="font-bold tabular-nums">{formatCurrency(estFee)}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#e2e7ef] text-sm">
                <span className="font-extrabold">Total estimado</span>
                <span className="font-extrabold text-[#008744] tabular-nums">{formatCurrency(estTotal)}</span>
              </div>
              {lot.shippingNote && (
                <p className="text-[11px] text-[#5a6577] pt-0.5">{lot.shippingNote}</p>
              )}
            </div>

            <p className="text-[11px] text-[#5a6577] leading-snug">
              Encerra rigidamente às 23:59 (sem prorrogação). O último lance válido até 23:59 vence. Prazo de pagamento: 5 horas após encerrar.
            </p>

            <button
              type="button"
              disabled={cooldown}
              onClick={handleConfirmBid}
              className="w-full h-12 rounded-xl bg-[#008744] hover:bg-[#006633] disabled:opacity-60 text-white text-sm font-extrabold cursor-pointer"
            >
              {cooldown ? 'Aguarde...' : `Confirmar ${formatCurrency(parsedBid)}`}
            </button>
          </div>
        </div>
      )}

      {/* #14 Digital Winner Receipt Modal */}
      {showReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
          onClick={() => setShowReceipt(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-2xl border-2 border-[#f4b400]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-8 shrink-0">
                  <AuraraCreatureSVG compact className="w-full h-full" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b3b8c]">Comprovante digital</h2>
                  <p className="text-[10px] text-[#5a6577]">{lot.code}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fechar comprovante"
                onClick={() => setShowReceipt(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5a6577] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#f3f5f7] rounded-2xl p-3.5 text-xs space-y-1.5">
              <p><strong>Item:</strong> {lot.title}</p>
              <p><strong>Vencedor:</strong> {lot.winnerName ?? 'Seu lance (prévia)'}</p>
              <p><strong>Valor final:</strong> <span className="font-extrabold text-[#008744]">{formatCurrency(lot.currentPrice)}</span></p>
              <p><strong>Status:</strong> {lot.closedAtLabel ?? 'Encerrado'}</p>
              <p><strong>Entrega:</strong> {lot.shippingNote ?? 'Conforme regras do lote'}</p>
            </div>

            <p className="text-[11px] text-[#9a7200] flex items-start gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              Confira sempre o código do lote e use apenas o suporte oficial do ArremateJá.
            </p>

            <button
              type="button"
              onClick={handleCopyReceipt}
              className="w-full h-11 rounded-xl bg-[#0b3b8c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedReceipt ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedReceipt ? 'Comprovante copiado!' : 'Copiar comprovante'}
            </button>
          </div>
        </div>
      )}

      {/* Help Sheet */}
      {showHelpSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center"
          onClick={() => setShowHelpSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#17202e]">Dúvidas e aviso contra golpes</h2>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowHelpSheet(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5a6577] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#394558] leading-relaxed">
              Confira sempre a ficha técnica, taxas e prazos antes de confirmar seu lance. Nunca faça Pix fora dos canais oficiais do ArremateJá.
            </p>
            <p className="text-xs font-bold text-[#0b3b8c]">
              Suporte oficial: {supportContact || 'Configure no Painel Admin'}
            </p>
            <button
              type="button"
              onClick={() => setShowHelpSheet(false)}
              className="w-full h-11 rounded-xl bg-[#008744] text-white text-sm font-bold cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Shareable WhatsApp / Telegram Card signed by Guarion */}
      {showShareCard && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
          onClick={() => setShowShareCard(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-sm bg-white rounded-3xl p-4 space-y-3.5 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0b3b8c]">Cartão para WhatsApp e Telegram</h2>
              <button
                type="button"
                aria-label="Fechar cartão"
                onClick={() => setShowShareCard(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#5a6577] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border-2 border-[#f4b400] bg-gradient-to-br from-[#082a66] via-[#0b3b8c] to-[#005a2d] text-white shadow-md">
              <div className="relative aspect-[16/10] w-full overflow-hidden">
                <img
                  src={lot.image}
                  alt={lot.imageAlt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#082a66]/90 via-transparent to-transparent" />
                <div className="absolute top-2.5 right-2.5 w-11 h-10">
                  <AuraraCreatureSVG compact className="w-full h-full" />
                </div>
                <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f4b400] text-[#17202e] text-[10px] font-extrabold shadow-sm">
                  <Sparkles className="w-3 h-3" />
                  Oferta Ouro
                </span>
                <p className="absolute bottom-2 left-3 right-3 text-xs font-extrabold leading-snug line-clamp-2">
                  {lot.title}
                </p>
              </div>
              <div className="p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] text-white/75">
                    Inicial {formatCurrency(lot.initialPrice)} · {lot.city}/{lot.state}
                  </p>
                  <p className="text-lg font-extrabold text-[#ffd54f] tabular-nums leading-tight">
                    {formatCurrency(lot.currentPrice)}
                  </p>
                </div>
                <span className="text-[11px] font-extrabold text-white/95">ArremateJá</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShare}
                className="flex-1 h-11 rounded-xl bg-[#008744] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedShare ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedShare ? 'Copiado!' : 'Copiar texto'}
              </button>
              <button
                type="button"
                onClick={handleNativeShare}
                className="h-11 px-4 rounded-xl bg-[#f4b400] text-[#17202e] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Enviar
              </button>
            </div>
          </div>
        </div>
      )}

      <GuarionCelebration
        visible={showCelebration}
        message={celebrationMsg}
        onDone={handleCelebrationDone}
      />
    </div>
  );
}
