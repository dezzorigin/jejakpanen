import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplets,
  ExternalLink,
  Leaf,
  MapPin,
  Mountain,
  QrCode,
  Search,
  Share2,
  ShieldCheck,
  Sprout,
  Sun,
  XCircle,
} from "lucide-react";
import {
  PROCESS_METHOD_LABELS,
  type BatchDTO,
  type BatchStatus,
  type StageStatus,
} from "@jejakpanen/shared";

const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";

const FALLBACK_HERO = "/coffee-farm-bg.jpg";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

function fmtDate(iso: string | null): string {
  if (!iso) return "Belum dijadwalkan";
  const d = iso.slice(0, 10).split("-");
  if (d.length !== 3) return iso;
  return `${parseInt(d[2], 10)} ${MONTHS[parseInt(d[1], 10) - 1]} ${d[0]}`;
}

function fmtRupiah(n: number | null): string {
  if (n == null) return "—";
  return `Rp ${n.toLocaleString("id-ID")}/kg`;
}

function getBatchCodeFromUrl(): string | null {
  const path = window.location.pathname.replace(/\/+$/, "");
  const match = path.match(/^\/b\/([^/]+)$/);
  if (match) return decodeURIComponent(match[1]);
  const q = new URLSearchParams(window.location.search).get("code");
  return q ? q.trim() : null;
}

const STATUS_META: Record<
  BatchStatus,
  { label: string; headline: string; bg: string; fg: string; dot: string }
> = {
  selesai: {
    label: "Terverifikasi",
    headline: "Tercatat di Server · Siap Jual",
    bg: "var(--jp-status-ok-bg)",
    fg: "var(--jp-status-ok)",
    dot: "#1B7A43",
  },
  berjalan: {
    label: "Diproses",
    headline: "Batch Sedang Berjalan di Kebun",
    bg: "var(--jp-status-doing-bg)",
    fg: "var(--jp-status-doing)",
    dot: "#1D5B9B",
  },
  kualitas_rendah: {
    label: "Di Bawah Standar",
    headline: "Selesai · Kualitas Di Bawah Standar",
    bg: "var(--jp-status-warn-bg)",
    fg: "var(--jp-status-warn)",
    dot: "#B4690E",
  },
  gagal: {
    label: "Ditolak",
    headline: "Batch Gagal · Tidak Layak Jual",
    bg: "var(--jp-status-fail-bg)",
    fg: "var(--jp-status-fail)",
    dot: "#B42318",
  },
};

function StageBadge({ status }: { status: StageStatus }) {
  if (status === "selesai") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F6EC] px-2.5 py-1 text-xs font-semibold text-[#1B7A43]">
        <CheckCircle2 className="h-3.5 w-3.5" /> Selesai
      </span>
    );
  }
  if (status === "berjalan") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F1FB] px-2.5 py-1 text-xs font-semibold text-[#1D5B9B]">
        <Clock className="h-3.5 w-3.5" /> Berlangsung
      </span>
    );
  }
  if (status === "gagal") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEECEB] px-2.5 py-1 text-xs font-semibold text-[#B42318]">
        <XCircle className="h-3.5 w-3.5" /> Gagal
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#EFF2F0] px-2.5 py-1 text-xs font-medium text-[#5E6B62]">
      Belum mulai
    </span>
  );
}

