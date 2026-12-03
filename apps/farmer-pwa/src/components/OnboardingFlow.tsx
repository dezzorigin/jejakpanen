import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Leaf,
  MapPin,
  QrCode,
  Sparkles,
  WifiOff,
} from "lucide-react";
import type { FarmerProfile } from "@jejakpanen/shared";
import { loginDemoFarmer, loginFarmer, registerFarmer } from "@/lib/api";
import { captureCurrentGps } from "@/lib/image";

const FARM_BG = "/coffee-farm-bg.jpg";

interface OnboardingFlowProps {
  onAuthenticated: (farmer: FarmerProfile) => void;
}

type Screen = "splash" | "welcome" | "register" | "login";

export function OnboardingFlow({ onAuthenticated }: OnboardingFlowProps) {
  const [screen, setScreen] = useState<Screen>("splash");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Register form (effortless defaults for demo)
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [farmName, setFarmName] = useState("Kebun Kopi Keluarga");
  const [village, setVillage] = useState("Timang Gajah");
  const [altitudeMdpl, setAltitudeMdpl] = useState("1400");
  const [gps, setGps] = useState<{ lat: number; lng: number }>({
    lat: 4.7161,
    lng: 96.8067,
  });
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  // Login form
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPass, setLoginPass] = useState("");

  useEffect(() => {
    if (screen !== "splash") return;
    const t = window.setTimeout(() => setScreen("welcome"), 1150);
    return () => window.clearTimeout(t);
  }, [screen]);

  const handleCaptureGps = async () => {
    setGpsStatus("Mengambil GPS & ketinggian satelit…");
    try {
      const r = await captureCurrentGps();
      setGps({ lat: r.lat, lng: r.lng });
      if (r.altitudeMdpl) {
        setAltitudeMdpl(String(r.altitudeMdpl));
        setGpsStatus(
          `${r.lat}, ${r.lng} · ${r.altitudeMdpl} mdpl (otomatis ${
            r.altitudeSource === "gps_sensor" ? "GPS" : "DEM satelit"
          })`
        );
      } else {
        setGpsStatus(`Terkunci: ${r.lat}, ${r.lng}`);
      }
    } catch (e) {
      setGpsStatus(
        e instanceof Error ? e.message : "GPS gagal, memakai koordinat Bener Meriah."
      );
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await registerFarmer({
        name,
        phone,
        password,
        farmName,
        village,
        regency: "Bener Meriah, Aceh",
        altitudeMdpl: Number(altitudeMdpl) || 1400,
        areaHa: 2.0,
        farmLat: gps.lat,
        farmLng: gps.lng,
      });
      onAuthenticated(res.farmer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pendaftaran gagal.");
    } finally {
      setBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await loginFarmer({ phone: loginPhone, password: loginPass });
      onAuthenticated(res.farmer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk.");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await loginDemoFarmer();
      onAuthenticated(res.farmer);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk akun demo.");
    } finally {
      setBusy(false);
    }
  };

  /* ---------- 1. Splash Screen ---------- */
  if (screen === "splash") {
    return (
      <div className="relative mx-auto flex min-h-dvh max-w-[440px] flex-col items-center justify-center overflow-hidden bg-[#17452B] px-6 text-center text-white">
        <img
          src={FARM_BG}
          alt=""
          className="absolute inset-0 h-full w-full scale-105 object-cover opacity-35"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(46,139,71,0.35), rgba(14,34,22,0.92))",
          }}
        />
        <div className="relative z-10 flex flex-col items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-white text-[#17452B] shadow-2xl">
            <Leaf className="h-10 w-10" strokeWidth={2.2} />
          </div>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight">
            JejakPanen
          </h1>
          <p className="mt-2 text-sm text-white/80">
            Jejak Jujur Kopi Bener Meriah
          </p>
        </div>
      </div>
    );
  }

  /* ---------- 2. Welcome & Onboarding ---------- */
  if (screen === "welcome") {
    return (
      <div className="relative mx-auto flex min-h-dvh max-w-[440px] flex-col justify-between overflow-hidden bg-[#17452B] px-5 py-8 text-white">
        <img
          src={FARM_BG}
          alt="Kebun kopi Gayo"
          className="absolute inset-0 h-full w-full object-cover opacity-85"
        />
        <div
          className="absolute inset-0"
          style={{ background: "var(--jp-hero-overlay)" }}
        />

        <header className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#17452B] shadow">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold leading-tight">JejakPanen</p>
              <p className="text-[11px] text-white/80">PWA Petani Kopi</p>
            </div>
          </div>
          <span className="jp-glass-light rounded-full px-3 py-1 text-[11px] font-semibold">
            Bener Meriah
          </span>
        </header>

        <section className="relative z-10 space-y-4">
          <div>
            <h1 className="text-[30px] font-extrabold leading-[1.15] tracking-tight">
              Catat panen dari kebun, buktikan keaslian lewat QR.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-white/85">
              Aplikasi lapangan untuk petani kopi Gayo. Tetap berjalan tanpa
              sinyal dan menyimpan foto bukti asli untuk pembeli.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              {
                icon: WifiOff,
                title: "Catat bertahap, tetap jalan offline",
                desc: "Mulai saat petik, lanjutkan saat jemur hingga kemas meski kebun tanpa sinyal.",
              },
              {
                icon: Camera,
                title: "Foto kamera asli + GPS otomatis",
                desc: "Setiap tahapan disertai foto terkompresi dan koordinat kebun nyata.",
              },
              {
                icon: QrCode,
                title: "Stiker QR terverifikasi server",
                desc: "Pembeli memindai QR di kemasan untuk melihat jejak panen secara jujur.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="jp-glass-dark flex items-start gap-3 rounded-[20px] p-3.5"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-white/75">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setError(null);
                setScreen("register");
              }}
              className="w-full rounded-full bg-white px-5 py-3.5 text-sm font-extrabold text-[#17452B] shadow-lg transition active:scale-[0.98]"
            >
              Daftar Petani Baru (Cepat)
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setScreen("login");
              }}
              className="jp-glass-light w-full rounded-full px-5 py-3.5 text-sm font-bold text-white transition active:scale-[0.98]"
            >
              Sudah Punya Akun · Masuk
            </button>
          </div>
        </section>
      </div>
    );
  }

  /* ---------- 3. Register / Login Sheet ---------- */
  return (
    <div className="relative mx-auto min-h-dvh max-w-[440px] bg-[#F4F6F4]">
      <div className="relative h-44 w-full overflow-hidden bg-[#17452B]">
        <img
          src={FARM_BG}
          alt=""
          className="h-full w-full object-cover opacity-75"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(17,22,19,0.45), rgba(23,69,43,0.65))",
          }}
        />
        <button
          type="button"
          onClick={() => {
            setError(null);
            setScreen("welcome");
          }}
          aria-label="Kembali ke beranda sambutan"
          className="jp-glass-dark absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="absolute bottom-10 left-5 right-5 text-white">
          <h1 className="text-2xl font-extrabold">
            {screen === "register" ? "Daftar Petani" : "Masuk Akun"}
          </h1>
          <p className="mt-0.5 text-xs text-white/85">
            {screen === "register"
              ? "Pendaftaran mudah tanpa OTP — langsung bisa catat batch."
              : "Lanjutkan catatan panen yang tersimpan di akunmu."}
          </p>
        </div>
      </div>

      <main className="jp-sheet relative z-10 -mt-7 min-h-[calc(100dvh-148px)] px-5 pb-10 pt-6">
        {error && (
          <div
            role="alert"
            className="mb-4 rounded-[18px] bg-[#FEECEB] px-4 py-3 text-xs font-semibold text-[#B42318]"
          >
            {error}
          </div>
        )}

        {screen === "register" ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#111613]">
                Nama Petani
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Riski Gayo"
                className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#111613]">
                  Nomor HP
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#111613]">
                  Kata Sandi
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 4 karakter"
                  className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
                />
              </div>
            </div>

            <div className="jp-tile space-y-3 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#111613]">
                  Info Kebun (Otomatis menempel di tiap batch)
                </p>
                <CheckCircle2 className="h-4 w-4 text-[#2E8B47]" />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#5E6B62]">
                  Nama Kebun
                </label>
                <input
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="mt-1 w-full rounded-[14px] bg-white px-3.5 py-2.5 text-sm text-[#111613] outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#2E8B47]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#5E6B62]">
                    Kecamatan / Desa
                  </label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="mt-1 w-full rounded-[14px] bg-white px-3.5 py-2.5 text-sm text-[#111613] outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#2E8B47]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#5E6B62]">
                    Ketinggian (mdpl)
                  </label>
                  <input
                    type="number"
                    value={altitudeMdpl}
                    onChange={(e) => setAltitudeMdpl(e.target.value)}
                    className="jp-num mt-1 w-full rounded-[14px] bg-white px-3.5 py-2.5 text-sm text-[#111613] outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#2E8B47]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="jp-mono text-[11px] text-[#5E6B62]">
                  {gpsStatus || `${gps.lat}, ${gps.lng}`}
                </span>
                <button
                  type="button"
                  onClick={handleCaptureGps}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#17452B] ring-1 ring-black/8"
                >
                  <MapPin className="h-3.5 w-3.5" /> Ambil GPS
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-[#17452B] px-5 py-3.5 text-sm font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Mendaftarkan…" : "Daftar & Mulai Mencatat"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleDemoLogin}
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#EFF2F0] px-5 py-3 text-xs font-bold text-[#17452B]"
            >
              <Sparkles className="h-4 w-4" /> Masuk Instan dengan Akun Demo (Riski)
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#111613]">
                Nomor HP
              </label>
              <input
                type="tel"
                required
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                placeholder="081234567890"
                className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#111613]">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="••••"
                className="mt-1.5 w-full rounded-[16px] bg-[#EFF2F0] px-4 py-3 text-sm text-[#111613] outline-none focus:ring-2 focus:ring-[#2E8B47]"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-[#17452B] px-5 py-3.5 text-sm font-bold text-white shadow-md transition active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Memeriksa…" : "Masuk"}
            </button>

            <div className="pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleDemoLogin}
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#DFF1E4] px-5 py-3 text-xs font-bold text-[#17452B]"
              >
                <Sparkles className="h-4 w-4" /> Masuk Cepat Akun Demo (Riski · 5 Batch)
              </button>
              <p className="mt-2 text-center text-[11px] text-[#5E6B62]">
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setScreen("register");
                  }}
                  className="font-bold text-[#17452B] underline"
                >
                  Daftar di sini
                </button>
              </p>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
