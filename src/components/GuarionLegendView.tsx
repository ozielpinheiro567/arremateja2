import {useEffect, useState} from 'react';
import {
  ChevronLeft,
  Compass,
  Gavel,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {AUCTION_RULES} from '../data/lots';
import {
  AuraraCreatureSVG,
  GUARION_STORY,
  speakGuarionText,
  stopGuarionSpeech,
} from './AuraraMascot';

interface GuarionLegendViewProps {
  onBack: () => void;
  onExploreLots: () => void;
  onOpenTelegram: () => void;
}

export default function GuarionLegendView({
  onBack,
  onExploreLots,
  onOpenTelegram,
}: GuarionLegendViewProps) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      stopGuarionSpeech();
    };
  }, []);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopGuarionSpeech();
      setSpeaking(false);
      return;
    }
    speakGuarionText(GUARION_STORY.speech, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  return (
    <div className="min-h-screen bg-[#f3f5f7] text-[#17202e] pb-16">
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#e2e7ef]">
        <div className="max-w-3xl mx-auto h-full px-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopGuarionSpeech();
              onBack();
            }}
            className="h-10 px-2.5 rounded-xl inline-flex items-center gap-1 text-sm font-bold text-[#0b3b8c] hover:bg-[#f3f5f7] cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
            Voltar
          </button>
          <p className="text-sm font-extrabold text-[#17202e]">
            A Lenda de Guarion
          </p>
          <div className="w-16" aria-hidden="true" />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 pt-5 space-y-5">
        {/* Hero Crest Showcase */}
        <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#082a66] via-[#0b3b8c] to-[#005a2d] text-white p-6 sm:p-8 text-center shadow-[0_10px_30px_rgba(11,59,140,0.22)]">
          <div className="w-56 h-52 sm:w-64 sm:h-60 mx-auto">
            <AuraraCreatureSVG flying={speaking} className="w-full h-full" />
          </div>

          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#ffd54f] mt-1">
            Guardião oficial do ArremateJá
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            {GUARION_STORY.title}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 max-w-md mx-auto mt-2 leading-relaxed">
            Símbolo brasileiro criado para representar clareza, justiça e novas
            conquistas em cada leilão — sempre começando por R$ 1,00.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
            <button
              type="button"
              onClick={handleToggleSpeech}
              className="h-11 px-5 rounded-xl bg-gradient-to-r from-[#ffd54f] to-[#f4b400] text-[#17202e] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-sm"
            >
              {speaking ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
              {speaking ? 'Parar narração' : 'Ouvir a lenda com áudio'}
            </button>
            <button
              type="button"
              onClick={() => {
                stopGuarionSpeech();
                onExploreLots();
              }}
              className="h-11 px-5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Gavel className="w-4 h-4" />
              Ver leilões
            </button>
          </div>
        </section>

        {/* Origin / Purpose / Mission */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <article className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.06)] border-t-4 border-[#f4b400]">
            <Sparkles className="w-5 h-5 text-[#c79100] mb-2" />
            <h2 className="text-sm font-extrabold text-[#0b3b8c] mb-1">Origem</h2>
            <p className="text-xs text-[#394558] leading-relaxed">
              {GUARION_STORY.origin}
            </p>
          </article>

          <article className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.06)] border-t-4 border-[#008744]">
            <Compass className="w-5 h-5 text-[#008744] mb-2" />
            <h2 className="text-sm font-extrabold text-[#0b3b8c] mb-1">
              Propósito
            </h2>
            <p className="text-xs text-[#394558] leading-relaxed">
              {GUARION_STORY.purpose}
            </p>
          </article>

          <article className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.06)] border-t-4 border-[#0b3b8c]">
            <ShieldCheck className="w-5 h-5 text-[#0b3b8c] mb-2" />
            <h2 className="text-sm font-extrabold text-[#0b3b8c] mb-1">Missão</h2>
            <p className="text-xs text-[#394558] leading-relaxed">
              {GUARION_STORY.mission}
            </p>
          </article>
        </section>

        {/* Trust Seal & Rules */}
        <section
          id="regras-r1"
          className="bg-white rounded-2xl p-5 shadow-[0_2px_12px_rgba(11,59,140,0.05)] space-y-4"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-[#eef1f5]">
            <div className="w-12 h-11 shrink-0 rounded-xl bg-[#fff6d6] border border-[#f4b400] p-0.5">
              <AuraraCreatureSVG compact className="w-full h-full" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#17202e]">
                Selo de transparência Guarion
              </h2>
              <p className="text-xs text-[#5a6577]">
                Regras claras para todos participarem com igualdade
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {AUCTION_RULES.map((rule) => (
              <div key={rule.title} className="flex gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#008744] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-bold text-[#17202e]">
                    {rule.title}
                  </h3>
                  <p className="text-xs text-[#5a6577] leading-relaxed">
                    {rule.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Telegram Announcer Card */}
        <section className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-11 shrink-0 rounded-xl bg-[#e8eef8] p-0.5">
              <AuraraCreatureSVG compact className="w-full h-full" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-extrabold text-[#17202e]">
                Guarion anuncia primeiro no Telegram
              </p>
              <p className="text-xs text-[#5a6577]">
                Lançamentos divulgados com 15 e 30 dias de antecedência.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenTelegram}
            className="h-10 px-4 rounded-xl bg-[#0b3b8c] hover:bg-[#082a66] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            Entrar no canal
          </button>
        </section>
      </main>
    </div>
  );
}
