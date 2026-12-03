export interface CompressedImageResult {
  blob: Blob;
  previewUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export async function compressFarmPhoto(
  file: File,
  maxDimension = 1200,
  targetBytes = 250 * 1024
): Promise<CompressedImageResult> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context tidak tersedia");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let quality = 0.82;
  let blob = await canvasToBlob(canvas, "image/webp", quality);
  if (!blob || blob.type !== "image/webp") {
    blob = await canvasToBlob(canvas, "image/jpeg", quality);
  }
  while (blob && blob.size > targetBytes && quality > 0.35) {
    quality -= 0.12;
    blob = await canvasToBlob(canvas, blob.type, quality);
  }

  if (!blob) throw new Error("Gagal mengompresi foto");
  return {
    blob,
    previewUrl: URL.createObjectURL(blob),
    sizeBytes: blob.size,
    width,
    height,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export interface GpsReading {
  lat: number;
  lng: number;
  accuracy?: number;
  altitudeMdpl?: number;
  altitudeSource?: "gps_sensor" | "dem_satellite";
}

export async function lookupElevationMdpl(
  lat: number,
  lng: number
): Promise<number | null> {
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/elevation?latitude=${lat}&longitude=${lng}`
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { elevation?: number[] };
    const val = data.elevation?.[0];
    return typeof val === "number" && Number.isFinite(val)
      ? Math.round(val)
      : null;
  } catch {
    return null;
  }
}

export function captureCurrentGps(): Promise<GpsReading> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("GPS tidak tersedia di perangkat ini."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        const accuracy = Math.round(pos.coords.accuracy);

        if (
          typeof pos.coords.altitude === "number" &&
          Number.isFinite(pos.coords.altitude) &&
          pos.coords.altitude > 0
        ) {
          resolve({
            lat,
            lng,
            accuracy,
            altitudeMdpl: Math.round(pos.coords.altitude),
            altitudeSource: "gps_sensor",
          });
          return;
        }

        const dem = await lookupElevationMdpl(lat, lng);
        resolve({
          lat,
          lng,
          accuracy,
          altitudeMdpl: dem ?? undefined,
          altitudeSource: dem != null ? "dem_satellite" : undefined,
        });
      },
      () => reject(new Error("Izin GPS ditolak atau sinyal lokasi lemah.")),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });
}
