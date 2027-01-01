import {useState} from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lock,
  MessageCircle,
  Moon,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Type,
  Wifi,
} from 'lucide-react';
import {
  AuctionLot,
  FAQ_ITEMS,
  SOCIAL_PROOF_SLOTS,
  formatCurrency,
  formatShortBrDate,
  getNextCycleDate,
} from '../data/lots';
import {AuraraCreatureSVG} from './AuraraMascot';

export type InfoHubTab = 'agenda' | 'faq' | 'termos' | 'ajustes';

interface InfoHubViewProps {
  initialTab?: InfoHubTab;
  lots: AuctionLot[];
  remindedIds: string[];
  darkMode: boolean;
  largeText: boolean;
  liteMode: boolean;
  supportContact: string;
  onToggleRemind: (lotId: string) => void;
  onToggleDarkMode: () => void;
  onToggleLargeText: () => void;
  onToggleLiteMode: () => void;
  onOpenLot: (lot: AuctionLot) => void;
  onOpenTelegram: () => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export default function InfoHubView({
  initialTab = 'agenda',
  lots,
  remindedIds,
  darkMode,
  largeText,
  liteMode,
  supportContact,
  onToggleRemind,
  onToggleDarkMode,
  onToggleLargeText,
  onToggleLiteMode,
  onOpenLot,
  onOpenTelegram,
  onBack,
  onNotify,
}: InfoHubViewProps) {
  const [tab, setTab] = useState<InfoHubTab>(initialTab);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const next15 = getNextCycleDate(15);
  const next30 = getNextCycleDate(30);
  const upcoming15 = lots.filter(
    (l) => l.status === 'breve' && (l.releaseDay === 15 || (!l.releaseDay && l.releaseWindow !== '30 dias')),
  );
  const upcoming30 = lots.filter(
    (l) => l.status === 'breve' && (l.releaseDay === 30 || (!l.releaseDay && l.releaseWindow === '30 dias')),
  );

  return (
    <div className="min-h-screen bg-[#f3f5f7] text-[#17202e] pb-16">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e2e7ef]">
        <div className="max-w-4xl mx-auto h-full px-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-2.5 rounded-xl inline-flex items-center gap-1 text-sm font-bold text-[#0b3b8c] hover:bg-[#f3f5f7] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            Voltar
          </button>
          <p className="text-sm font-extrabold text-[#17202e]">
            Central ArremateJá
          </p>
          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        {/* Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 bg-white rounded-2xl border border-[#e2e7ef]">
          {[
            {id: 'agenda', label: 'Agenda', icon: Calendar},
            {id: 'faq', label: 'Dúvidas', icon: HelpCircle},
            {id: 'termos', label: 'LGPD', icon: Lock},
            {id: 'ajustes', label: 'Ajustes', icon: Moon},
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as InfoHubTab)}
                className={`h-10 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0b3b8c] text-white'
                    : 'text-[#5a6577] hover:bg-[#f3f5f7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* #17 Anti-fraud & Official Support Banner */}
        <section className="bg-[#fff9e6] border border-[#f4b400] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#9a7200] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-extrabold text-[#17202e]">
                Aviso contra golpes · Canais oficiais
              </p>
              <p className="text-[11px] text-[#5a6577] leading-relaxed">
                Nunca pedimos Pix antecipado fora do site. Suporte oficial:{' '}
                <strong>{supportContact || 'Configure no Painel Admin'}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onNotify(
                supportContact
                  ? `Suporte oficial: ${supportContact}`
                  : 'Configure seu WhatsApp/e-mail real no Painel Admin.',
              )
            }
            className="h-9 px-3.5 rounded-xl bg-[#008744] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Falar com suporte
          </button>
        </section>

