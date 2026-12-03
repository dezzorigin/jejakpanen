import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  Plus,
  QrCode,
  X,
  XCircle,
} from "lucide-react";
import {
  PROCESS_METHOD_LABELS,
  type BatchDTO,
  type BatchStageDTO,
} from "@jejakpanen/shared";
import {
  addCustomStage,
  buildBuyerQrUrl,
  updateStageOfflineAware,
} from "@/lib/api";
import { captureCurrentGps, compressFarmPhoto } from "@/lib/image";
import { LiveCameraModal } from "@/components/LiveCameraModal";

const FALLBACK_HERO = "/coffee-farm-bg.jpg";

interface BatchDetailViewProps {
  batch: BatchDTO;
  onBack: () => void;
  onUpdated: (batch: BatchDTO, queuedOffline?: boolean) => void;
  onToast: (msg: string) => void;
}

export function BatchDetailView({
  batch,
  onBack,
  onUpdated,
  onToast,
}: BatchDetailViewProps) {
  const defaultStageId =
    batch.stages.find((s) => s.status === "berjalan")?.id ||
    batch.stages[0]?.id ||
    null;

  const [editingStageId, setEditingStageId] = useState<string | null>(
    defaultStageId
  );
  const [notes, setNotes] = useState("");
  const [photoBlob, setPhotoBlob] = useState<Blob | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoSizeKb, setPhotoSizeKb] = useState<number | null>(null);
  const [gps, setGps] = useState<{ lat: number; lng: number } | null>(null);
  const [moisturePct, setMoisturePct] = useState<string>("");
  const [dryingDays, setDryingDays] = useState<string>("");
  const [defectPct, setDefectPct] = useState<string>("");
  const [greenWeightKg, setGreenWeightKg] = useState<string>("");
  const [pricePerKg, setPricePerKg] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Add custom stage modal
  const [addingCustom, setAddingCustom] = useState(false);
  const [customTitle, setCustomTitle] = useState("");

  // QR modal + incomplete warning (Layar D in HCI report)
  const [showQr, setShowQr] = useState(false);
  const [showIncompleteWarn, setShowIncompleteWarn] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const buyerUrl = useMemo(() => buildBuyerQrUrl(batch.code), [batch.code]);

  const activeStage: BatchStageDTO | null = useMemo(
    () => batch.stages.find((s) => s.id === editingStageId) ?? null,
    [batch.stages, editingStageId]
  );

  useEffect(() => {
    if (!activeStage) return;
    setNotes(activeStage.notes || "");
    setPhotoBlob(null);
    setPhotoPreview(activeStage.photoUrl);
    setPhotoSizeKb(null);
    setGps(
      activeStage.photoLat != null && activeStage.photoLng != null
        ? { lat: activeStage.photoLat, lng: activeStage.photoLng }
        : { lat: batch.farmer.farmLat, lng: batch.farmer.farmLng }
    );
    setMoisturePct(
      batch.quality?.moisturePct != null ? String(batch.quality.moisturePct) : ""
    );
    setDryingDays(
      batch.quality?.dryingDays != null ? String(batch.quality.dryingDays) : ""
    );
    setDefectPct(
      batch.quality?.defectPct != null ? String(batch.quality.defectPct) : ""
    );
    setGreenWeightKg(
      batch.greenWeightKg != null ? String(batch.greenWeightKg) : ""
    );
    setPricePerKg(batch.pricePerKg != null ? String(batch.pricePerKg) : "");
  }, [activeStage?.id]);

  useEffect(() => {
    if (!showQr) return;
    QRCode.toDataURL(buyerUrl, {
      width: 520,
      margin: 2,
      color: { dark: "#17452B", light: "#FFFFFF" },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(null));
  }, [showQr, buyerUrl]);

  const heroPhoto = useMemo(() => {
    const withPhoto = [...batch.stages].reverse().find((s) => s.photoUrl);
    return withPhoto?.photoUrl || FALLBACK_HERO;
  }, [batch.stages]);

  const completedCount = batch.stages.filter((s) => s.status === "selesai").length;
  const progressPct = Math.round(
    (completedCount / Math.max(1, batch.stages.length)) * 100
  );

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressFarmPhoto(file);
      setPhotoBlob(compressed.blob);
      setPhotoPreview(compressed.previewUrl);
      setPhotoSizeKb(Math.round(compressed.sizeBytes / 1024));
      onToast(`Foto dikompresi (${Math.round(compressed.sizeBytes / 1024)} KB)`);
      // Auto-try GPS on photo capture
      captureCurrentGps()
        .then((r) => setGps({ lat: r.lat, lng: r.lng }))
        .catch(() => {});
    } catch {
      onToast("Gagal memproses foto.");
    }
  };

  const handleCaptureGps = async () => {
    try {
      const r = await captureCurrentGps();
      setGps({ lat: r.lat, lng: r.lng });
      onToast(`GPS terkunci: ${r.lat}, ${r.lng}`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal mengambil GPS.");
    }
  };

  const submitStageStatus = async (status: "selesai" | "berjalan" | "gagal") => {
    if (!activeStage) return;
    if (status === "gagal" && !notes.trim()) {
      onToast("Tulis alasan gagal terlebih dahulu (mis. hujan / berjamur).");
      return;
    }

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        status,
        notes: notes.trim() || null,
        photoLat: gps?.lat ?? null,
        photoLng: gps?.lng ?? null,
      };
      if (activeStage.stageType === "olah_jemur" || activeStage.stageType === "kemas") {
        if (dryingDays !== "") payload.dryingDays = Number(dryingDays);
        if (moisturePct !== "") payload.moisturePct = Number(moisturePct);
      }
      if (activeStage.stageType === "kemas") {
        if (defectPct !== "") payload.defectPct = Number(defectPct);
        if (greenWeightKg !== "") payload.greenWeightKg = Number(greenWeightKg);
        if (pricePerKg !== "") payload.pricePerKg = Number(pricePerKg);
      }

      const { batch: nextBatch, queuedOffline } = await updateStageOfflineAware(
        batch,
        activeStage.id,
        payload,
        photoBlob
      );
      onUpdated(nextBatch, queuedOffline);
      setPhotoBlob(null);

      // Advance accordion to next active stage
      const nextActive = nextBatch.stages.find((s) => s.status === "berjalan");
      setEditingStageId(nextActive ? nextActive.id : null);

      if (status === "selesai" && activeStage.stageType === "kemas") {
        setShowQr(true);
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal menyimpan tahap.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomStage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    setSaving(true);
    try {
      const updated = await addCustomStage(batch.code, customTitle.trim());
      onUpdated(updated, false);
      setCustomTitle("");
      setAddingCustom(false);
      onToast("Tahap tambahan ditambahkan.");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Gagal menambah tahap.");
    } finally {
      setSaving(false);
    }
  };

  const handleCopyBuyerLink = async () => {
    try {
      await navigator.clipboard.writeText(buyerUrl);
      onToast("Tautan verifikasi disalin.");
    } catch {
      onToast("Gagal menyalin tautan.");
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = `QR-${batch.code}.png`;
    a.click();
    onToast("Stiker QR diunduh.");
  };

  return (
    <div className="jp-page-right min-h-dvh bg-[#F4F6F4] pb-12">
      {/* Edge-to-Edge Hero (Reference Screen 2) */}
      <div className="relative h-60 w-full overflow-hidden bg-[#17452B]">
        <img
          src={heroPhoto}
          alt={batch.variety}
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(17,22,19,0.5) 0%, rgba(17,22,19,0.12) 50%, rgba(23,69,43,0.45) 100%)",
          }}
        />

        {/* Sticky Back & QR Buttons */}
        <header className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali"
            className="jp-glass-dark flex h-10 w-10 items-center justify-center rounded-full text-white transition active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (batch.status === "berjalan") {
                setShowIncompleteWarn(true);
              } else {
                setShowQr(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-2 text-xs font-extrabold text-[#17452B] shadow-md transition active:scale-95"
          >
            <QrCode className="h-4 w-4" /> QR Kemasan
          </button>
        </header>

        <div className="absolute bottom-10 left-4">
          <span className="jp-glass-dark jp-mono rounded-full px-3 py-1 text-xs font-semibold text-white">
            {batch.code}
          </span>
        </div>
      </div>

      {/* Overlapping Crisp White Sheet */}
      <main className="jp-sheet relative z-10 -mt-7 px-5 pb-10 pt-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="text-xl font-extrabold text-[#111613]">
              {batch.variety}
            </h1>
            <p className="mt-0.5 text-xs text-[#5E6B62]">
              {PROCESS_METHOD_LABELS[batch.processMethod]} · {batch.cherryWeightKg}{" "}
              kg ceri · Panen {batch.harvestDate}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${
              batch.status === "selesai"
                ? "bg-[#E7F6EC] text-[#1B7A43]"
                : batch.status === "gagal"
                  ? "bg-[#FEECEB] text-[#B42318]"
                  : batch.status === "kualitas_rendah"
                    ? "bg-[#FEF4E6] text-[#B4690E]"
                    : "bg-[#E8F1FB] text-[#1D5B9B]"
            }`}
          >
            {batch.status === "selesai"
              ? "Siap QR"
              : batch.status === "gagal"
                ? "Gagal"
                : batch.status === "kualitas_rendah"
                  ? "Kualitas Rendah"
                  : "Berjalan"}
          </span>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#5E6B62]">
          {batch.statusReason}
        </p>

        {/* Horizontal Progress */}
        <div className="mt-4">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-[#111613]">Tahapan Panen</span>
            <span className="jp-num text-[#5E6B62]">
              {completedCount}/{batch.stages.length}
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EFF2F0]">
            <div
              className="h-full rounded-full bg-[#2E8B47] transition-all duration-300"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
        </div>

        {/* Stage Stepper */}
        <section className="mt-5 space-y-3">
          {batch.stages.map((st, idx) => {
            const isOpen = editingStageId === st.id;
            return (
              <div
                key={st.id}
                className={`overflow-hidden rounded-[22px] border transition ${
                  isOpen
                    ? "border-[#2E8B47]/40 bg-white shadow-sm"
                    : "border-black/6 bg-[#F9FAF9]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setEditingStageId(isOpen ? null : st.id)}
                  className="flex w-full items-center justify-between p-4 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                        st.status === "selesai"
                          ? "bg-[#E7F6EC] text-[#1B7A43]"
                          : st.status === "gagal"
                            ? "bg-[#FEECEB] text-[#B42318]"
                            : st.status === "berjalan"
                              ? "bg-[#2E8B47] text-white"
                              : "bg-[#EFF2F0] text-[#5E6B62]"
                      }`}
                    >
                      {st.status === "selesai" ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : st.status === "gagal" ? (
                        <XCircle className="h-4 w-4" />
                      ) : st.status === "berjalan" ? (
                        <Clock className="h-4 w-4" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-[#111613]">
                        {idx + 1}. {st.title}
                      </p>
                      <p className="text-[11px] text-[#5E6B62]">
                        {st.status === "selesai"
                          ? "Tahap selesai"
                          : st.status === "gagal"
                            ? "Ditandai gagal"
                            : st.status === "berjalan"
                              ? "Sedang berlangsung — tap untuk catat"
                              : "Belum dimulai"}
                      </p>
                    </div>
                  </div>
                  {st.photoUrl && (
                    <img
                      src={st.photoUrl}
                      alt=""
                      className="h-10 w-10 rounded-[10px] object-cover"
                    />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-3.5 border-t border-black/5 px-4 pb-4 pt-3">
                    {/* Real Camera / Photo Upload */}
                    <div>
                      <label className="block text-xs font-bold text-[#111613]">
                        Bukti Foto Kebun (Kompresi Otomatis)
                      </label>
                      {photoPreview && (
                        <div className="relative mt-2 overflow-hidden rounded-[16px]">
                          <img
                            src={photoPreview}
                            alt={`Foto ${st.title}`}
                            className="h-40 w-full object-cover"
                          />
                          {photoSizeKb && (
                            <span className="jp-glass-dark absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white">
                              {photoSizeKb} KB
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setCameraOpen(true)}
                          className="flex items-center justify-center gap-1.5 rounded-[16px] bg-[#17452B] py-3 text-xs font-bold text-white shadow-xs transition active:scale-[0.98]"
                        >
                          <Camera className="h-4 w-4" /> Kamera Langsung
                        </button>
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-[#2E8B47]/50 bg-[#DFF1E4]/45 py-3 text-xs font-bold text-[#17452B]">
                          Pilih Galeri
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handlePhotoFile}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    {/* GPS Geotag */}
                    <div className="flex items-center justify-between rounded-[14px] bg-[#EFF2F0] px-3.5 py-2.5">
                      <span className="jp-mono text-[11px] text-[#111613]">
                        {gps
                          ? `${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}`
                          : "Koordinat belum terkunci"}
                      </span>
                      <button
                        type="button"
                        onClick={handleCaptureGps}
                        className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#17452B] shadow-2xs"
                      >
                        <MapPin className="h-3 w-3" /> Geotag
                      </button>
                    </div>

                    {/* Stage-specific honest farm metrics */}
                    {(st.stageType === "olah_jemur" || st.stageType === "kemas") && (
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5E6B62]">
                            Durasi Jemur (hari)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={dryingDays}
                            onChange={(e) => setDryingDays(e.target.value)}
                            placeholder="Opsional"
                            className="jp-num mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-3 py-2.5 text-sm text-[#111613] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5E6B62]">
                            Kadar Air (%)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={moisturePct}
                            onChange={(e) => setMoisturePct(e.target.value)}
                            placeholder="Ideal ≤ 12.5"
                            className="jp-num mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-3 py-2.5 text-sm text-[#111613] outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {st.stageType === "kemas" && (
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5E6B62]">
                            Cacat (%)
                          </label>
                          <input
                            type="number"
                            step="0.1"
                            value={defectPct}
                            onChange={(e) => setDefectPct(e.target.value)}
                            placeholder="≤ 5"
                            className="jp-num mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-2.5 py-2.5 text-xs text-[#111613] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5E6B62]">
                            Hasil (kg)
                          </label>
                          <input
                            type="number"
                            step="0.5"
                            value={greenWeightKg}
                            onChange={(e) => setGreenWeightKg(e.target.value)}
                            placeholder="Green bean"
                            className="jp-num mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-2.5 py-2.5 text-xs text-[#111613] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5E6B62]">
                            Harga/kg (Rp)
                          </label>
                          <input
                            type="number"
                            step="1000"
                            value={pricePerKg}
                            onChange={(e) => setPricePerKg(e.target.value)}
                            placeholder="135000"
                            className="jp-num mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-2.5 py-2.5 text-xs text-[#111613] outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Notes */}
                    <div>
                      <label className="block text-xs font-bold text-[#111613]">
                        Catatan Tahap
                      </label>
                      <textarea
                        rows={2}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Cuaca, kondisi buah, atau alasan jika gagal…"
                        className="mt-1 w-full rounded-[14px] bg-[#EFF2F0] px-3.5 py-2.5 text-xs text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitStageStatus("selesai")}
                        className="flex-1 rounded-full bg-[#17452B] py-3 text-xs font-extrabold text-white shadow-xs transition active:scale-[0.98] disabled:opacity-60"
                      >
                        {saving ? "Menyimpan…" : "Selesaikan Tahap"}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => submitStageStatus("gagal")}
                        className="inline-flex items-center gap-1 rounded-full bg-[#FEECEB] px-3.5 py-3 text-xs font-bold text-[#B42318]"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" /> Gagal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Add Optional Custom Stage */}
        {!addingCustom ? (
          <button
            type="button"
            onClick={() => setAddingCustom(true)}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EFF2F0] py-3 text-xs font-bold text-[#111613]"
          >
            <Plus className="h-4 w-4" /> Tambah Tahap Opsional (Sortasi / Hulling)
          </button>
        ) : (
          <form
            onSubmit={handleAddCustomStage}
            className="mt-4 flex gap-2 rounded-[20px] bg-[#EFF2F0] p-2.5"
          >
            <input
              type="text"
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Contoh: Fermentasi 24 Jam"
              className="flex-1 rounded-full bg-white px-3.5 py-2 text-xs text-[#111613] outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#17452B] px-4 py-2 text-xs font-bold text-white"
            >
              Tambah
            </button>
            <button
              type="button"
              onClick={() => setAddingCustom(false)}
              className="rounded-full bg-white px-3 py-2 text-xs font-bold text-[#5E6B62]"
            >
              Batal
            </button>
          </form>
        )}
      </main>

      {/* Incomplete Stage Warning Modal (Layar D in HCI Report) */}
      {showIncompleteWarn && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B0E0C]/60 p-4 backdrop-blur-xs sm:items-center">
          <div className="jp-page-up w-full max-w-[400px] rounded-[28px] bg-white p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEF4E6] text-[#B4690E]">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-[#111613]">
                  Tahapan Batch Belum Lengkap
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#5E6B62]">
                  Selesaikan seluruh tahap inti (Petik, Olah & Jemur, Kualitas &
                  Kemas) sebelum mencetak stiker QR kemasan.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 rounded-[18px] bg-[#F4F6F4] p-3.5 text-xs">
              {batch.stages
                .filter((s) => s.status !== "selesai")
                .map((s) => (
                  <p key={s.id} className="font-semibold text-[#111613]">
                    • {s.title}{" "}
                    <span className="font-normal text-[#5E6B62]">
                      ({s.status === "berjalan" ? "sedang berjalan" : "belum dimulai"})
                    </span>
                  </p>
                ))}
            </div>

            <div className="mt-5 space-y-2">
              <button
                type="button"
                onClick={() => setShowIncompleteWarn(false)}
                className="w-full rounded-full bg-[#17452B] py-3 text-xs font-extrabold text-white"
              >
                Lengkapi Tahapan Dulu
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowIncompleteWarn(false);
                  setShowQr(true);
                }}
                className="w-full rounded-full bg-[#EFF2F0] py-2.5 text-xs font-bold text-[#5E6B62]"
              >
                Tetap Lihat Pratinjau QR (Status Berjalan)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Camera Modal (WebRTC + Locked GPS & Timestamp Watermark) */}
      <LiveCameraModal
        open={cameraOpen}
        stageTitle={activeStage?.title || "Tahap"}
        fallbackGps={gps || { lat: batch.farmer.farmLat, lng: batch.farmer.farmLng }}
        onClose={() => setCameraOpen(false)}
        onCaptured={(res) => {
          setPhotoBlob(res.blob);
          setPhotoPreview(res.previewUrl);
          setPhotoSizeKb(res.sizeKb);
          setGps({ lat: res.lat, lng: res.lng });
          onToast(`Foto kamera tersimpan (${res.sizeKb} KB · GPS terkunci)`);
        }}
      />

      {/* QR Packaging Modal (Points strictly to Domain 2 Buyer Web) */}
      {showQr && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0B0E0C]/60 p-4 backdrop-blur-xs sm:items-center">
          <div className="w-full max-w-[400px] rounded-[28px] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#111613]">
                  QR Kemasan Pembeli
                </h2>
                <p className="jp-mono text-xs text-[#5E6B62]">{batch.code}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                aria-label="Tutup modal QR"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF2F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center rounded-[22px] bg-[#F4F6F4] p-5">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code ${batch.code}`}
                  className="h-52 w-52 rounded-[16px] bg-white p-2 shadow-sm"
                />
              ) : (
                <div className="flex h-52 w-52 items-center justify-center text-xs text-[#5E6B62]">
                  Membuat QR…
                </div>
              )}
              <p className="jp-mono mt-3 break-all text-center text-[11px] text-[#5E6B62]">
                {buyerUrl}
              </p>
            </div>

            <p className="mt-3 text-center text-[11px] leading-relaxed text-[#5E6B62]">
              QR ini hanya memuat kode batch ke domain verifikasi terpisah. Data
              diambil langsung dari Cloudflare D1 saat pembeli memindai.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#17452B] py-3 text-xs font-bold text-white"
              >
                <Download className="h-4 w-4" /> Unduh PNG
              </button>
              <button
                type="button"
                onClick={handleCopyBuyerLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EFF2F0] py-3 text-xs font-bold text-[#111613]"
              >
                <Copy className="h-4 w-4" /> Salin Tautan
              </button>
            </div>

            <a
              href={buyerUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-full border border-black/10 py-2.5 text-xs font-bold text-[#17452B]"
            >
              Pratinjau Halaman Pembeli <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
