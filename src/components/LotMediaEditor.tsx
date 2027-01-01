import {ChangeEvent, FormEvent, useEffect, useState} from 'react';
import {
  Calendar,
  Film,
  ImagePlus,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AuctionLot,
  BRAZIL_STATES,
  CycleDay,
  DEFAULT_CATEGORY_AVAILABILITY,
  LotCondition,
  LotGalleryItem,
  LotStatus,
  LotVideoItem,
  buildCycleWindow,
  formatShortBrDate,
  getCycleDateInfo,
} from '../data/lots';
import lotAntiqueVaseImg from '../assets/images/lot_antique_vase_1798738564196.jpg';
import lotApartmentImg from '../assets/images/lot_apartment_1798738197366.jpg';
import lotBusTravelImg from '../assets/images/lot_bus_travel_1798739393365.jpg';
import lotFlightTicketImg from '../assets/images/lot_flight_ticket_1798739394611.jpg';
import lotNewSmartphoneImg from '../assets/images/lot_new_smartphone_1798738563482.jpg';
import lotSuvImg from '../assets/images/lot_suv_1798738196674.jpg';

const MAX_PHOTOS = 12;
const MAX_VIDEOS = 6;

function getDefaultImageForCategory(category: string): string {
  if (category === 'viagens_aviao') return lotFlightTicketImg;
  if (category === 'viagens_onibus') return lotBusTravelImg;
  if (category === 'imoveis' || category === 'terrenos') return lotApartmentImg;
  if (category === 'veiculos') return lotSuvImg;
  if (category === 'antiguidades') return lotAntiqueVaseImg;
  return lotNewSmartphoneImg;
}

interface LotMediaEditorProps {
  initialLot?: AuctionLot | null;
  mode: 'admin' | 'seller';
  ownerId?: string;
  ownerName?: string;
  onSave: (lot: AuctionLot, isEdit: boolean) => void;
  onCancel?: () => void;
  onNotify: (msg: string) => void;
}

