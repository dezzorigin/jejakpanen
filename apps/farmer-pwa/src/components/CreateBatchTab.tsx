import { useState } from "react";
import { Calendar, ChevronDown, Scale, Sprout } from "lucide-react";
import {
  PROCESS_METHOD_LABELS,
  PROCESS_METHODS,
  VARIETY_PRESETS,
  type BatchDTO,
  type FarmerProfile,
  type ProcessMethod,
} from "@jejakpanen/shared";
import { createBatchOfflineAware } from "@/lib/api";

interface CreateBatchTabProps {
  farmer: FarmerProfile;
  onCreated: (batch: BatchDTO, queuedOffline: boolean) => void;
}

const CUSTOM_VARIETY = "__custom__";

export function CreateBatchTab({ farmer, onCreated }: CreateBatchTabProps) {
  const [varietyChoice, setVarietyChoice] = useState<string>(VARIETY_PRESETS[0]);
  const [customVariety, setCustomVariety] = useState<string>("");
  const [processMethod, setProcessMethod] = useState<ProcessMethod>("honey");
  const [harvestDate, setHarvestDate] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [cherryWeightKg, setCherryWeightKg] = useState<string>("100");
  const [notes, setNotes] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resolvedVariety =
    varietyChoice === CUSTOM_VARIETY
      ? customVariety.trim()
      : varietyChoice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resolvedVariety || resolvedVariety.length < 2) {
      setError("Masukkan nama varietas kopi minimal 2 karakter.");
      return;
    }
    const weight = Number(cherryWeightKg);
    if (!Number.isFinite(weight) || weight < 0.5) {
      setError("Masukkan estimasi bobot ceri minimal 0.5 kg.");
      return;
    }

    setBusy(true);
    try {
      const { batch, queuedOffline } = await createBatchOfflineAware(farmer, {
        variety: resolvedVariety,
        processMethod,
        harvestDate,
        cherryWeightKg: weight,
        notes: notes.trim(),
      });
      onCreated(batch, queuedOffline);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat batch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F4F6F4] px-4 pb-32 pt-6">
      <header className="px-1">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DFF1E4] px-3 py-1 text-xs font-bold text-[#17452B]">
          <Sprout className="h-3.5 w-3.5" /> Tahap Awal di Kebun
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-[#111613]">
          Mulai Batch Panen
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-[#5E6B62]">
          Cukup isi info panen hari ini. Foto Petik, Olah & Jemur, hingga Kemas
          bisa dicatat bertahap di halaman berikutnya.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mt-5 space-y-5 rounded-[28px] bg-white p-5 shadow-xs ring-1 ring-black/5"
      >
        {error && (
          <div
            role="alert"
            className="rounded-[16px] bg-[#FEECEB] px-3.5 py-2.5 text-xs font-semibold text-[#B42318]"
          >
            {error}
          </div>
        )}

        {/* 1. Varietas Kopi — Clean Dropdown */}
        <div>
          <label
            htmlFor="variety-select"
            className="block text-xs font-bold text-[#111613]"
          >
            Varietas Kopi
          </label>
          <div className="relative mt-1.5">
            <select
              id="variety-select"
              value={varietyChoice}
              onChange={(e) => setVarietyChoice(e.target.value)}
              className="w-full appearance-none [-moz-appearance:none] [-webkit-appearance:none] rounded-[16px] bg-[#EFF2F0] py-3 pl-4 pr-10 text-sm font-semibold text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
            >
              {VARIETY_PRESETS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
              <option value={CUSTOM_VARIETY}>Lainnya (ketik manual)…</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B62]" />
          </div>
          {varietyChoice === CUSTOM_VARIETY && (
            <input
              type="text"
              required
              value={customVariety}
              onChange={(e) => setCustomVariety(e.target.value)}
              placeholder="Contoh: Arabika P88 / Catimor"
              className="mt-2.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-2.5 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
            />
          )}
        </div>

        {/* 2. Metode Olahan */}
        <div>
          <label className="block text-xs font-bold text-[#111613]">
            Rencana Metode Olahan
          </label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PROCESS_METHODS.map((m) => {
              const active = processMethod === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setProcessMethod(m)}
                  className={`rounded-[16px] px-3.5 py-3 text-left text-xs font-bold transition ${
                    active
                      ? "bg-[#2E8B47] text-white shadow-sm"
                      : "bg-[#EFF2F0] text-[#111613]"
                  }`}
                >
                  {PROCESS_METHOD_LABELS[m]}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Tanggal & Estimasi Bobot */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-[#111613]">
              <Calendar className="h-3.5 w-3.5 text-[#2E8B47]" /> Tanggal Petik
            </label>
            <input
              type="date"
              required
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-3.5 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-xs font-bold text-[#111613]">
              <Scale className="h-3.5 w-3.5 text-[#2E8B47]" /> Bobot Ceri (kg)
            </label>
            <input
              type="number"
              required
              min="0.5"
              step="0.5"
              value={cherryWeightKg}
              onChange={(e) => setCherryWeightKg(e.target.value)}
              className="jp-num mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-3.5 py-3 text-sm font-bold text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
            />
          </div>
        </div>

        {/* 4. Catatan Singkat */}
        <div>
          <label className="block text-xs font-bold text-[#111613]">
            Catatan Awal (Opsional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Petik merah blok selatan, cuaca cerah"
            className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
          />
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-[#17452B] px-5 py-3.5 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
        >
          {busy ? "Menyimpan Batch…" : "Buat Batch & Mulai Tahap Petik"}
        </button>
      </form>
    </div>
  );
}
