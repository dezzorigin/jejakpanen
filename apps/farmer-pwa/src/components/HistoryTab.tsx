import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Filter } from "lucide-react";
import {
  PROCESS_METHOD_LABELS,
  type BatchDTO,
  type BatchStatus,
} from "@jejakpanen/shared";

interface HistoryTabProps {
  batches: BatchDTO[];
  onSelectBatch: (batch: BatchDTO) => void;
}

const STATUS_BADGE: Record<
  BatchStatus,
  { label: string; bg: string; fg: string }
> = {
  selesai: { label: "Siap QR", bg: "#E7F6EC", fg: "#1B7A43" },
  berjalan: { label: "Berjalan", bg: "#E8F1FB", fg: "#1D5B9B" },
  kualitas_rendah: { label: "Kualitas Rendah", bg: "#FEF4E6", fg: "#B4690E" },
  gagal: { label: "Gagal", bg: "#FEECEB", fg: "#B42318" },
};

const FILTERS: ReadonlyArray<{ id: "all" | BatchStatus; label: string }> = [
  { id: "all", label: "Semua" },
  { id: "berjalan", label: "Berjalan" },
  { id: "selesai", label: "Siap QR" },
  { id: "kualitas_rendah", label: "Kualitas Rendah" },
  { id: "gagal", label: "Gagal" },
];

export function HistoryTab({ batches, onSelectBatch }: HistoryTabProps) {
  const [filter, setFilter] = useState<"all" | BatchStatus>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return batches;
    return batches.filter((b) => b.status === filter);
  }, [batches, filter]);

  const chartBars = useMemo(() => {
    const recent = batches.slice(0, 7).reverse();
    const maxKg = Math.max(100, ...recent.map((b) => b.cherryWeightKg));
    return recent.map((b) => ({
      id: b.id,
      code: b.code.slice(-3),
      kg: b.cherryWeightKg,
      pct: Math.max(18, Math.round((b.cherryWeightKg / maxKg) * 100)),
      status: b.status,
    }));
  }, [batches]);

  const totalKg = batches.reduce((s, b) => s + b.cherryWeightKg, 0);

  return (
    <div className="min-h-dvh bg-[#F4F6F4] px-4 pb-32 pt-6">
      <header className="px-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#111613]">
          Riwayat & Analitik
        </h1>
        <p className="mt-0.5 text-xs text-[#5E6B62]">
          Seluruh catatan panen tersimpan di Cloudflare D1 dan cache lokal.
        </p>
      </header>

      {/* Growth Rate / Harvest Bar Chart Card (Reference Screen 2 bottom card) */}
      <section className="mt-4 rounded-[28px] bg-white p-5 shadow-xs ring-1 ring-black/5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-bold text-[#5E6B62]">Volume Panen Ceri</p>
            <p className="jp-num mt-1 text-3xl font-extrabold text-[#111613]">
              {totalKg.toLocaleString("id-ID")}
              <span className="ml-1 text-sm font-semibold text-[#5E6B62]">
                kg
              </span>
            </p>
          </div>
          <span className="rounded-full bg-[#2E8B47] px-3 py-1 text-xs font-bold text-white">
            {batches.length} Batch
          </span>
        </div>

        {chartBars.length > 0 && (
          <div className="mt-5 flex h-28 items-end justify-between gap-2.5">
            {chartBars.map((bar) => (
              <div
                key={bar.id}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <div className="relative flex h-20 w-full items-end overflow-hidden rounded-full bg-[#DFF1E4]">
                  <div
                    className="w-full rounded-full transition-all duration-500"
                    style={{
                      height: `${bar.pct}%`,
                      background:
                        bar.status === "gagal"
                          ? "#E11D48"
                          : bar.status === "kualitas_rendah"
                            ? "#D97706"
                            : "#2E8B47",
                    }}
                  />
                </div>
                <span className="jp-mono text-[10px] font-semibold text-[#5E6B62]">
                  #{bar.code}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clean Single-Row Filter Dropdown */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-xs font-bold text-[#5E6B62]">
          Menampilkan <span className="text-[#111613]">{filtered.length}</span>{" "}
          batch
        </p>

        <div className="relative">
          <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#17452B]" />
          <select
            aria-label="Filter status batch"
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | BatchStatus)}
            className="appearance-none [-moz-appearance:none] [-webkit-appearance:none] rounded-full bg-white py-2 pl-9 pr-9 text-xs font-bold text-[#111613] shadow-xs ring-1 ring-black/8 outline-none focus:ring-2 focus:ring-[#2E8B47]"
          >
            {FILTERS.map((f) => {
              const count =
                f.id === "all"
                  ? batches.length
                  : batches.filter((b) => b.status === f.id).length;
              return (
                <option key={f.id} value={f.id}>
                  {f.label} ({count})
                </option>
              );
            })}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B62]" />
        </div>
      </div>

      {/* Batch List */}
      <section className="mt-3 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-[24px] bg-white p-6 text-center text-xs text-[#5E6B62] ring-1 ring-black/5">
            Tidak ada batch pada kategori ini.
          </div>
        ) : (
          filtered.map((b) => {
            const badge = STATUS_BADGE[b.status];
            const thumb = [...b.stages].reverse().find((s) => s.photoUrl)?.photoUrl;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => onSelectBatch(b)}
                className="flex w-full items-center gap-3.5 rounded-[22px] bg-white p-3 text-left shadow-xs ring-1 ring-black/5 transition active:scale-[0.98]"
              >
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[16px] bg-[#EFF2F0]">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={b.variety}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#5E6B62]">
                      {b.code.slice(-3)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="jp-mono truncate text-[11px] font-semibold text-[#5E6B62]">
                      {b.code}
                    </span>
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ background: badge.bg, color: badge.fg }}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm font-extrabold text-[#111613]">
                    {b.variety}
                  </p>
                  <p className="text-[11px] text-[#5E6B62]">
                    {PROCESS_METHOD_LABELS[b.processMethod]} · {b.cherryWeightKg}{" "}
                    kg · {b.harvestDate}
                  </p>
                </div>

                <ChevronRight className="h-4 w-4 shrink-0 text-[#5E6B62]" />
              </button>
            );
          })
        )}
      </section>
    </div>
  );
}