export default function LotMediaEditor({
  initialLot,
  mode,
  ownerId,
  ownerName,
  onSave,
  onCancel,
  onNotify,
}: LotMediaEditorProps) {
  const isEdit = Boolean(initialLot);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('novos');
  const [condition, setCondition] = useState<LotCondition>('novo');
  const [modality, setModality] = useState('Empresas');
  const [stateUf, setStateUf] = useState('SP');
  const [city, setCity] = useState('');
  const [evalPrice, setEvalPrice] = useState('1000');
  const [initialPrice, setInitialPrice] = useState('1');
  const [minIncrement, setMinIncrement] = useState('10');
  const [shippingNote, setShippingNote] = useState('');
  const [releaseDay, setReleaseDay] = useState<CycleDay>(15);
  const [status, setStatus] = useState<LotStatus>('breve');
  const [travelOrigin, setTravelOrigin] = useState('');
  const [travelDest, setTravelDest] = useState('');
  const [photos, setPhotos] = useState<LotGalleryItem[]>([]);
  const [videos, setVideos] = useState<LotVideoItem[]>([]);
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');

  useEffect(() => {
    if (initialLot) {
      setTitle(initialLot.title);
      setDescription(initialLot.description);
      setCategory(initialLot.category);
      setCondition(initialLot.condition);
      setModality(initialLot.modality);
      setStateUf(initialLot.state);
      setCity(initialLot.city);
      setEvalPrice(String(initialLot.evaluationPrice));
      setInitialPrice(String(initialLot.initialPrice));
      setMinIncrement(String(initialLot.minIncrement));
      setShippingNote(initialLot.shippingNote ?? '');
      setReleaseDay(initialLot.releaseDay ?? (initialLot.releaseWindow === '30 dias' ? 30 : 15));
      setStatus(initialLot.status);
      setTravelOrigin(initialLot.travelInfo?.origin ?? '');
      setTravelDest(initialLot.travelInfo?.destination ?? '');
      setPhotos(
        initialLot.gallery?.length
          ? initialLot.gallery
          : [{src: initialLot.image, alt: initialLot.imageAlt || initialLot.title}],
      );
      setVideos(initialLot.videos ?? []);
    } else {
      setTitle('');
      setDescription('');
      setCategory('novos');
      setCondition('novo');
      setModality('Empresas');
      setStateUf('SP');
      setCity('');
      setEvalPrice('1000');
      setInitialPrice('1');
      setMinIncrement('10');
      setShippingNote('');
      setReleaseDay(15);
      setStatus('breve');
      setTravelOrigin('');
      setTravelDest('');
      setPhotos([]);
      setVideos([]);
    }
  }, [initialLot]);

  const isTravel = category === 'viagens_aviao' || category === 'viagens_onibus';
  const info15 = getCycleDateInfo(15);
  const info30 = getCycleDateInfo(30);
  const selectedCycleInfo = releaseDay === 15 ? info15 : info30;
  const selectedCycleDate = selectedCycleInfo.isoDate;

  const handlePhotoFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      onNotify(`Limite máximo de ${MAX_PHOTOS} fotos por lote.`);
      return;
    }
    const chosen = files.slice(0, room);
    chosen.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [
            ...prev,
            {src: reader.result as string, alt: title.trim() || file.name},
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
    onNotify(`${chosen.length} foto(s) adicionada(s) ao lote!`);
  };

  const handleAddPhotoUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    if (photos.length >= MAX_PHOTOS) {
      onNotify(`Limite máximo de ${MAX_PHOTOS} fotos por lote.`);
      return;
    }
    setPhotos((prev) => [...prev, {src: url, alt: title.trim() || 'Foto do lote'}]);
    setPhotoUrlInput('');
  };

  const handleMakeCover = (index: number) => {
    setPhotos((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const picked = prev[index];
      return [picked, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVideoFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    const room = MAX_VIDEOS - videos.length;
    if (room <= 0) {
      onNotify(`Limite máximo de ${MAX_VIDEOS} vídeos por lote.`);
      return;
    }
    const chosen = files.slice(0, room);
    chosen.forEach((file) => {
      const url = URL.createObjectURL(file);
      setVideos((prev) => [
        ...prev,
        {
          id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          src: url,
          title: file.name.replace(/\.[^.]+$/, ''),
        },
      ]);
    });
    e.target.value = '';
    onNotify(`${chosen.length} vídeo(s) anexado(s) nesta sessão! (Para salvar permanente use URL MP4.)`);
  };

  const handleAddVideoUrl = () => {
    const url = videoUrlInput.trim();
    if (!url) return;
    if (videos.length >= MAX_VIDEOS) {
      onNotify(`Limite máximo de ${MAX_VIDEOS} vídeos por lote.`);
      return;
    }
    setVideos((prev) => [
      ...prev,
      {
        id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        src: url,
        title: videoTitleInput.trim() || `Vídeo ${prev.length + 1}`,
      },
    ]);
    setVideoUrlInput('');
    setVideoTitleInput('');
  };

  const handleRemoveVideo = (id: string) => {
    setVideos((prev) => prev.filter((v) => v.id !== id));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      onNotify('Digite um título com pelo menos 4 caracteres.');
      return;
    }

    const evalNum = Math.max(10, Number(evalPrice) || 100);
    const startPrice = isEdit
      ? Math.max(1, Number(initialPrice) || 1)
      : 1;
    const minInc = Math.max(1, Number(minIncrement) || (evalNum >= 5000 ? 50 : 5));
    const fallbackImg = getDefaultImageForCategory(category);
    const finalGallery: LotGalleryItem[] =
      photos.length > 0
        ? photos.map((p, idx) => ({src: p.src, alt: p.alt || `${title.trim()} (${idx + 1})`}))
        : [{src: fallbackImg, alt: title.trim()}];

    // Regra obrigatória: NÃO existe publicação imediata. Todo lote entra sempre no próximo dia útil 15 ou 30.
    const cycleDate = selectedCycleDate;
    const windowIso = buildCycleWindow(cycleDate);
    const nextStatus: LotStatus = isEdit && mode === 'admin' ? status : 'breve';
    const opensAt = windowIso.opensAt;
    const closesAt = windowIso.closesAt;

    const endsInSeconds = Math.max(
      0,
      Math.floor(
        ((nextStatus === 'breve' ? new Date(opensAt).getTime() : new Date(closesAt).getTime()) -
          Date.now()) /
          1000,
      ),
    );

    const codeNum = Math.floor(900 + Math.random() * 99);
    const lotObj: AuctionLot = {
      ...(initialLot ?? {}),
      id: initialLot?.id ?? `lote-${Date.now()}`,
      code: initialLot?.code ?? `AJ-2027-0${codeNum}`,
      title: title.trim(),
      category,
      condition,
      modality,
      city: city.trim() || stateUf,
      state: stateUf,
      address: `${city.trim() || 'Centro'} · ${stateUf}`,
      initialPrice: startPrice,
      currentPrice: isEdit ? Math.max(startPrice, initialLot?.currentPrice ?? startPrice) : startPrice,
      evaluationPrice: evalNum,
      minIncrement: minInc,
      depositAmount: initialLot?.depositAmount ?? 0,
      estimatedFee: initialLot?.estimatedFee ?? 0,
      shippingNote:
        shippingNote.trim() ||
        (isTravel
          ? 'Envio digital por e-mail após confirmação'
          : 'Retirada ou frete informado antes da confirmação'),
      marketDiscount: initialLot?.isRelance
        ? `Relance 50% · Inicial ${startPrice.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})}`
        : `Ciclo dia ${releaseDay} (${formatShortBrDate(cycleDate)})`,
      releaseWindow: releaseDay === 30 ? '30 dias' : '15 dias',
      releaseDay,
      scheduledDate: cycleDate,
      opensAt,
      closesAt,
      publishMode: 'agendado',
      bids: initialLot?.bids ?? 0,
      registeredCount: initialLot?.registeredCount ?? 1,
      viewsCount: initialLot?.viewsCount ?? 1,
      status: nextStatus,
      endsInSeconds,
      needsRepublish: nextStatus === 'encerrado' ? initialLot?.needsRepublish : false,
      ownerId: initialLot?.ownerId ?? ownerId,
      ownerName: initialLot?.ownerName ?? ownerName,
      image: finalGallery[0].src,
      imageAlt: finalGallery[0].alt,
      gallery: finalGallery,
      videos,
      description:
        description.trim() ||
        `Lote cadastrado com ciclo oficial do dia ${releaseDay} (${formatShortBrDate(cycleDate)}), abertura às 00:01 e encerramento às 23:59.`,
      specs: [
        {label: 'Lance inicial', value: startPrice.toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'})},
        {label: 'Ciclo oficial', value: `Dia ${releaseDay} · 00:01–23:59`},
        {label: 'Data programada', value: formatShortBrDate(cycleDate)},
        {label: 'Fotos / Vídeos', value: `${finalGallery.length} foto(s) · ${videos.length} vídeo(s)`},
        {label: 'Estado', value: stateUf},
      ],
      bidHistory: initialLot?.bidHistory ?? [],
      ...(isTravel
        ? {
            travelInfo: {
              origin: travelOrigin.trim() || 'Capitais participantes',
              destination: travelDest.trim() || 'Destino nacional',
              travelDates: 'Conforme regras do voucher',
              rescheduleRule: '1 remarcação com antecedência mínima',
            },
          }
        : {}),
    };

    onSave(lotObj, isEdit);
    if (!isEdit) {
      setTitle('');
      setDescription('');
      setCity('');
      setShippingNote('');
      setTravelOrigin('');
      setTravelDest('');
      setPhotos([]);
      setVideos([]);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl p-4 shadow-[0_2px_12px_rgba(11,59,140,0.05)] space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-extrabold text-[#0b3b8c]">
          {isEdit
            ? `Corrigir lote ${initialLot?.code ?? ''}`
            : 'Cadastrar lote · próximo dia útil 15 ou 30'}
        </h2>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-8 px-2.5 rounded-lg text-xs font-bold text-[#5a6577] hover:bg-[#f3f5f7] inline-flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Cancelar
          </button>
        )}
      </div>

      {/* Sync Banner: ONLY next business day 15 or 30 (00:01–23:59) */}
      <div className="rounded-xl bg-[#e8eef8] border border-[#0b3b8c]/20 p-3 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-[11px] font-extrabold text-[#0b3b8c] flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            Agendamento obrigatório no próximo dia útil 15 ou 30 (00:01–23:59)
          </p>
          <span className="px-2 py-0.5 rounded bg-[#0b3b8c] text-white text-[9px] font-extrabold uppercase">
            Sem publicação imediata
          </span>
        </div>
        <p className="text-[11px] text-[#394558]">
          Nenhum lote entra no ar antes da data oficial do ciclo. Se dia 15 ou 30 cair em sábado ou domingo, o sistema move automaticamente para a segunda-feira seguinte.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setReleaseDay(15)}
            className={`p-2.5 rounded-xl text-xs font-bold border cursor-pointer text-left ${
              releaseDay === 15
                ? 'bg-[#0b3b8c] text-white border-[#0b3b8c]'
                : 'bg-white text-[#394558] border-[#d3dce9]'
            }`}
          >
            <p className="font-extrabold">Ciclo Dia 15 · {formatShortBrDate(info15.isoDate)}</p>
            <p className={`text-[10px] font-normal ${releaseDay === 15 ? 'text-white/85' : 'text-[#5a6577]'}`}>
              {info15.weekdayName}
              {info15.rolledFromWeekend ? ' (ajustado de fim de semana)' : ''} · 00:01–23:59
            </p>
          </button>
          <button
            type="button"
            onClick={() => setReleaseDay(30)}
            className={`p-2.5 rounded-xl text-xs font-bold border cursor-pointer text-left ${
              releaseDay === 30
                ? 'bg-[#0b3b8c] text-white border-[#0b3b8c]'
                : 'bg-white text-[#394558] border-[#d3dce9]'
            }`}
          >
            <p className="font-extrabold">Ciclo Dia 30 · {formatShortBrDate(info30.isoDate)}</p>
            <p className={`text-[10px] font-normal ${releaseDay === 30 ? 'text-white/85' : 'text-[#5a6577]'}`}>
              {info30.weekdayName}
              {info30.rolledFromWeekend ? ' (ajustado de fim de semana)' : ''} · 00:01–23:59
            </p>
          </button>
        </div>
      </div>

      {/* Main fields */}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Título do lote (ex.: Notebook Novo 16GB Lacrado)"
        className="w-full h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs"
      />

      <textarea
        rows={3}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Descrição detalhada, estado de conservação, itens inclusos, regras de retirada..."
        className="w-full p-3 rounded-xl border border-[#e2e7ef] text-xs resize-y"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 px-2.5 rounded-xl border border-[#e2e7ef] bg-white text-xs"
        >
          {DEFAULT_CATEGORY_AVAILABILITY.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value as LotCondition)}
          className="h-10 px-2.5 rounded-xl border border-[#e2e7ef] bg-white text-xs"
        >
          <option value="novo">Novo</option>
          <option value="usado">Usado</option>
          <option value="antiguidade">Antiguidade</option>
        </select>
        <select
          value={modality}
          onChange={(e) => setModality(e.target.value)}
          className="h-10 px-2.5 rounded-xl border border-[#e2e7ef] bg-white text-xs col-span-2 sm:col-span-1"
        >
          <option value="Empresas">Empresas</option>
          <option value="Judicial">Judicial</option>
          <option value="Públicos">Públicos</option>
          <option value="Falências">Falências</option>
          <option value="Bancos">Bancos</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <select
          value={stateUf}
          onChange={(e) => setStateUf(e.target.value)}
          className="h-10 px-2.5 rounded-xl border border-[#e2e7ef] bg-white text-xs"
        >
          {BRAZIL_STATES.map((st) => (
            <option key={st.uf} value={st.uf}>
              {st.uf} — {st.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Cidade"
          className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs"
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="block text-[10px] font-bold text-[#5a6577] mb-1">
            Valor estimado (R$)
          </label>
          <input
            type="number"
            min={10}
            value={evalPrice}
            onChange={(e) => setEvalPrice(e.target.value)}
            className="w-full h-10 px-2.5 rounded-xl border border-[#e2e7ef] text-xs tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#5a6577] mb-1">
            Lance inicial (R$)
          </label>
          <input
            type="number"
            min={1}
            disabled={!isEdit}
            value={initialPrice}
            onChange={(e) => setInitialPrice(e.target.value)}
            className="w-full h-10 px-2.5 rounded-xl border border-[#e2e7ef] disabled:bg-[#f3f5f7] text-xs tabular-nums"
          />
        </div>
        <div>
          <label className="block text-[10px] font-bold text-[#5a6577] mb-1">
            Incremento mín. (R$)
          </label>
          <input
            type="number"
            min={1}
            value={minIncrement}
            onChange={(e) => setMinIncrement(e.target.value)}
            className="w-full h-10 px-2.5 rounded-xl border border-[#e2e7ef] text-xs tabular-nums"
          />
        </div>
      </div>

      <input
        type="text"
        value={shippingNote}
        onChange={(e) => setShippingNote(e.target.value)}
        placeholder="Entrega / retirada (ex.: Envio para todo o Brasil ou retirada no local)"
        className="w-full h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs"
      />

      {isEdit && mode === 'admin' && (
        <div>
          <label className="block text-[10px] font-bold text-[#5a6577] mb-1">
            Situação atual (correção Admin)
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as LotStatus)}
            className="w-full h-10 px-2.5 rounded-xl border border-[#e2e7ef] bg-white text-xs font-bold"
          >
            <option value="breve">Agendado (em divulgação · abre às 00:01)</option>
            <option value="ativo">Em andamento (ativo agora)</option>
            <option value="encerrado">Encerrado</option>
          </select>
        </div>
      )}

      {isTravel && (
        <div className="grid grid-cols-2 gap-2.5">
          <input
            type="text"
            value={travelOrigin}
            onChange={(e) => setTravelOrigin(e.target.value)}
            placeholder="Origem (ex.: São Paulo)"
            className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs"
          />
          <input
            type="text"
            value={travelDest}
            onChange={(e) => setTravelDest(e.target.value)}
            placeholder="Destino (ex.: Fortaleza)"
            className="h-10 px-3 rounded-xl border border-[#e2e7ef] text-xs"
          />
        </div>
      )}

      {/* MULTIPLE PHOTOS */}
      <div className="rounded-xl border border-[#e2e7ef] p-3 space-y-2.5 bg-[#f8fafc]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#17202e] inline-flex items-center gap-1.5">
            <ImagePlus className="w-4 h-4 text-[#008744]" />
            Fotos do lote ({photos.length}/{MAX_PHOTOS})
          </p>
          <label className="h-8 px-3 rounded-lg bg-[#008744] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Enviar várias fotos
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoFiles}
              className="hidden"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={photoUrlInput}
            onChange={(e) => setPhotoUrlInput(e.target.value)}
            placeholder="Ou cole a URL de uma foto (https://...)"
            className="flex-1 h-9 px-3 rounded-lg border border-[#e2e7ef] bg-white text-xs"
          />
          <button
            type="button"
            onClick={handleAddPhotoUrl}
            className="h-9 px-3 rounded-lg bg-[#0b3b8c] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Foto
          </button>
        </div>

        {photos.length === 0 ? (
          <p className="text-[11px] text-[#5a6577]">
            Adicione quantas fotos quiser (até {MAX_PHOTOS}). Se não enviar nenhuma, será usada a foto padrão da categoria.
          </p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {photos.map((photo, idx) => (
              <div
                key={`${photo.src.slice(0, 24)}-${idx}`}
                className="relative aspect-[4/3] rounded-lg overflow-hidden border border-[#d3dce9] bg-white group"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="w-full h-full object-cover"
                />
                {idx === 0 && (
                  <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#f4b400] text-[#17202e] text-[9px] font-extrabold">
                    Capa
                  </span>
                )}
                <div className="absolute top-1 right-1 flex gap-1">
                  {idx !== 0 && (
                    <button
                      type="button"
                      title="Definir como capa"
                      onClick={() => handleMakeCover(idx)}
                      className="w-6 h-6 rounded-md bg-black/60 text-[#ffd54f] flex items-center justify-center cursor-pointer"
                    >
                      <Star className="w-3 h-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="Remover foto"
                    onClick={() => handleRemovePhoto(idx)}
                    className="w-6 h-6 rounded-md bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MULTIPLE VIDEOS */}
      <div className="rounded-xl border border-[#e2e7ef] p-3 space-y-2.5 bg-[#f8fafc]">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-[#17202e] inline-flex items-center gap-1.5">
            <Film className="w-4 h-4 text-[#0b3b8c]" />
            Vídeos do lote ({videos.length}/{MAX_VIDEOS})
          </p>
          <label className="h-8 px-3 rounded-lg bg-[#0b3b8c] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            Enviar vídeos
            <input
              type="file"
              accept="video/*"
              multiple
              onChange={handleVideoFiles}
              className="hidden"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={videoTitleInput}
            onChange={(e) => setVideoTitleInput(e.target.value)}
            placeholder="Título (ex.: Visão externa)"
            className="h-9 px-3 rounded-lg border border-[#e2e7ef] bg-white text-xs"
          />
          <input
            type="url"
            value={videoUrlInput}
            onChange={(e) => setVideoUrlInput(e.target.value)}
            placeholder="URL do vídeo MP4/WebM (https://...)"
            className="h-9 px-3 rounded-lg border border-[#e2e7ef] bg-white text-xs"
          />
          <button
            type="button"
            onClick={handleAddVideoUrl}
            className="h-9 px-3 rounded-lg bg-[#008744] text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar vídeo
          </button>
        </div>

        {videos.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {videos.map((vid) => (
              <div
                key={vid.id}
                className="rounded-lg overflow-hidden border border-[#d3dce9] bg-white p-2 space-y-1.5"
              >
                <video
                  src={vid.src}
                  controls
                  preload="metadata"
                  className="w-full aspect-video rounded bg-black object-cover"
                />
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#17202e] truncate">
                    {vid.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleRemoveVideo(vid.id)}
                    className="h-6 px-2 rounded bg-[#fef3f2] text-[#b42318] text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <button
        type="submit"
        className="w-full h-11 rounded-xl bg-[#008744] hover:bg-[#006633] text-white text-xs font-extrabold cursor-pointer"
      >
        {isEdit
          ? 'Salvar correções do lote'
          : `Agendar para Dia ${releaseDay} útil (${formatShortBrDate(selectedCycleDate)} · 00:01–23:59)`}
      </button>
    </form>
  );
}
