import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  Check,
  Clock,
  Image as ImageIcon,
  MapPin,
  RotateCcw,
  X,
} from "lucide-react";
import { captureCurrentGps, compressFarmPhoto } from "@/lib/image";

interface LiveCameraModalProps {
  open: boolean;
  stageTitle: string;
  fallbackGps: { lat: number; lng: number };
  onClose: () => void;
  onCaptured: (result: {
    blob: Blob;
    previewUrl: string;
    sizeKb: number;
    lat: number;
    lng: number;
    takenAt: string;
  }) => void;
}

export function LiveCameraModal({
  open,
  stageTitle,
  fallbackGps,
  onClose,
  onCaptured,
}: LiveCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [gps, setGps] = useState<{ lat: number; lng: number }>(fallbackGps);
  const [gpsLocked, setGpsLocked] = useState(false);
  const [nowLabel, setNowLabel] = useState(() => formatWib(new Date()));

  const [shot, setShot] = useState<{
    blob: Blob;
    previewUrl: string;
    sizeKb: number;
    takenAt: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setShot(null);
    setCameraError(null);
    setCameraReady(false);

    // Live clock ticker
    const clock = window.setInterval(() => setNowLabel(formatWib(new Date())), 1000);

    // Lock real GPS automatically
    captureCurrentGps()
      .then((r) => {
        setGps({ lat: r.lat, lng: r.lng });
        setGpsLocked(true);
      })
      .catch(() => {
        setGps(fallbackGps);
        setGpsLocked(false);
      });

    // Open rear camera via WebRTC
    let cancelled = false;
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } },
          audio: false,
        })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
            setCameraReady(true);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setCameraError(
              "Kamera langsung tidak tersedia atau izin ditolak. Kamu tetap bisa ambil foto dari galeri / kamera perangkat."
            );
          }
        });
    } else {
      setCameraError(
        "Peramban tidak mendukung kamera langsung. Gunakan tombol Pilih dari Galeri di bawah."
      );
    }

    return () => {
      cancelled = true;
      window.clearInterval(clock);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [open]);

  if (!open) return null;

  const handleShutter = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;

    const maxDim = 1200;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);

    // Stamp locked timestamp & GPS watermark on bottom strip for verifiable proof
    const takenAt = new Date().toISOString();
    const stampText = `JejakPanen · ${stageTitle} · ${formatWib(new Date())} · ${gps.lat.toFixed(4)}, ${gps.lng.toFixed(4)}`;
    ctx.fillStyle = "rgba(11, 14, 12, 0.65)";
    ctx.fillRect(0, h - 38, w, 38);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "600 13px sans-serif";
    ctx.fillText(stampText, 12, h - 14);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.8)
    );
    if (!blob) return;

    setShot({
      blob,
      previewUrl: URL.createObjectURL(blob),
      sizeKb: Math.max(1, Math.round(blob.size / 1024)),
      takenAt,
    });
  };

  const handleFileFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressFarmPhoto(file);
      setShot({
        blob: compressed.blob,
        previewUrl: compressed.previewUrl,
        sizeKb: Math.max(1, Math.round(compressed.sizeBytes / 1024)),
        takenAt: new Date().toISOString(),
      });
    } catch {
      setCameraError("Gagal memproses file foto.");
    }
  };

  const handleConfirm = () => {
    if (!shot) return;
    onCaptured({
      blob: shot.blob,
      previewUrl: shot.previewUrl,
      sizeKb: shot.sizeKb,
      lat: gps.lat,
      lng: gps.lng,
      takenAt: shot.takenAt,
    });
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[80] flex h-dvh w-screen flex-col overflow-hidden bg-[#0B0E0C] text-white">
      {/* Topbar */}
      <header className="flex items-center justify-between px-4 pb-3 pt-4">
        <div>
          <p className="text-xs font-extrabold tracking-tight">
            Kamera Geotag · {stageTitle}
          </p>
          <p className="text-[10px] text-white/70">
            Cap waktu & koordinat terkunci otomatis
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup kamera"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      {/* Viewfinder or Captured Preview */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {shot ? (
          <img
            src={shot.previewUrl}
            alt="Pratinjau foto"
            className="h-full w-full object-contain"
          />
        ) : cameraError ? (
          <div className="max-w-[300px] px-5 text-center">
            <Camera className="mx-auto h-10 w-10 text-white/40" />
            <p className="mt-3 text-xs leading-relaxed text-white/80">
              {cameraError}
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="h-full w-full object-cover"
          />
        )}

        {/* Locked Metadata HUD Overlay */}
        <div className="jp-glass-dark absolute bottom-4 left-4 right-4 rounded-[18px] px-3.5 py-2.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-white">
              <Clock className="h-3.5 w-3.5 text-[#A3D95B]" /> {nowLabel}
            </span>
            {shot && (
              <span className="rounded-full bg-[#2E8B47] px-2 py-0.5 text-[10px] font-bold">
                {shot.sizeKb} KB
              </span>
            )}
          </div>
          <p className="jp-mono mt-1 flex items-center gap-1 text-[10px] text-white/85">
            <MapPin className="h-3 w-3 text-[#A3D95B]" />
            {gps.lat.toFixed(4)} LU, {gps.lng.toFixed(4)} BT
            {gpsLocked ? " · GPS Terkunci" : " · Koordinat Kebun"}
          </p>
        </div>
      </div>

      {/* Controls */}
      <footer className="bg-[#0B0E0C] px-5 pb-8 pt-5">
        {shot ? (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShot(null)}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white/15 py-3.5 text-xs font-bold text-white"
            >
              <RotateCcw className="h-4 w-4" /> Foto Ulang
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2E8B47] py-3.5 text-xs font-extrabold text-white shadow-lg"
            >
              <Check className="h-4 w-4" /> Gunakan Foto Ini
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-bold text-white">
              <ImageIcon className="h-4 w-4" /> Galeri
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileFallback}
                className="hidden"
              />
            </label>

            <button
              type="button"
              disabled={!cameraReady}
              onClick={handleShutter}
              aria-label="Ambil foto"
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-white/20 transition active:scale-90 disabled:opacity-35"
            >
              <span className="h-12 w-12 rounded-full bg-white" />
            </button>

            <div className="w-[84px]" />
          </div>
        )}
      </footer>
    </div>,
    document.body
  );
}

function formatWib(d: Date): string {
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