export function App() {
  const [code, setCode] = useState<string | null>(() => getBatchCodeFromUrl());
  const [lookupInput, setLookupInput] = useState("");
  const [batch, setBatch] = useState<BatchDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(!!code);
  const [notFound, setNotFound] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    const onPop = () => setCode(getBatchCodeFromUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!code) {
      setBatch(null);
      setNotFound(false);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    fetch(`${API_BASE}/api/public/batches/${encodeURIComponent(code)}`)
      .then(async (res) => {
        if (!res.ok) {
          if (!cancelled) {
            setBatch(null);
            setNotFound(true);
          }
          return;
        }
        const data = (await res.json()) as { batch: BatchDTO };
        if (!cancelled) {
          setBatch(data.batch);
          document.title = `JejakPanen — ${data.batch.variety} (${data.batch.code})`;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBatch(null);
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [code]);

  const navigateToBatch = (nextCode: string) => {
    const clean = nextCode.trim().toUpperCase();
    if (!clean) return;
    window.history.pushState({}, "", `/b/${encodeURIComponent(clean)}`);
    setCode(clean);
  };

  const heroPhoto = useMemo(() => {
    if (!batch) return FALLBACK_HERO;
    const withPhoto = [...batch.stages].reverse().find((s) => s.photoUrl);
    return withPhoto?.photoUrl || FALLBACK_HERO;
  }, [batch]);

  const completedCount = useMemo(
    () => batch?.stages.filter((s) => s.status === "selesai").length ?? 0,
    [batch]
  );

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const title = batch
      ? `JejakPanen — ${batch.variety} (${batch.code})`
      : "JejakPanen — Verifikasi Kopi";
    try {
      if (navigator.share) {
        await navigator.share({ title, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      showToast("Tautan verifikasi disalin");
    } catch {
      showToast("Gagal menyalin tautan");
    }
  };

  /* ---------- Landing Lookup (when opened at / without /b/:code) ---------- */
  if (!code) {
    return (
      <div className="relative min-h-dvh w-full overflow-hidden bg-[#17452B]">
        <img
          src={FALLBACK_HERO}
          alt="Kebun kopi Gayo"
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div
          className="absolute inset-0"
          style={{ background: "var(--jp-hero-overlay)" }}
        />

        <main className="relative z-10 mx-auto flex min-h-dvh max-w-[440px] flex-col justify-between px-5 py-8">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#17452B] shadow-md">
                <Leaf className="h-5 w-5" />
              </span>
              <div className="text-white">
                <p className="text-sm font-bold leading-tight">JejakPanen</p>
                <p className="text-xs text-white/80">Verifikasi Asal Kopi</p>
              </div>
            </div>
            <span className="jp-glass-light rounded-full px-3 py-1 text-xs font-semibold text-white">
              Read-Only
            </span>
          </header>

          <section className="jp-glass-dark rounded-[28px] p-6 text-white">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/90">
              <QrCode className="h-3.5 w-3.5" /> Pindai QR atau cek kode batch
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Pastikan keaslian kopi Arabika Gayo kamu.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Setiap kemasan memiliki kode batch unik yang tercatat di server
              Cloudflare D1 beserta foto tahapan asli dari kebun Bener Meriah.
            </p>

            <form
              className="mt-5 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                navigateToBatch(lookupInput);
              }}
            >
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="JP-BM-20261119-004"
                className="jp-mono w-full rounded-full bg-white/95 px-4 py-3 text-sm font-medium text-[#111613] placeholder:text-[#5E6B62] focus:outline-none focus:ring-2 focus:ring-[#2E8B47]"
              />
              <button
                type="submit"
                aria-label="Cari batch"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2E8B47] text-white shadow-lg transition active:scale-95"
              >
                <Search className="h-5 w-5" />
              </button>
            </form>

            <div className="mt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                Contoh batch terdaftar
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[
                  { code: "JP-BM-20261119-004", tag: "Siap Jual" },
                  { code: "JP-BM-20261122-006", tag: "Diproses" },
                  { code: "JP-BM-20261110-001", tag: "Kualitas Rendah" },
                  { code: "JP-BM-20261115-002", tag: "Gagal" },
                ].map((d) => (
                  <button
                    key={d.code}
                    type="button"
                    onClick={() => navigateToBatch(d.code)}
                    className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
                  >
                    <span className="jp-mono">{d.code.slice(-3)}</span> · {d.tag}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <footer className="text-center text-xs text-white/75">
            Halaman verifikasi publik · Tanpa login · Tanpa instal aplikasi
          </footer>
        </main>
      </div>
    );
  }

  /* ---------- Loading State ---------- */
  if (loading) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col items-center justify-center bg-[#F4F6F4] px-6 text-center">
        <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-[#DFF1E4] text-[#17452B]">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <p className="mt-4 text-sm font-semibold text-[#111613]">
          Memverifikasi ke server JejakPanen…
        </p>
        <p className="jp-mono mt-1 text-xs text-[#5E6B62]">{code}</p>
      </div>
    );
  }

  /* ---------- Not Found (Anti-Forgery) ---------- */
  if (notFound || !batch) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center bg-[#F4F6F4] px-5 py-10">
        <div className="rounded-[28px] bg-white p-6 text-center shadow-sm ring-1 ring-black/5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FEECEB] text-[#B42318]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#111613]">
            Batch Tidak Terdaftar
          </h1>
          <p className="jp-mono mt-1 inline-block rounded-full bg-[#EFF2F0] px-3 py-1 text-xs font-semibold text-[#111613]">
            {code}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[#5E6B62]">
            Kode batch ini tidak ditemukan di database JejakPanen. Waspadai
            kemasan dengan QR yang tidak valid atau tautan yang diubah.
          </p>
          <button
            type="button"
            onClick={() => {
              window.history.pushState({}, "", "/");
              setCode(null);
            }}
            className="mt-6 w-full rounded-full bg-[#17452B] px-5 py-3 text-sm font-semibold text-white transition active:scale-[0.98]"
          >
            Cek Kode Batch Lain
          </button>
        </div>
      </div>
    );
  }

  const meta = STATUS_META[batch.status];
  const progressPct = batch.stages.length
    ? Math.round((completedCount / batch.stages.length) * 100)
    : 0;
  const moistureVal = batch.quality?.moisturePct;
  const moistureScaleLeft =
    moistureVal != null
      ? Math.max(4, Math.min(96, ((moistureVal - 8) / (20 - 8)) * 100))
      : 30;

  return (
    <div className="mx-auto min-h-dvh max-w-[440px] bg-[#F4F6F4] pb-12">
      {/* Edge-to-Edge Botanical Hero Photo (Screen 2 style) */}
      <div className="relative h-72 w-full overflow-hidden bg-[#17452B]">
        <img
          src={heroPhoto}
          alt={`${batch.variety} — ${batch.farmer.farmName}`}
          className="h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(17,22,19,0.45) 0%, rgba(17,22,19,0.08) 45%, rgba(23,69,43,0.45) 100%)",
          }}
        />

        {/* Floating Minimal Topbar */}
        <header className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-4">
          <div className="jp-glass-dark flex items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-white">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#17452B]">
              <Leaf className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold tracking-tight">JejakPanen</span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Bagikan halaman verifikasi"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#111613] shadow-md transition active:scale-95"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </header>

        {/* Bottom Batch Code Chip on Hero */}
        <div className="absolute bottom-10 left-4 right-4 flex items-center justify-between">
          <span className="jp-glass-dark jp-mono rounded-full px-3 py-1 text-xs font-semibold text-white">
            {batch.code}
          </span>
          {batch.isDemo && (
            <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#17452B]">
              Data Demo
            </span>
          )}
        </div>
      </div>

      {/* Overlapping Crisp White Sheet (rounded-t-[32px]) */}
      <main className="jp-sheet relative z-10 -mt-7 px-5 pb-8 pt-6">
        {/* Title + Live/Verified Pill */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#111613]">
              {batch.variety}
            </h1>
            <p className="mt-1 flex items-center gap-1 text-sm text-[#5E6B62]">
              <MapPin className="h-3.5 w-3.5 text-[#2E8B47]" />
              {batch.farmer.village}, {batch.farmer.regency}
            </p>
          </div>
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
            style={{ background: meta.bg, color: meta.fg }}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: meta.dot }}
            />
            {meta.label}
          </span>
        </div>

        {/* Honest Server Status Banner */}
        <div
          className="mt-4 rounded-[20px] p-3.5"
          style={{ background: meta.bg, color: meta.fg }}
        >
          <p className="flex items-center gap-1.5 text-xs font-bold">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            {meta.headline}
          </p>
          <p className="mt-1 text-xs leading-relaxed opacity-90">
            {batch.statusReason}
          </p>
        </div>

        {/* 2x2 Soft Metric Tiles (#EFF2F0) — Screen 2 style */}
        <section className="mt-5 grid grid-cols-2 gap-3">
          <div className="jp-tile p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5E6B62]">
              <Droplets className="h-3.5 w-3.5 text-[#2E8B47]" /> Kadar Air
            </div>
            <p className="jp-num mt-2 text-2xl font-extrabold text-[#111613]">
              {batch.quality?.moisturePct != null
                ? `${batch.quality.moisturePct}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5E6B62]">
              {batch.quality?.moisturePct != null
                ? "Batas ideal ≤ 12,5%"
                : "Belum diukur di kebun"}
            </p>
          </div>

          <div className="jp-tile p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5E6B62]">
              <Sprout className="h-3.5 w-3.5 text-[#2E8B47]" /> Tingkat Cacat
            </div>
            <p className="jp-num mt-2 text-2xl font-extrabold text-[#111613]">
              {batch.quality?.defectPct != null
                ? `${batch.quality.defectPct}%`
                : "—"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5E6B62]">
              {batch.quality?.defectPct != null
                ? "Batas ideal ≤ 5%"
                : "Belum diukur di kebun"}
            </p>
          </div>

          <div className="jp-tile p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5E6B62]">
              <Sun className="h-3.5 w-3.5 text-[#2E8B47]" /> Metode & Jemur
            </div>
            <p className="mt-2 text-base font-bold text-[#111613]">
              {PROCESS_METHOD_LABELS[batch.processMethod]}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5E6B62]">
              {batch.quality?.dryingDays != null
                ? `Jemur ${batch.quality.dryingDays} hari`
                : "Durasi jemur belum dicatat"}
            </p>
          </div>

          <div className="jp-tile p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5E6B62]">
              <Mountain className="h-3.5 w-3.5 text-[#2E8B47]" /> Ketinggian
            </div>
            <p className="jp-num mt-2 text-2xl font-extrabold text-[#111613]">
              {batch.farmer.altitudeMdpl.toLocaleString("id-ID")}
              <span className="ml-1 text-xs font-semibold text-[#5E6B62]">
                mdpl
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#5E6B62]">
              Panen {fmtDate(batch.harvestDate)}
            </p>
          </div>
        </section>

        {/* Moisture Scale Indicator (Inspired by Screen 1 gradient gauge) */}
        {moistureVal != null && (
          <section className="mt-4 rounded-[20px] border border-black/5 bg-white p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111613]">
                Indikator Kadar Air Biji
              </span>
              <span className="jp-num font-bold text-[#17452B]">
                {moistureVal}%
              </span>
            </div>
            <div className="relative mt-3 h-3 w-full rounded-full" style={{ background: "var(--jp-scale-gradient)" }}>
              <span
                className="absolute top-1/2 h-5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111613] bg-white shadow"
                style={{ left: `${moistureScaleLeft}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-medium text-[#5E6B62]">
              <span>8% Kering</span>
              <span>12,5% Batas Standar</span>
              <span>20% Basah</span>
            </div>
          </section>
        )}

        {/* Stage Progress Bar (Screen 2 style) */}
        <section className="mt-5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#111613]">Progres Tahapan Panen</span>
            <span className="jp-num text-[#5E6B62]">
              {completedCount}/{batch.stages.length} selesai
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EFF2F0]">
            <div
              className="h-full rounded-full bg-[#2E8B47] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>

        {/* Photo-Led Stage Timeline */}
        <section className="mt-6">
          <h2 className="text-base font-bold text-[#111613]">
            Jejak Tahapan di Kebun
          </h2>
          <p className="mt-0.5 text-xs text-[#5E6B62]">
            Setiap bukti foto dan koordinat dicatat langsung oleh petani.
          </p>

          <div className="mt-4 space-y-4">
            {batch.stages.map((st, idx) => (
              <article
                key={st.id}
                className="overflow-hidden rounded-[22px] border border-black/6 bg-white shadow-xs"
              >
                {st.photoUrl && (
                  <div className="relative h-44 w-full bg-[#EFF2F0]">
                    <img
                      src={st.photoUrl}
                      alt={`Bukti tahap ${st.title}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    {st.photoLat != null && st.photoLng != null && (
                      <a
                        href={`https://maps.google.com/?q=${st.photoLat},${st.photoLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="jp-glass-dark jp-mono absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium text-white"
                      >
                        <MapPin className="h-3 w-3" />
                        {st.photoLat.toFixed(4)}, {st.photoLng.toFixed(4)}
                        <ExternalLink className="h-2.5 w-2.5 opacity-75" />
                      </a>
                    )}
                  </div>
                )}

                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#111613]">
                      {idx + 1}. {st.title}
                    </h3>
                    <StageBadge status={st.status} />
                  </div>
                  {st.notes && (
                    <p className="mt-2 text-xs leading-relaxed text-[#5E6B62]">
                      {st.notes}
                    </p>
                  )}
                  <p className="mt-2.5 text-[11px] font-medium text-[#5E6B62]">
                    {st.completedAt
                      ? `Selesai ${fmtDate(st.completedAt)}`
                      : st.startedAt
                        ? `Dimulai ${fmtDate(st.startedAt)}`
                        : "Menunggu tahap sebelumnya"}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Farmer & Origin Transparency Card */}
        <section className="jp-tile mt-6 p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E6B62]">
            Petani & Kebun Asal
          </p>
          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#17452B] text-base font-bold text-white">
              {batch.farmer.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-bold text-[#111613]">
                {batch.farmer.name}
              </p>
              <p className="text-xs text-[#5E6B62]">
                {batch.farmer.farmName} · {batch.farmer.areaHa} ha
              </p>
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-2.5 border-t border-black/5 pt-3 text-xs">
            <div>
              <dt className="text-[#5E6B62]">Bobot Panen / Akhir</dt>
              <dd className="jp-num mt-0.5 font-semibold text-[#111613]">
                {batch.cherryWeightKg} kg ceri
                {batch.greenWeightKg ? ` -> ${batch.greenWeightKg} kg` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-[#5E6B62]">Harga Kebun</dt>
              <dd className="jp-num mt-0.5 font-semibold text-[#111613]">
                {fmtRupiah(batch.pricePerKg)}
              </dd>
            </div>
            <div>
              <dt className="text-[#5E6B62]">Tanggal Kemas</dt>
              <dd className="mt-0.5 font-semibold text-[#111613]">
                {fmtDate(batch.packedDate)}
              </dd>
            </div>
            <div>
              <dt className="text-[#5E6B62]">Sumber Kualitas</dt>
              <dd className="mt-0.5 font-semibold text-[#111613]">
                {batch.quality?.source === "lab" ? "Uji Laboratorium" : "Dicatat Petani"}
              </dd>
            </div>
          </dl>
        </section>

        {/* Single Action CTA */}
        <button
          type="button"
          onClick={handleShare}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#17452B] px-5 py-3.5 text-sm font-bold text-white shadow-md transition active:scale-[0.98]"
        >
          <Share2 className="h-4 w-4" /> Bagikan Halaman Verifikasi
        </button>

        <p className="mt-4 text-center text-[11px] text-[#5E6B62]">
          Data diambil langsung dari server JejakPanen (Cloudflare D1 & R2) ·
          Read-only
        </p>
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#111613] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
