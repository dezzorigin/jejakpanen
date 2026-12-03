import {
  ArrowRight,
  Cloud,
  CloudOff,
  Leaf,
  Menu,
  Plus,
  QrCode,
  RefreshCw,
  Sprout,
} from "lucide-react";
import {
  PROCESS_METHOD_LABELS,
  type BatchDTO,
  type FarmerProfile,
} from "@jejakpanen/shared";

const FARM_HERO = "/coffee-farm-bg.jpg";

interface DashboardTabProps {
  farmer: FarmerProfile;
  batches: BatchDTO[];
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  onOpenDrawer: () => void;
  onSyncNow: () => void;
  onGoCreate: () => void;
  onGoHistory: () => void;
  onSelectBatch: (batch: BatchDTO) => void;
}

export function DashboardTab({
  farmer,
  batches,
  isOnline,
  pendingCount,
  syncing,
  onOpenDrawer,
  onSyncNow,
  onGoCreate,
  onGoHistory,
  onSelectBatch,
}: DashboardTabProps) {
  const activeBatches = batches.filter((b) => b.status === "berjalan");
  const doneBatches = batches.filter(
    (b) => b.status === "selesai" || b.status === "kualitas_rendah"
  );
  const totalCherryKg = batches.reduce((sum, b) => sum + b.cherryWeightKg, 0);
  const readinessPct = batches.length
    ? Math.round((doneBatches.length / batches.length) * 100)
    : 0;

  return (
    <div className="relative min-h-dvh pb-32">
      {/* Full-bleed Botanical Farm Backdrop (Reference Screen 1 & 3) */}
      <div className="fixed inset-x-0 top-0 mx-auto h-[520px] max-w-[440px] overflow-hidden bg-[#17452B]">
        <img
          src={FARM_HERO}
          alt="Kebun Kopi Bener Meriah"
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(240,245,241,0.52) 0%, rgba(23,69,43,0.18) 38%, rgba(244,246,244,0.96) 94%, #F4F6F4 100%)",
          }}
        />
      </div>

      <div className="relative z-10 px-4 pt-5">
        {/* Topbar: Drawer trigger (avatar/menu) + Sync pill */}
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Buka profil dan pengaturan"
            className="flex items-center gap-2.5 rounded-full bg-white/92 py-1.5 pl-1.5 pr-3.5 shadow-sm ring-1 ring-black/5 transition active:scale-95"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#17452B] text-xs font-extrabold text-white">
              {farmer.name.charAt(0).toUpperCase()}
            </span>
            <div className="text-left">
              <p className="text-xs font-extrabold leading-tight text-[#111613]">
                {farmer.name}
              </p>
              <p className="text-[10px] font-medium text-[#5E6B62]">
                {farmer.village}
              </p>
            </div>
            <Menu className="ml-0.5 h-3.5 w-3.5 text-[#5E6B62]" />
          </button>

          <button
            type="button"
            onClick={onSyncNow}
            aria-label="Status sinkronisasi"
            className="flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-2 text-xs font-bold shadow-sm ring-1 ring-black/5 transition active:scale-95"
          >
            {syncing ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#2E8B47]" />
            ) : isOnline ? (
              <Cloud className="h-3.5 w-3.5 text-[#2E8B47]" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 text-[#B4690E]" />
            )}
            <span className={isOnline ? "text-[#17452B]" : "text-[#B4690E]"}>
              {pendingCount > 0
                ? `${pendingCount} antre`
                : isOnline
                  ? "Tersinkron"
                  : "Offline"}
            </span>
          </button>
        </header>

        {/* Hero Frosted Glass Farm Overview Card (Reference Screen 1 Weather/Gauge style) */}
        <section className="jp-glass-dark mt-5 rounded-[26px] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85">
              <Leaf className="h-3.5 w-3.5 text-[#A3D95B]" />
              {farmer.farmName}
            </span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
              {farmer.altitudeMdpl} mdpl
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div>
              <p className="jp-num text-4xl font-extrabold leading-none tracking-tight">
                {activeBatches.length}
                <span className="ml-1.5 text-base font-semibold text-white/75">
                  batch aktif
                </span>
              </p>
              <p className="mt-1.5 text-xs text-white/80">
                Total tercatat {totalCherryKg.toLocaleString("id-ID")} kg ceri
                dari {batches.length} batch
              </p>
            </div>
          </div>

          {/* Gradient Scale Bar inspired by Reference Screen 1 */}
          <div className="mt-4">
            <div className="flex justify-between text-[10px] font-semibold text-white/75">
              <span>Rasio Batch Siap QR</span>
              <span className="jp-num">{readinessPct}%</span>
            </div>
            <div
              className="relative mt-1.5 h-2.5 w-full rounded-full"
              style={{ background: "var(--jp-scale-gradient)" }}
            >
              <span
                className="absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#111613] bg-white shadow"
                style={{ left: `${Math.max(5, Math.min(95, readinessPct))}%` }}
              />
            </div>
          </div>
        </section>

        {/* 2x2 Bento Grid (Reference Screen 3: 1 High-Contrast White Card + Glass Cards) */}
        <section className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onGoCreate}
            className="flex min-h-[124px] flex-col items-center justify-center rounded-[24px] bg-white p-4 text-center text-[#111613] shadow-md ring-1 ring-black/5 transition active:scale-[0.97]"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#DFF1E4] text-[#17452B]">
              <Plus className="h-6 w-6" strokeWidth={2.5} />
            </span>
            <span className="mt-2.5 text-sm font-extrabold">
              Mulai Batch Baru
            </span>
            <span className="mt-0.5 text-[11px] text-[#5E6B62]">
              Catat petik &lt; 10 dtk
            </span>
          </button>

          <button
            type="button"
            onClick={onGoHistory}
            className="jp-glass-dark flex min-h-[124px] flex-col justify-between rounded-[24px] p-4 text-left text-white transition active:scale-[0.97]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-white/75">
                Siap Cetak QR
              </span>
              <QrCode className="h-4 w-4 text-[#A3D95B]" />
            </div>
            <div>
              <p className="jp-num text-3xl font-extrabold">
                {doneBatches.length}
              </p>
              <p className="mt-0.5 text-[11px] text-white/75">
                Batch selesai kemas
              </p>
            </div>
          </button>
        </section>

        {/* Active Batches Section */}
        <section className="mt-6">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-extrabold text-[#111613]">
              Sedang Berjalan di Kebun
            </h2>
            <button
              type="button"
              onClick={onGoHistory}
              className="text-xs font-bold text-[#17452B]"
            >
              Semua ({batches.length})
            </button>
          </div>

          {activeBatches.length === 0 ? (
            <div className="mt-3 rounded-[24px] bg-white p-6 text-center shadow-xs ring-1 ring-black/5">
              <Sprout className="mx-auto h-8 w-8 text-[#2E8B47]" />
              <p className="mt-2 text-sm font-bold text-[#111613]">
                Belum ada batch yang berjalan
              </p>
              <p className="mt-1 text-xs text-[#5E6B62]">
                Tekan &ldquo;Mulai Batch Baru&rdquo; saat mulai memetik kopi.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {activeBatches.map((b) => {
                const doneCount = b.stages.filter(
                  (s) => s.status === "selesai"
                ).length;
                const pct = Math.round(
                  (doneCount / Math.max(1, b.stages.length)) * 100
                );
                const currentStage =
                  b.stages.find((s) => s.status === "berjalan") || b.stages[0];

                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onSelectBatch(b)}
                    className="w-full rounded-[24px] bg-white p-4 text-left shadow-xs ring-1 ring-black/5 transition active:scale-[0.98]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="jp-mono rounded-full bg-[#EFF2F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#111613]">
                          {b.code}
                        </span>
                        <h3 className="mt-2 text-sm font-extrabold text-[#111613]">
                          {b.variety}
                        </h3>
                        <p className="mt-0.5 text-xs text-[#5E6B62]">
                          {PROCESS_METHOD_LABELS[b.processMethod]} ·{" "}
                          {b.cherryWeightKg} kg ceri
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F1FB] px-2.5 py-1 text-[11px] font-bold text-[#1D5B9B]">
                        {currentStage?.title}
                      </span>
                    </div>

                    <div className="mt-3.5 flex items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFF2F0]">
                        <div
                          className="h-full rounded-full bg-[#2E8B47]"
                          style={{ width: `${Math.max(12, pct)}%` }}
                        />
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#17452B]">
                        Lanjutkan <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