        {/* TAB 1: Calendário de Lançamentos 15 e 30 dias (#2) */}
        {tab === 'agenda' && (
          <div className="space-y-4">
            <section className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-10 shrink-0">
                  <AuraraCreatureSVG compact className="w-full h-full" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#0b3b8c]">
                    Calendário oficial: Dia 15 e Dia 30
                  </h2>
                  <p className="text-xs text-[#5a6577]">
                    Abertura automática às 00:01 e encerramento rígido às 23:59 (sem prorrogação).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenTelegram}
                className="h-9 px-4 rounded-xl bg-[#0b3b8c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                Telegram
              </button>
            </section>

            {[
              {title: `Ciclo Dia 15 (${formatShortBrDate(next15)} · 00:01–23:59)`, list: upcoming15},
              {title: `Ciclo Dia 30 (${formatShortBrDate(next30)} · 00:01–23:59)`, list: upcoming30},
            ].map((group) => (
              <section key={group.title} className="space-y-2">
                <h3 className="text-sm font-extrabold text-[#17202e] px-1">
                  {group.title} ({group.list.length})
                </h3>
                {group.list.length === 0 ? (
                  <div className="bg-white rounded-2xl p-4 text-xs text-[#5a6577]">
                    Nenhum lote agendado neste período.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {group.list.map((lot) => {
                      const reminded = remindedIds.includes(lot.id);
                      return (
                        <article
                          key={lot.id}
                          className="bg-white rounded-2xl p-3 shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex gap-3 items-center"
                        >
                          <img
                            src={lot.image}
                            alt={lot.imageAlt}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-20 h-16 rounded-xl object-cover shrink-0 bg-[#e8eef8]"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-[#0b3b8c]">
                              Abre em {formatCurrency(lot.initialPrice)} · {lot.state}
                            </p>
                            <button
                              type="button"
                              onClick={() => onOpenLot(lot)}
                              className="text-left text-xs font-extrabold text-[#17202e] line-clamp-2 hover:text-[#0b3b8c] cursor-pointer"
                            >
                              {lot.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleRemind(lot.id)}
                              className={`mt-1.5 h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                reminded
                                  ? 'bg-[#e6f5ed] text-[#006633]'
                                  : 'bg-[#f3f5f7] text-[#394558]'
                              }`}
                            >
                              {reminded ? (
                                <BellRing className="w-3.5 h-3.5" />
                              ) : (
                                <Bell className="w-3.5 h-3.5" />
                              )}
                              {reminded ? 'Lembrete ativo' : 'Me avisar'}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            ))}

            {/* #16 Social proof honest slots */}
            <section className="space-y-2 pt-2">
              <h3 className="text-sm font-extrabold text-[#17202e] px-1">
                Quem já recebeu (espaços para suas entregas reais)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {SOCIAL_PROOF_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="bg-white rounded-2xl p-4 border border-dashed border-[#c8d3e3] space-y-1.5"
                  >
                    <p className="text-xs font-extrabold text-[#0b3b8c]">
                      {slot.label}
                    </p>
                    <p className="text-[11px] text-[#5a6577] leading-relaxed">
                      {slot.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: FAQ (#5) */}
        {tab === 'faq' && (
          <section className="bg-white rounded-2xl divide-y divide-[#eef1f5] shadow-[0_2px_12px_rgba(11,59,140,0.05)] overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#f8fafc]"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#17202e]">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5a6577] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs sm:text-sm text-[#5a6577] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}

        {/* TAB 3: Termos de Uso & Privacidade LGPD (#7) */}
        {tab === 'termos' && (
          <section className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] space-y-4 text-xs sm:text-sm text-[#394558] leading-relaxed">
            <div className="flex items-center gap-2 text-[#0b3b8c]">
              <ShieldCheck className="w-5 h-5" />
              <h2 className="text-sm sm:text-base font-extrabold">
                Termos de Uso e Privacidade (LGPD)
              </h2>
            </div>
            <p>
              <strong>1. Dados coletados:</strong> no site publicado com Supabase,
              coletamos apenas nome, e-mail, estado (UF) e histórico de lances
              necessários para identificar você com segurança.
            </p>
            <p>
              <strong>2. Seus direitos (LGPD):</strong> você pode solicitar a
              visualização, correção ou exclusão da sua conta e dados pessoais
              pelos canais oficiais de suporte.
            </p>
            <p>
              <strong>3. Regras dos leilões:</strong> todos os lotes agendados abrem
              automaticamente às 00:01 do dia 15 ou dia 30 e encerram rigidamente às 23:59
              (sem prorrogação). Sem lances gera aviso de republicação; se o vencedor não
              pagar em até 5 horas, o lote vai para relance no próximo dia 15 ou 30 com
              50% da diferença do último lance não efetivado.
            </p>
            <p>
              <strong>4. Segurança das chaves:</strong> senhas são criptografadas pelo
              Supabase Auth e chaves privadas nunca são colocadas no código público do site.
            </p>
            <p className="text-[11px] text-[#5a6577] pt-2 border-t border-[#eef1f5]">
              Dica: antes do lançamento comercial oficial, revise este texto com um advogado para adequá-lo ao seu CNPJ/CPF e modalidade de leilão.
            </p>
          </section>
        )}

        {/* TAB 4: Acessibilidade & Modo Leve (#11 e #20) */}
        {tab === 'ajustes' && (
          <section className="bg-white rounded-2xl divide-y divide-[#eef1f5] shadow-[0_2px_12px_rgba(11,59,140,0.05)] overflow-hidden">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                {darkMode ? (
                  <Sun className="w-5 h-5 text-[#f4b400]" />
                ) : (
                  <Moon className="w-5 h-5 text-[#0b3b8c]" />
                )}
                <div>
                  <p className="text-sm font-bold text-[#17202e]">Modo escuro</p>
                  <p className="text-xs text-[#5a6577]">
                    Visual confortável para navegar à noite
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  darkMode
                    ? 'bg-[#f4b400] text-[#17202e]'
                    : 'bg-[#f3f5f7] text-[#5a6577]'
                }`}
              >
                {darkMode ? 'Ativo' : 'Desligado'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleLargeText}
              className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <Type className="w-5 h-5 text-[#008744]" />
                <div>
                  <p className="text-sm font-bold text-[#17202e]">Letra maior</p>
                  <p className="text-xs text-[#5a6577]">
                    Facilita a leitura de valores e cronômetros no celular
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  largeText
                    ? 'bg-[#008744] text-white'
                    : 'bg-[#f3f5f7] text-[#5a6577]'
                }`}
              >
                {largeText ? 'Ativa' : 'Normal'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleLiteMode}
              className="w-full p-4 flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-3 text-left">
                <Wifi className="w-5 h-5 text-[#0b3b8c]" />
                <div>
                  <p className="text-sm font-bold text-[#17202e]">
                    Modo leve (3G / 4G fraco)
                  </p>
                  <p className="text-xs text-[#5a6577]">
                    Reduz efeitos extras e foca no essencial para disputar rápido
                  </p>
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  liteMode
                    ? 'bg-[#0b3b8c] text-white'
                    : 'bg-[#f3f5f7] text-[#5a6577]'
                }`}
              >
                {liteMode ? 'Ligado' : 'Normal'}
              </span>
            </button>

            <button
              type="button"
              onClick={onBack}
              className="w-full p-4 flex items-center justify-between text-xs font-bold text-[#0b3b8c] cursor-pointer"
            >
              <span>Voltar para os leilões</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
