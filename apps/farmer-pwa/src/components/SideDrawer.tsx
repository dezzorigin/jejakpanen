import { useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Edit3,
  LogOut,
  MapPin,
  RefreshCw,
  Settings,
  X,
} from "lucide-react";
import type { FarmerProfile } from "@jejakpanen/shared";
import { updateMe } from "@/lib/api";
import { captureCurrentGps } from "@/lib/image";

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  farmer: FarmerProfile;
  onFarmerUpdated: (farmer: FarmerProfile) => void;
  isOnline: boolean;
  pendingCount: number;
  syncing: boolean;
  onSyncNow: () => void;
  onLogout: () => void;
}

export function SideDrawer({
  open,
  onClose,
  farmer,
  onFarmerUpdated,
  isOnline,
  pendingCount,
  syncing,
  onSyncNow,
  onLogout,
}: SideDrawerProps) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(farmer.name);
  const [farmName, setFarmName] = useState(farmer.farmName);
  const [village, setVillage] = useState(farmer.village);
  const [altitudeMdpl, setAltitudeMdpl] = useState(String(farmer.altitudeMdpl));
  const [areaHa, setAreaHa] = useState(String(farmer.areaHa));
  const [lat, setLat] = useState(farmer.farmLat);
  const [lng, setLng] = useState(farmer.farmLng);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const updated = await updateMe({
        name,
        farmName,
        village,
        altitudeMdpl: Number(altitudeMdpl) || farmer.altitudeMdpl,
        areaHa: Number(areaHa) || farmer.areaHa,
        farmLat: lat,
        farmLng: lng,
      });
      onFarmerUpdated(updated);
      setEditing(false);
      setMsg("Profil kebun tersimpan.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally {
      setSaving(false);
    }
  };

  const handleGps = async () => {
    setMsg("Mengambil GPS & ketinggian otomatis…");
    try {
      const r = await captureCurrentGps();
      setLat(r.lat);
      setLng(r.lng);
      if (r.altitudeMdpl) {
        setAltitudeMdpl(String(r.altitudeMdpl));
        setMsg(
          `GPS & ketinggian diperbarui otomatis: ${r.lat}, ${r.lng} (${r.altitudeMdpl} mdpl).`
        );
      } else {
        setMsg(`GPS diperbarui: ${r.lat}, ${r.lng}`);
      }
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "GPS gagal diambil.");
    }
  };

  return (
    <div
      aria-hidden={!open}
      className={`fixed inset-0 z-[60] transition-opacity duration-300 ${
        open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0B0E0C]/55 backdrop-blur-xs"
      />

      {/* Slide-over Panel (X.com / WhatsApp style — swipe left to close) */}
      <aside
        onPointerDown={(e) => {
          e.currentTarget.dataset.swipeX = String(e.clientX);
        }}
        onPointerMove={(e) => {
          const sx = Number(e.currentTarget.dataset.swipeX || "0");
          if (sx && e.clientX - sx < -60) {
            delete e.currentTarget.dataset.swipeX;
            onClose();
          }
        }}
        onPointerUp={(e) => {
          delete e.currentTarget.dataset.swipeX;
        }}
        className={`relative flex h-full w-[84%] max-w-[330px] flex-col justify-between bg-white px-5 pb-7 pt-6 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="overflow-y-auto">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#17452B] text-lg font-extrabold text-white shadow">
                {farmer.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#111613]">
                  {farmer.name}
                </h2>
                <p className="jp-mono text-xs text-[#5E6B62]">{farmer.phone}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel profil"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFF2F0] text-[#111613]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Farm Summary Card */}
          <div className="jp-tile mt-5 p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#5E6B62]">
                Kebun Terdaftar
              </p>
              <button
                type="button"
                onClick={() => setEditing((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#17452B] shadow-2xs"
              >
                <Edit3 className="h-3 w-3" /> {editing ? "Batal" : "Edit"}
              </button>
            </div>

            {!editing ? (
              <div className="mt-2.5 space-y-1 text-xs">
                <p className="text-sm font-bold text-[#111613]">
                  {farmer.farmName}
                </p>
                <p className="text-[#5E6B62]">
                  {farmer.village}, {farmer.regency}
                </p>
                <p className="jp-num text-[#5E6B62]">
                  {farmer.altitudeMdpl} mdpl · {farmer.areaHa} ha
                </p>
                <p className="jp-mono pt-1 text-[11px] text-[#2E8B47]">
                  {farmer.farmLat.toFixed(4)}, {farmer.farmLng.toFixed(4)}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSave} className="mt-3 space-y-2.5">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama petani"
                  className="w-full rounded-[12px] bg-white px-3 py-2 text-xs text-[#111613] ring-1 ring-black/8"
                />
                <input
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Nama kebun"
                  className="w-full rounded-[12px] bg-white px-3 py-2 text-xs text-[#111613] ring-1 ring-black/8"
                />
                <input
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Desa / Kecamatan"
                  className="w-full rounded-[12px] bg-white px-3 py-2 text-xs text-[#111613] ring-1 ring-black/8"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={altitudeMdpl}
                    onChange={(e) => setAltitudeMdpl(e.target.value)}
                    placeholder="mdpl"
                    className="w-full rounded-[12px] bg-white px-3 py-2 text-xs text-[#111613] ring-1 ring-black/8"
                  />
                  <input
                    type="number"
                    step="0.1"
                    value={areaHa}
                    onChange={(e) => setAreaHa(e.target.value)}
                    placeholder="ha"
                    className="w-full rounded-[12px] bg-white px-3 py-2 text-xs text-[#111613] ring-1 ring-black/8"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleGps}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-white py-2 text-xs font-semibold text-[#17452B] ring-1 ring-black/8"
                >
                  <MapPin className="h-3.5 w-3.5" /> Perbarui Koordinat GPS
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-full bg-[#17452B] py-2 text-xs font-bold text-white"
                >
                  {saving ? "Menyimpan…" : "Simpan Perubahan"}
                </button>
              </form>
            )}
            {msg && (
              <p className="mt-2 text-[11px] font-semibold text-[#17452B]">
                {msg}
              </p>
            )}
          </div>

          {/* Offline Sync & Settings */}
          <div className="mt-4 space-y-2.5">
            <div className="rounded-[20px] border border-black/6 p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111613]">
                  {isOnline ? (
                    <Cloud className="h-4 w-4 text-[#2E8B47]" />
                  ) : (
                    <CloudOff className="h-4 w-4 text-[#B4690E]" />
                  )}
                  {isOnline ? "Terhubung ke Cloudflare" : "Mode Offline Kebun"}
                </span>
                {pendingCount === 0 ? (
                  <CheckCircle2 className="h-4 w-4 text-[#2E8B47]" />
                ) : (
                  <span className="rounded-full bg-[#FEF4E6] px-2 py-0.5 text-[10px] font-bold text-[#B4690E]">
                    {pendingCount} menunggu
                  </span>
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5E6B62]">
                {pendingCount > 0
                  ? "Data dan foto lokal akan dikirim otomatis saat sinyal stabil."
                  : "Semua batch dan foto sudah tersimpan aman di D1 & R2."}
              </p>
              <button
                type="button"
                disabled={syncing || !isOnline}
                onClick={onSyncNow}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EFF2F0] py-2 text-xs font-bold text-[#111613] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? "Menyinkronkan…" : "Sinkronkan Sekarang"}
              </button>
            </div>

            <div className="flex items-center justify-between rounded-[18px] bg-[#F4F6F4] px-4 py-3 text-xs text-[#5E6B62]">
              <span className="inline-flex items-center gap-2 font-semibold text-[#111613]">
                <Settings className="h-4 w-4 text-[#5E6B62]" /> Kompresi Foto Otomatis
              </span>
              <span className="font-bold text-[#2E8B47]">&lt; 250 KB</span>
            </div>
          </div>
        </div>

        <div className="border-t border-black/6 pt-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FEECEB] py-3 text-xs font-bold text-[#B42318]"
          >
            <LogOut className="h-4 w-4" /> Keluar dari Akun
          </button>
          <p className="mt-2.5 text-center text-[10px] text-[#5E6B62]">
            JejakPanen PWA v2 · Geser dari tepi kiri kapan saja
          </p>
        </div>
      </aside>
    </div>
  );
}
