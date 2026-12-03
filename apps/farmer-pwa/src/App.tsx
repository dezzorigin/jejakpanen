import { useCallback, useEffect, useRef, useState } from "react";
import type { BatchDTO, FarmerProfile } from "@jejakpanen/shared";
import { BatchDetailView } from "@/components/BatchDetailView";
import { CreateBatchTab } from "@/components/CreateBatchTab";
import { DashboardTab } from "@/components/DashboardTab";
import { HistoryTab } from "@/components/HistoryTab";
import { OnboardingFlow } from "@/components/OnboardingFlow";
import { SideDrawer } from "@/components/SideDrawer";
import { LiquidGlassTabBar } from "@/components/ui/liquid-glass-tab-bar";
import {
  clearSession,
  fetchBatches,
  fetchMe,
  getSavedFarmer,
  getSavedToken,
  syncPendingQueue,
} from "@/lib/api";
import { clearLocalCache, getPendingOps } from "@/lib/offline-db";

export function App() {
  const [farmer, setFarmer] = useState<FarmerProfile | null>(() =>
    getSavedToken() ? getSavedFarmer() : null
  );
  const [tab, setTab] = useState<number>(0); // 0: Beranda, 1: Tambah Batch, 2: Riwayat
  const [slideDir, setSlideDir] = useState<"right" | "left">("right");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const switchTab = useCallback((next: number) => {
    setTab((prev) => {
      if (next !== prev) {
        setSlideDir(next > prev ? "right" : "left");
      }
      return next;
    });
  }, []);
  const [batches, setBatches] = useState<BatchDTO[]>([]);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  // Container-relative swipe gesture for SideDrawer (works on BOTH mobile touch & desktop mouse drag!)
  const containerRef = useRef<HTMLDivElement>(null);
  const edgeSwipeRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const refreshQueueCount = useCallback(async () => {
    const ops = await getPendingOps();
    setPendingCount(ops.length);
  }, []);

  const loadAll = useCallback(async () => {
    const list = await fetchBatches();
    setBatches(list);
    await refreshQueueCount();
  }, [refreshQueueCount]);

  const runSync = useCallback(async () => {
    if (!navigator.onLine) {
      showToast("Sedang offline — data tersimpan aman di perangkat.");
      return;
    }
    setSyncing(true);
    try {
      const res = await syncPendingQueue();
      await loadAll();
      if (res.synced > 0) {
        showToast(`${res.synced} perubahan berhasil disinkronkan.`);
      } else {
        showToast("Semua data sudah tersinkron.");
      }
    } finally {
      setSyncing(false);
    }
  }, [loadAll, showToast]);

  // Verify existing session & load data
  useEffect(() => {
    if (!farmer) return;
    fetchMe()
      .then(setFarmer)
      .catch(() => {
        // Keep offline session if network unavailable
      });
    loadAll();
  }, [farmer?.id, loadAll]);

  // Online/offline listeners + auto-sync on reconnect
  useEffect(() => {
    const onOnline = () => {
      setIsOnline(true);
      runSync();
    };
    const onOffline = () => {
      setIsOnline(false);
      showToast("Mode offline aktif — catatan tetap bisa disimpan.");
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [runSync, showToast]);

  const handleLogout = async () => {
    clearSession();
    await clearLocalCache();
    setDrawerOpen(false);
    setSelectedCode(null);
    setBatches([]);
    setFarmer(null);
  };

  if (!farmer) {
    return (
      <OnboardingFlow
        onAuthenticated={(loggedIn) => {
          setFarmer(loggedIn);
          setTab(0);
        }}
      />
    );
  }

  const selectedBatch = selectedCode
    ? batches.find((b) => b.code === selectedCode) ?? null
    : null;

  return (
    <div
      ref={containerRef}
      className="mx-auto min-h-dvh max-w-[440px] bg-[#F4F6F4]"
      onPointerDown={(e) => {
        if (selectedBatch || drawerOpen) return;
        const rect = containerRef.current?.getBoundingClientRect();
        const relX = rect ? e.clientX - rect.left : e.clientX;
        // Allow rightward swipe starting from the left 72px of the app container (like X.com)
        if (relX >= 0 && relX <= 72) {
          edgeSwipeRef.current = { x: e.clientX, y: e.clientY, active: true };
        }
      }}
      onPointerMove={(e) => {
        if (!edgeSwipeRef.current.active) return;
        const dx = e.clientX - edgeSwipeRef.current.x;
        const dy = Math.abs(e.clientY - edgeSwipeRef.current.y);
        if (dx > 50 && dy < 55) {
          edgeSwipeRef.current.active = false;
          setDrawerOpen(true);
        }
      }}
      onPointerUp={() => {
        edgeSwipeRef.current.active = false;
      }}
      onPointerCancel={() => {
        edgeSwipeRef.current.active = false;
      }}
    >
      {selectedBatch ? (
        <BatchDetailView
          batch={selectedBatch}
          onBack={() => setSelectedCode(null)}
          onUpdated={(updated, queuedOffline) => {
            setBatches((prev) =>
              prev.map((b) => (b.code === updated.code ? updated : b))
            );
            refreshQueueCount();
            showToast(
              queuedOffline
                ? "Tersimpan offline — akan sinkron otomatis."
                : "Tahap berhasil diperbarui."
            );
          }}
          onToast={showToast}
        />
      ) : (
        <>
          <div
            key={`tab-${tab}`}
            className={slideDir === "right" ? "jp-page-right" : "jp-page-left"}
          >
            {tab === 0 && (
              <DashboardTab
                farmer={farmer}
                batches={batches}
                isOnline={isOnline}
                pendingCount={pendingCount}
                syncing={syncing}
                onOpenDrawer={() => setDrawerOpen(true)}
                onSyncNow={runSync}
                onGoCreate={() => switchTab(1)}
                onGoHistory={() => switchTab(2)}
                onSelectBatch={(b) => setSelectedCode(b.code)}
              />
            )}

            {tab === 1 && (
              <CreateBatchTab
                farmer={farmer}
                onCreated={(created, queuedOffline) => {
                  setBatches((prev) => [created, ...prev]);
                  refreshQueueCount();
                  setSelectedCode(created.code);
                  showToast(
                    queuedOffline
                      ? `Batch ${created.code} disimpan offline.`
                      : `Batch ${created.code} berhasil dibuat.`
                  );
                }}
              />
            )}

            {tab === 2 && (
              <HistoryTab
                batches={batches}
                onSelectBatch={(b) => setSelectedCode(b.code)}
              />
            )}
          </div>

          <LiquidGlassTabBar
            labels={["Beranda", "Tambah", "Riwayat"]}
            activeIndex={tab}
            onChange={switchTab}
          />
        </>
      )}

      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        farmer={farmer}
        onFarmerUpdated={(u) => {
          setFarmer(u);
          showToast("Profil kebun diperbarui.");
        }}
        isOnline={isOnline}
        pendingCount={pendingCount}
        syncing={syncing}
        onSyncNow={runSync}
        onLogout={handleLogout}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-26 left-1/2 z-[70] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B0E0C] px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
