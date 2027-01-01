import {useCallback, useEffect, useRef, useState} from 'react';
import {
  BookOpen,
  Gavel,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import auraraGuardiaoPng from '../assets/images/aurara_guardiao.png';

export const GUARION_STORY = {
  title: 'Guarion · A Lenda do Brasil',
  subtitle: 'Origem · Propósito · Missão',
  origin:
    'Nascido de uma centelha dourada do Cruzeiro do Sul sobre as terras do Brasil, Guarion despertou como guardião da luz e da justiça.',
  purpose:
    'Abrir as mesmas oportunidades para todos os brasileiros, sem privilégios — onde tudo começa por R$ 1,00.',
  mission:
    'Sobrevoar cada estado com transparência e pousar nas melhores chances para iluminar sua próxima conquista em ouro.',
  speech:
    'Eu sou Guarion, nascido de uma centelha do Cruzeiro do Sul sobre as terras do Brasil. Meu propósito é tornar grandes oportunidades acessíveis a todos, começando sempre por apenas um real. Minha missão é proteger cada leilão com clareza e pousar nas melhores ofertas para iluminá-las em ouro para você.',
};

export function playGuarionChime(volume = 0.11) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext: typeof AudioContext})
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(volume, now + idx * 0.08 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.5);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1300);
  } catch {
    // Web Audio unavailable
  }
}

export function speakGuarionText(
  text: string,
  callbacks?: {onStart?: () => void; onEnd?: () => void},
) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      callbacks?.onEnd?.();
      return;
    }
    window.speechSynthesis.cancel();
    playGuarionChime(0.11);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR';
    u.rate = 1.02;
    u.pitch = 1.04;
    const voices = window.speechSynthesis.getVoices();
    const pt =
      voices.find((v) => v.lang.toLowerCase().includes('pt-br')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
    if (pt) u.voice = pt;
    u.onstart = () => callbacks?.onStart?.();
    u.onend = () => callbacks?.onEnd?.();
    u.onerror = () => callbacks?.onEnd?.();
    callbacks?.onStart?.();
    window.speechSynthesis.speak(u);
  } catch {
    callbacks?.onEnd?.();
  }
}

