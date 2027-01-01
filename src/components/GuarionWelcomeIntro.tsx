import {useEffect, useRef, useState} from 'react';
import {
  Calendar,
  Coins,
  Gem,
  MessageCircle,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {AuraraCreatureSVG} from './AuraraMascot';

interface GuarionWelcomeIntroProps {
  visible: boolean;
  onClose: () => void;
}

const WELCOME_FALLBACK_TEXT =
  'Olá! Seja muito bem-vindo ao ArremateJá! Eu sou o Guarion, o guardião oficial da plataforma. Se é a sua primeira vez aqui, deixa eu te explicar bem rapidinho: o ArremateJá é um site seguro de leilões online, feito para qualquer pessoa participar de forma simples. E não temos só produtos novos, usados e antiguidades! Aqui você também encontra pedras preciosas e pedras brutas, produtos artesanais, moedas de colecionador, imóveis, veículos, máquinas e até viagens. Os leilões acontecem sempre nos dias 15 e 30 de cada mês, abrindo às zero hora e um minuto e encerrando às vinte e três horas e cinquenta e nove minutos. Se quiser vender algum item, é só falar com a nossa equipe antes de publicar. E se preferir explorar por conta própria, pode fechar no X ali em cima quando quiser. Boas oportunidades e seja bem-vindo!';

export default function GuarionWelcomeIntro({visible, onClose}: GuarionWelcomeIntroProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usingFallbackRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [needsTap, setNeedsTap] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);

  const stopAllAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    usingFallbackRef.current = false;
    setIsPlaying(false);
    setProgress(0);
    setCurrentTime(0);
  };

  const handleClose = () => {
    stopAllAudio();
    onClose();
  };

  const speakFallback = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(WELCOME_FALLBACK_TEXT);
      utter.lang = 'pt-BR';
      utter.rate = 0.98;
      utter.pitch = 1.02;
      const voices = window.speechSynthesis.getVoices();
      const bestVoice =
        voices.find((v) => /pt[-_]br/i.test(v.lang) && /natural|google|luciana|francisca|antonio/i.test(v.name)) ??
        voices.find((v) => /pt[-_]br/i.test(v.lang)) ??
        voices.find((v) => /^pt/i.test(v.lang));
      if (bestVoice) utter.voice = bestVoice;
      utter.onstart = () => {
        usingFallbackRef.current = true;
        setIsPlaying(true);
        setNeedsTap(false);
      };
      utter.onend = () => {
        usingFallbackRef.current = false;
        setIsPlaying(false);
        setProgress(100);
      };
      utter.onerror = () => {
        usingFallbackRef.current = false;
        setIsPlaying(false);
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setIsPlaying(false);
    }
  };

  const playAudio = async () => {
    if (audioFailed) {
      speakFallback();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    try {
      await audio.play();
      setIsPlaying(true);
      setNeedsTap(false);
    } catch {
      setNeedsTap(true);
      setIsPlaying(false);
    }
  };

  const togglePlay = () => {
    if (audioFailed) {
      if (isPlaying) {
        stopAllAudio();
      } else {
        speakFallback();
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      void playAudio();
    }
  };

  const restartAudio = () => {
    if (audioFailed) {
      speakFallback();
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    setProgress(0);
    void playAudio();
  };

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      void playAudio();
    }, 250);
    return () => {
      window.clearTimeout(timer);
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  const formatSec = (s: number) => {
    if (!Number.isFinite(s) || s <= 0) return '0:00';
    const min = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${min}:${String(sec).padStart(2, '0')}`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guarion-welcome-title"
      className="fixed inset-0 z-50 bg-[#040c1a]/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}guarion-boas-vindas.wav`}
        preload="auto"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => {
          const cur = e.currentTarget.currentTime || 0;
          const dur = e.currentTarget.duration || 0;
          setCurrentTime(cur);
          if (dur > 0) setProgress(Math.min(100, (cur / dur) * 100));
        }}
        onPlay={() => {
          setIsPlaying(true);
          setNeedsTap(false);
        }}
        onPause={() => {
          if (!usingFallbackRef.current) setIsPlaying(false);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setProgress(100);
        }}
        onError={() => {
          setAudioFailed(true);
          setNeedsTap(true);
          setIsPlaying(false);
        }}
      />

      <div className="relative w-full max-w-lg rounded-3xl overflow-hidden bg-white shadow-[0_24px_64px_rgba(0,0,0,0.5)] my-auto">
        {/* Top Video Stage with Guarion */}
        <div className="relative h-52 sm:h-60 bg-[#050d1d] overflow-hidden flex items-end p-4 sm:p-5">
          <video
            src={`${import.meta.env.BASE_URL}assets/aistudio/Guardian_spirit_floating_in_night_1fd29ad5_15dc9280.mp4`}
            poster={`${import.meta.env.BASE_URL}guarion.png`}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            className="absolute inset-0 w-full h-full object-cover object-[50%_32%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050d1d] via-[#050d1d]/50 to-[#050d1d]/20" />

          {/* Prominent X Close Button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar apresentação e entrar no site"
            className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-[#050d1d]/80 hover:bg-[#050d1d] border border-white/35 text-white flex items-center justify-center shadow-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative z-10 flex items-center gap-3 w-full">
            <div className="w-14 h-13 shrink-0 drop-shadow-[0_4px_12px_rgba(244,180,0,0.45)]">
              <AuraraCreatureSVG flying={isPlaying} className="w-full h-full" />
            </div>
            <div className="min-w-0 text-white">
              <p className="text-[11px] font-bold text-[#ffd54f]">
                Primeira vez aqui? Ouça o Guarion
              </p>
              <h2
                id="guarion-welcome-title"
                className="text-lg sm:text-xl font-extrabold leading-tight"
              >
                Bem-vindo ao ArremateJá!
              </h2>
            </div>
          </div>
        </div>

        {/* Natural Voice Audio Controls */}
        <div className="bg-[#0b3b8c] text-white px-4 py-3 space-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="h-10 px-4 rounded-xl bg-[#f4b400] hover:bg-[#e0a500] text-[#17202e] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? 'Pausar áudio' : needsTap ? 'Ouvir Guarion' : 'Ouvir áudio'}
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-[#ffd54f] transition-all duration-150"
                  style={{width: `${progress}%`}}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] text-white/85 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3 h-3 text-[#ffd54f]" />
                  {isPlaying
                    ? 'Guarion falando...'
                    : needsTap
                      ? 'Toque para ouvir com voz natural'
                      : 'Voz natural em português'}
                </span>
                {!audioFailed && duration > 0 && (
                  <span>
                    {formatSec(currentTime)} / {formatSec(duration)}
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={restartAudio}
              aria-label="Recomeçar áudio"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Plain Portuguese Explanation for Laypeople */}
        <div className="p-4 sm:p-5 space-y-3.5 text-[#17202e]">
          <p className="text-xs sm:text-sm text-[#394558] leading-relaxed">
            O <strong>ArremateJá</strong> é um site de <strong>leilões online simples e seguro</strong>, onde qualquer pessoa pode participar de oportunidades a partir de <strong>R$ 1,00</strong>.
          </p>

          <div className="space-y-2">
            <p className="text-[11px] font-extrabold text-[#0b3b8c] uppercase tracking-wide">
              Não temos só novos, usados e antiguidades — veja tudo:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-xl bg-[#f3f5f7] p-2.5 flex items-center gap-2">
                <Gem className="w-4 h-4 text-[#0b3b8c] shrink-0" />
                <span className="font-bold">Pedras preciosas e pedras brutas</span>
              </div>
              <div className="rounded-xl bg-[#f3f5f7] p-2.5 flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#008744] shrink-0" />
                <span className="font-bold">Produtos artesanais</span>
              </div>
              <div className="rounded-xl bg-[#f3f5f7] p-2.5 flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#c79100] shrink-0" />
                <span className="font-bold">Moedas de colecionador</span>
              </div>
            </div>
            <p className="text-[11px] text-[#5a6577]">
              E também imóveis, terrenos, veículos, máquinas, itens de luxo e passagens de avião ou ônibus.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="rounded-xl border border-[#e2e7ef] bg-[#f8fafc] p-2.5 flex items-start gap-2">
              <Calendar className="w-4 h-4 text-[#0b3b8c] shrink-0 mt-0.5" />
              <span>
                <strong>Dias 15 e 30:</strong> abre às 00:01 e encerra às 23:59 (sem prorrogação).
              </span>
            </div>
            <div className="rounded-xl border border-[#e2e7ef] bg-[#f8fafc] p-2.5 flex items-start gap-2">
              <MessageCircle className="w-4 h-4 text-[#008744] shrink-0 mt-0.5" />
              <span>
                <strong>Quer vender?</strong> Fale com nossa equipe antes pela aba <em>Vender</em>.
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 h-11 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-sm font-extrabold cursor-pointer shadow-sm"
            >
              Entrar e ver leilões
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="h-11 px-4 rounded-xl border border-[#e2e7ef] text-xs font-bold text-[#5a6577] hover:bg-[#f3f5f7] cursor-pointer"
            >
              Fechar (X)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
