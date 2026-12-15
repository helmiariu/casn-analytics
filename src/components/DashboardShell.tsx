import { useEffect, useRef, useState } from "react";
import { Calendar, Loader2 } from "lucide-react";
import NasionalSummaryCard, {
    type KpiData,
    type PelamarHistoryPoint,
} from "./NasionalSummaryCard";
import TopPeluangCard, { type InstansiStat } from "./TopPeluangCard";
import FormasiExplorer from "./FormasiExplorer";

export interface StatsPayload {
    meta?: {
        tahun?: number;
        formasi_fetched_at?: string | null;
        pelamar_snapshot_at?: string | null;
    };
    kpi?: KpiData;
    instansi_summary?: InstansiStat[];
    pelamar_history?: PelamarHistoryPoint[];
}

interface PeriodOption {
    tahun: number;
    label: string;
}

interface DashboardShellProps {
    initialStats: StatsPayload;
}

function normalizePeriods(raw: unknown, fallbackYear: number): PeriodOption[] {
    const list = Array.isArray(raw)
        ? raw
        : raw && typeof raw === "object" && Array.isArray((raw as { periods?: unknown[] }).periods)
            ? (raw as { periods: unknown[] }).periods
            : [];

    const parsed: PeriodOption[] = [];
    for (const item of list) {
        if (typeof item === "number" || typeof item === "string") {
            const yr = Number(item);
            if (!Number.isNaN(yr) && yr > 0) {
                parsed.push({ tahun: yr, label: String(yr) });
            }
        } else if (item && typeof item === "object") {
            const obj = item as Record<string, unknown>;
            const yr = Number(obj.tahun ?? obj.year ?? obj.id);
            if (!Number.isNaN(yr) && yr > 0) {
                parsed.push({
                    tahun: yr,
                    label: String(obj.label ?? yr),
                });
            }
        }
    }

    if (parsed.length === 0) {
        return [{ tahun: fallbackYear, label: String(fallbackYear) }];
    }

    const unique = new Map<number, PeriodOption>();
    for (const p of parsed) {
        if (!unique.has(p.tahun)) unique.set(p.tahun, p);
    }
    return Array.from(unique.values()).sort((a, b) => b.tahun - a.tahun);
}

export default function DashboardShell({ initialStats }: DashboardShellProps) {
    const defaultYear = initialStats?.meta?.tahun ?? 2026;
    const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
    const [periods, setPeriods] = useState<PeriodOption[]>([
        { tahun: defaultYear, label: String(defaultYear) },
    ]);
    const [activeStats, setActiveStats] = useState<StatsPayload>(initialStats);
    const [loadingStats, setLoadingStats] = useState(false);
    const [statsError, setStatsError] = useState<string | null>(null);
    const [selectedInstansi, setSelectedInstansi] = useState<string | null>(null);

    const statsCacheRef = useRef<Record<number, StatsPayload>>({
        [defaultYear]: initialStats,
    });

    // Ambil daftar periode yang tersedia secara non-blocking setelah mount
    useEffect(() => {
        let cancelled = false;
        async function loadPeriods() {
            try {
                const res = await fetch("/data/periods.json");
                if (!res.ok) return;
                const data = await res.json();
                if (!cancelled) {
                    setPeriods(normalizePeriods(data, defaultYear));
                }
            } catch {
                // Abaikan jika periods.json belum tersedia; tetap gunakan defaultYear
            }
        }
        loadPeriods();
        return () => {
            cancelled = true;
        };
    }, [defaultYear]);

    const handleYearChange = async (nextYear: number) => {
        if (nextYear === selectedYear) return;
        setSelectedYear(nextYear);
        setSelectedInstansi(null);
        setStatsError(null);

        const cached = statsCacheRef.current[nextYear];
        if (cached) {
            setActiveStats(cached);
            return;
        }

        try {
            setLoadingStats(true);
            const res = await fetch(`/data/stats_${nextYear}.json`);
            if (!res.ok) {
                throw new Error(`Data ringkasan tahun ${nextYear} belum tersedia (${res.status})`);
            }
            const data = (await res.json()) as StatsPayload;
            statsCacheRef.current[nextYear] = data;
            setActiveStats(data);
        } catch (err) {
            setStatsError(err instanceof Error ? err.message : "Gagal memuat data periode.");
        } finally {
            setLoadingStats(false);
        }
    };

    const meta = activeStats?.meta ?? {};
    const kpi: KpiData = activeStats?.kpi ?? {
        total_jabatan_formasi: 0,
        total_kuota: 0,
        total_instansi: 0,
        rata_gaji_max: 0,
        gaji_max_tertinggi: 0,
    };
    const instansiSummary = activeStats?.instansi_summary ?? [];
    const pelamarHistory = activeStats?.pelamar_history ?? [];

    return (
        <div className="space-y-4">
            {/* Header Periode Dashboard */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/80 px-2.5 py-1 text-xs font-medium text-zinc-300">
                        <Calendar className="h-3.5 w-3.5 text-sky-400" />
                        <span>Periode CASN {selectedYear}</span>
                    </span>
                    {loadingStats && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                            <span>Memuat ringkasan {selectedYear}...</span>
                        </span>
                    )}
                </div>

                {periods.length > 1 && (
                    <div className="flex items-center gap-2">
                        <label htmlFor="year-switcher" className="text-xs text-zinc-400">
                            Tahun:
                        </label>
                        <select
                            id="year-switcher"
                            value={selectedYear}
                            onChange={(e) => handleYearChange(Number(e.target.value))}
                            disabled={loadingStats}
                            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs font-medium text-zinc-200 outline-none transition-colors hover:border-zinc-700 focus:border-sky-500 disabled:opacity-50"
                        >
                            {periods.map((p) => (
                                <option key={p.tahun} value={p.tahun}>
                                    {p.label}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {statsError && (
                <div className="rounded-xl border border-red-900/50 bg-red-950/20 px-4 py-2.5 text-xs text-red-300">
                    {statsError}
                </div>
            )}

            {/* BENTO GRID ATAS: 2 Kolom Sejajar */}
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-6">
                    <NasionalSummaryCard
                        tahun={meta.tahun ?? selectedYear}
                        kpi={kpi}
                        pelamarHistory={pelamarHistory}
                        snapshotDate={meta.pelamar_snapshot_at}
                    />
                </div>

                <div className="lg:col-span-6">
                    <TopPeluangCard
                        instansiSummary={instansiSummary}
                        snapshotDate={meta.pelamar_snapshot_at}
                        selectedInstansi={selectedInstansi}
                        onSelectInstansi={setSelectedInstansi}
                    />
                </div>
            </section>

            {/* BENTO GRID BAWAH: Lebar Penuh */}
            <section>
                <FormasiExplorer
                    tahun={selectedYear}
                    instansiSummary={instansiSummary}
                    selectedInstansi={selectedInstansi}
                    onClearInstansi={() => setSelectedInstansi(null)}
                />
            </section>
        </div>
    );
}