export function stopGuarionSpeech() {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

/**
 * High-definition transparent mythical Brazilian guardian emblem (Guarion).
 * Never alter the artwork — rendered cleanly with soft aura and subtle motion.
 */
export function AuraraCreatureSVG({
  flying = false,
  className = '',
  compact = false,
}: {
  flying?: boolean;
  className?: string;
  compact?: boolean;
}) {
  return (
    <span
      className={`block relative select-none ${
        flying ? 'aurara-guardian-glide' : 'aurara-guardian-float'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none block absolute inset-[10%] rounded-full bg-[radial-gradient(circle,rgba(255,224,102,0.52)_0%,rgba(244,180,0,0.22)_46%,rgba(244,180,0,0)_74%)] aurara-halo-pulse ${
          compact ? 'blur-[3px]' : 'blur-[10px]'
        }`}
      />

      <img
        src={auraraGuardiaoPng}
        alt="Guarion, guardião mítico branco e dourado do Brasil"
        referrerPolicy="no-referrer"
        draggable={false}
        className={`relative z-10 w-full h-full object-contain ${
          compact
            ? 'drop-shadow-[0_2px_6px_rgba(11,59,140,0.42)]'
            : 'drop-shadow-[0_12px_22px_rgba(11,59,140,0.34)]'
        }`}
      />

      {!compact && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[18%] left-[14%] w-2 h-2 rounded-full bg-[#fff5cc] shadow-[0_0_8px_#f4b400] aurara-mote z-20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[24%] right-[12%] w-1.5 h-1.5 rounded-full bg-[#ffd54f] shadow-[0_0_8px_#f4b400] aurara-mote-2 z-20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[22%] left-[22%] w-1.5 h-1.5 rounded-full bg-[#ffe082] shadow-[0_0_8px_#f4b400] aurara-mote-3 z-20"
          />
        </>
      )}
    </span>
  );
}

/**
 * Non-blocking golden celebration burst shown briefly when placing a bid or winning a highlight.
 */
export function GuarionCelebration({
  visible,
  message,
  audioEnabled = true,
  onDone,
}: {
  visible: boolean;
  message: string;
  audioEnabled?: boolean;
  onDone: () => void;
}) {
  const onDoneRef = useRef(onDone);
  const audioEnabledRef = useRef(audioEnabled);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    audioEnabledRef.current = audioEnabled;
  }, [audioEnabled]);

  useEffect(() => {
    if (!visible) return;
    if (audioEnabledRef.current) playGuarionChime(0.12);
    const t = window.setTimeout(() => {
      onDoneRef.current();
    }, 2600);
    return () => window.clearTimeout(t);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => onDoneRef.current()}
      className="fixed bottom-24 lg:bottom-8 right-4 z-50 pointer-events-auto cursor-pointer flex items-center gap-2.5 bg-white/95 backdrop-blur-md border-2 border-[#f4b400] rounded-2xl px-3.5 py-2.5 shadow-[0_12px_32px_rgba(244,180,0,0.34)] max-w-[300px]"
    >
      <div className="w-12 h-11 shrink-0">
        <AuraraCreatureSVG flying className="w-full h-full" compact />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-extrabold text-[#9a7200] flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-[#f4b400]" />
          Guarion comemorando
        </p>
        <p className="text-xs font-bold text-[#17202e] leading-snug">{message}</p>
      </div>
      <button
        type="button"
        aria-label="Fechar comemoração"
        onClick={(e) => {
          e.stopPropagation();
          onDoneRef.current();
        }}
        className="w-6 h-6 rounded-full flex items-center justify-center text-[#5a6577] hover:bg-[#f3f5f7] shrink-0 self-start cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface AuraraCompanionProps {
  targetLotIds: string[];
  active: boolean;
  audioEnabled: boolean;
  firstVisit: boolean;
  onDismissFirstVisit: () => void;
  onLandLot: (lotId: string | null) => void;
  onOpenLotById: (lotId: string) => void;
  onToggleAudio: () => void;
  onOpenLegend: () => void;
  onOpenTelegram: () => void;
  onOpenRules: () => void;
}

/**
 * Non-blocking free-flying Guarion companion:
 * - Never blocks the search input or mobile keyboard!
 * - Auto-flies gently ONCE after 1.5s to the best visible offer and turns its photo golden.
 * - Shows a small dismissible first-visit welcome card in the lower corner without locking the screen.
 * - Offers a compact floating quick-menu when tapped.
 */
export function AuraraCompanion({
  targetLotIds,
  active,
  audioEnabled,
  firstVisit,
  onDismissFirstVisit,
  onLandLot,
  onOpenLotById,
  onToggleAudio,
  onOpenLegend,
  onOpenTelegram,
  onOpenRules,
}: AuraraCompanionProps) {
  const [coords, setCoords] = useState<{x: number; y: number} | null>(null);
  const [isFlying, setIsFlying] = useState(false);
  const [perchedLotId, setPerchedLotId] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showMiniCard, setShowMiniCard] = useState(firstVisit);
  const targetIdxRef = useRef(0);
  const flightTimerRef = useRef<number | null>(null);
  const launchedRef = useRef(false);

  const onDismissFirstVisitRef = useRef(onDismissFirstVisit);
  useEffect(() => {
    onDismissFirstVisitRef.current = onDismissFirstVisit;
  }, [onDismissFirstVisit]);

  useEffect(() => {
    setShowMiniCard(firstVisit);
  }, [firstVisit]);

  // Auto-hide non-blocking first-visit mini welcome card after 7s
  useEffect(() => {
    if (!showMiniCard || !active) return;
    const t = window.setTimeout(() => {
      setShowMiniCard(false);
      onDismissFirstVisitRef.current();
    }, 7000);
    return () => window.clearTimeout(t);
  }, [active, showMiniCard]);

  useEffect(() => {
    return () => {
      stopGuarionSpeech();
      if (flightTimerRef.current) window.clearTimeout(flightTimerRef.current);
    };
  }, []);

  const computeAnchor = useCallback((el: Element) => {
    const rect = el.getBoundingClientRect();
    return {
      x: Math.max(6, Math.min(window.innerWidth - 52, rect.right - 34)),
      y: Math.max(58, Math.min(window.innerHeight - 122, rect.top - 16)),
    };
  }, []);

  const pickAndFlyToOffer = useCallback(
    (lotIndex: number, withSound: boolean) => {
      if (targetLotIds.length === 0) {
        onLandLot(null);
        return;
      }

      const visible = targetLotIds.filter((id) => {
        const el = document.querySelector(`[data-lot-photo="${id}"]`);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.bottom > 64 && r.top < window.innerHeight - 60;
      });
      const pool = visible.length > 0 ? visible : targetLotIds;
      const chosenId = pool[lotIndex % pool.length];
      const el = document.querySelector(`[data-lot-photo="${chosenId}"]`);
      if (!el) return;

      setMenuOpen(false);
      setIsFlying(true);
      setPerchedLotId(chosenId);
      setCoords(computeAnchor(el));

      if (flightTimerRef.current) window.clearTimeout(flightTimerRef.current);
      flightTimerRef.current = window.setTimeout(() => {
        setIsFlying(false);
        onLandLot(chosenId);
        if (withSound) playGuarionChime(0.05);
      }, 1150);
    },
    [computeAnchor, onLandLot, targetLotIds],
  );

  // Brief 1.4s non-blocking launch from hero banner area → Oferta Ouro (NO click needed!)
  useEffect(() => {
    if (!active || launchedRef.current) return;
    launchedRef.current = true;

    setCoords({
      x: Math.max(24, window.innerWidth - 88),
      y: 190,
    });

    const launchTimer = window.setTimeout(() => {
      pickAndFlyToOffer(targetIdxRef.current, false);
    }, 1450);

    return () => window.clearTimeout(launchTimer);
  }, [active, pickAndFlyToOffer]);

  // Keep Guarion calmly anchored onto the landed photo when scrolling
  useEffect(() => {
    if (!active || !perchedLotId) return;
    const sync = () => {
      const el = document.querySelector(`[data-lot-photo="${perchedLotId}"]`);
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0) return;
      setCoords(computeAnchor(el));
    };

    window.addEventListener('scroll', sync, {passive: true});
    window.addEventListener('resize', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [active, computeAnchor, perchedLotId]);

  const handleListenStory = () => {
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

  if (!active) return null;

  return (
    <>
      {/* 1) Tiny free-flying / perched Guarion on the Oferta Ouro photo (compact 48x44px) */}
      {coords && (
        <div
          className="fixed top-0 left-0 z-40 pointer-events-none"
          style={{
            transform: `translate3d(${coords.x}px, ${coords.y}px, 0)`,
            transition: isFlying
              ? 'transform 1.15s cubic-bezier(0.22, 1, 0.36, 1)'
              : 'transform 0.12s ease-out',
          }}
        >
          <div className="relative pointer-events-auto">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Guarion na Oferta Ouro — abrir atalhos rápidos"
              className="w-[48px] h-[44px] block cursor-pointer bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-[#f4b400] rounded-full"
            >
              <AuraraCreatureSVG flying={isFlying} compact className="w-full h-full" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-[46px] w-52 bg-white rounded-2xl p-2 shadow-xl border border-[#f4b400] text-xs text-[#17202e] space-y-1 z-50">
                <div className="flex items-center justify-between px-2 py-1">
                  <p className="font-extrabold text-[#0b3b8c] text-[11px]">
                    Guarion · Atalhos
                  </p>
                  <button
                    type="button"
                    aria-label="Fechar menu"
                    onClick={() => setMenuOpen(false)}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[#5a6577] hover:bg-[#f3f5f7] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {perchedLotId && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenLotById(perchedLotId);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg bg-[#fff6d6] hover:bg-[#ffec99] font-bold text-[#6e5000] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Abrir Oferta Ouro
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    targetIdxRef.current += 1;
                    pickAndFlyToOffer(targetIdxRef.current, audioEnabled);
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#f3f5f7] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Gavel className="w-3.5 h-3.5 text-[#008744]" />
                  Voar para outra oferta
                </button>

                <button
                  type="button"
                  onClick={handleListenStory}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#f3f5f7] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-[#9a7200]" />
                  {speaking ? 'Parar áudio' : 'Ouvir a lenda'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenLegend();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#f3f5f7] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#0b3b8c]" />
                  A Lenda de Guarion
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenRules();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#f3f5f7] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#008744]" />
                  Regras do R$ 1,00
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenTelegram();
                  }}
                  className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#f3f5f7] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#0b3b8c]" />
                  Canal no Telegram
                </button>

                <button
                  type="button"
                  onClick={onToggleAudio}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[#f3f5f7] font-medium text-[#5a6577] inline-flex items-center gap-1.5 cursor-pointer border-t border-[#f0f3f7] mt-1 pt-2"
                >
                  {audioEnabled ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  {audioEnabled ? 'Som ligado' : 'Som desligado'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2) Non-blocking small first-visit welcome card in lower corner (search & keyboard stay 100% live!) */}
      {showMiniCard && (
        <div className="fixed bottom-20 lg:bottom-6 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-[330px] z-30 pointer-events-none">
          <div className="pointer-events-auto bg-white/95 backdrop-blur-md rounded-2xl p-3 border-2 border-[#f4b400] shadow-[0_10px_28px_rgba(11,59,140,0.18)] flex items-center gap-2.5">
            <div className="w-12 h-11 shrink-0">
              <AuraraCreatureSVG compact className="w-full h-full" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-extrabold text-[#0b3b8c]">
                Guarion está voando livre!
              </p>
              <p className="text-[11px] text-[#5a6577] leading-snug">
                Busque à vontade. Ele ilumina a melhor oferta em ouro.
              </p>
              <div className="flex items-center gap-2 mt-1">
                <button
                  type="button"
                  onClick={handleListenStory}
                  className="text-[11px] font-extrabold text-[#9a7200] underline cursor-pointer"
                >
                  {speaking ? 'Parar' : 'Ouvir lenda'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMiniCard(false);
                    onDismissFirstVisit();
                    onOpenLegend();
                  }}
                  className="text-[11px] font-bold text-[#0b3b8c] underline cursor-pointer"
                >
                  Ler história
                </button>
              </div>
            </div>
            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => {
                setShowMiniCard(false);
                onDismissFirstVisit();
              }}
              className="w-6 h-6 rounded-full flex items-center justify-center text-[#5a6577] hover:bg-[#f3f5f7] shrink-0 self-start cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
