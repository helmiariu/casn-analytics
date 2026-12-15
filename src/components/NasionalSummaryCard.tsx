import { useMemo, useState } from "react";
import { Briefcase, Users, CheckCircle2 } from "lucide-react";

export interface PelamarHistoryPoint {
    tanggal: string;
    total_pelamar_top: number;
    total_submit_top: number;
}

export interface KpiData {
    total_jabatan_formasi: number;
    total_kuota: number;
    total_instansi: number;
    rata_gaji_max: number;
    gaji_max_tertinggi: number;
}

interface NasionalSummaryCardProps {
    tahun: number;
    kpi: KpiData;
    pelamarHistory: PelamarHistoryPoint[];
    snapshotDate?: string | null;
}

export default function NasionalSummaryCard({
    tahun,
    kpi,
    pelamarHistory,
    snapshotDate,
}: NasionalSummaryCardProps) {
    const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

    // Urutkan kronologis dari tanggal terlama ke terbaru
    const sortedHistory = useMemo(() => {
        return [...(pelamarHistory ?? [])].sort((a, b) =>
            a.tanggal.localeCompare(b.tanggal)
        );
    }, [pelamarHistory]);

    const activeIdx =
        selectedIdx !== null && sortedHistory[selectedIdx]
            ? selectedIdx
            : sortedHistory.length > 0
                ? sortedHistory.length - 1
                : null;

    const activeSnapshot = activeIdx !== null ? sortedHistory[activeIdx] : null;
    const prevSnapshot =
        activeIdx !== null && activeIdx > 0 ? sortedHistory[activeIdx - 1] : null;

    const isHistoricalView =
        selectedIdx !== null &&
        sortedHistory.length > 0 &&
        selectedIdx !== sortedHistory.length - 1;

    const totalPelamarDisplay = activeSnapshot?.total_pelamar_top ?? 0;
    const totalSubmitDisplay = activeSnapshot?.total_submit_top ?? 0;
    const deltaPelamar = prevSnapshot
        ? totalPelamarDisplay - prevSnapshot.total_pelamar_top
        : 0;
    const deltaSubmit = prevSnapshot
        ? totalSubmitDisplay - prevSnapshot.total_submit_top
        : 0;

    const persenSubmit =
        totalPelamarDisplay > 0
            ? ((totalSubmitDisplay / totalPelamarDisplay) * 100).toFixed(1)
            : "0.0";

    // Nilai maksimum untuk skala tinggi batang grafik (berdasarkan total pelamar)
    const maxPelamarInHistory = useMemo(() => {
        if (sortedHistory.length === 0) return 1;
        const maxVal = Math.max(
            ...sortedHistory.map((d) =>
                Math.max(d.total_pelamar_top, d.total_submit_top)
            )
        );
        return maxVal > 0 ? maxVal : 1;
    }, [sortedHistory]);

    // Format angka ringkas Indonesia (contoh: 1653481 -> "1,65jt", 861931 -> "862rb")
    const formatCompactID = (num: number) => {
        if (num >= 1_000_000) {
            return `${(num / 1_000_000).toFixed(2).replace(".", ",")}jt`;
        }
        if (num >= 10_000) {
            return `${Math.round(num / 1_000)}rb`;
        }
        if (num >= 1_000) {
            return `${(num / 1_000).toFixed(1).replace(".", ",")}rb`;
        }
        return num.toLocaleString("id-ID");
    };

    // Format label tanggal singkat (misal "2026-12-04 11:00" -> "4 Des")
    const formatShortDate = (rawDate: string) => {
        const datePart = rawDate.split(" ")[0];
        const parts = datePart.split("-");
        if (parts.length !== 3) return datePart;
        const months = [
            "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
            "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
        ];
        const day = parseInt(parts[2], 10);
        const monthIdx = parseInt(parts[1], 10) - 1;
        return `${day} ${months[monthIdx] ?? parts[1]}`;
    };

    const displayDate = activeSnapshot?.tanggal ?? snapshotDate;
    const isDenseChart = sortedHistory.length > 8;

    return (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-800/80 bg-[#121212] p-5">
            <div>
                {/* Header Kartu */}
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold tracking-tight text-zinc-100">
                            Ringkasan Nasional {tahun}
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-400">
                            Total formasi SSCASN &amp; progres submit pelamar BKN
                        </p>
                    </div>
                    {displayDate && (
                        <span
                            className={`shrink-0 rounded-md border px-2 py-1 font-mono text-[11px] transition-colors ${isHistoricalView
                                ? "border-orange-500/40 bg-orange-500/15 text-orange-300"
                                : "border-zinc-800 bg-zinc-900/90 text-zinc-400"
                                }`}
                        >
                            {formatShortDate(displayDate)}
                        </span>
                    )}
                </div>

                {/* 3 Baris Metrik Utama (tersinkron dengan titik grafik aktif) */}
                <div className="mt-5 space-y-3.5">
                    {/* Metrik 1: Total Kuota */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/25">
                                <Briefcase className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Total Kuota Formasi</p>
                                <p className="text-[11px] text-zinc-400">
                                    {kpi.total_jabatan_formasi.toLocaleString("id-ID")} posisi • {kpi.total_instansi} instansi
                                </p>
                            </div>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-zinc-100">
                            {kpi.total_kuota.toLocaleString("id-ID")}
                        </span>
                    </div>

                    {/* Metrik 2: Total Pelamar */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
                                <Users className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Pelamar Masuk</p>
                                <p className="text-[11px] text-zinc-400">Akumulasi instansi rilis BKN</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5 text-right">
                            {deltaPelamar > 0 && (
                                <span
                                    title={`+${deltaPelamar.toLocaleString("id-ID")} dibanding update sebelumnya`}
                                    className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-sky-400"
                                >
                                    +{formatCompactID(deltaPelamar)}
                                </span>
                            )}
                            <span className="font-mono text-sm font-semibold tabular-nums text-zinc-100">
                                {totalPelamarDisplay > 0 ? totalPelamarDisplay.toLocaleString("id-ID") : "-"}
                            </span>
                        </div>
                    </div>

                    {/* Metrik 3: Berkas Submit */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/25">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Berkas Submit</p>
                                <p className="text-[11px] text-zinc-400">
                                    Tingkat kunci pendaftaran
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center justify-end gap-1.5 text-right">
                            {deltaSubmit > 0 && (
                                <span
                                    title={`+${deltaSubmit.toLocaleString("id-ID")} berkas submit baru`}
                                    className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-orange-400"
                                >
                                    +{formatCompactID(deltaSubmit)}
                                </span>
                            )}
                            <span className="font-mono text-sm font-semibold tabular-nums text-zinc-100">
                                {totalSubmitDisplay > 0 ? totalSubmitDisplay.toLocaleString("id-ID") : "-"}
                            </span>
                            {totalPelamarDisplay > 0 && (
                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums text-emerald-400">
                                    {persenSubmit}%
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Grafik Batang Beririsan: Pelamar vs Submit */}
            <div className="mt-6 border-t border-zinc-800/70 pt-4">
                <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-zinc-300">Tren Pelamar vs Submit</span>
                    <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs border border-sky-400/50 bg-sky-500/25" />
                            Pelamar
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs bg-orange-500" />
                            Submit
                        </span>
                    </div>
                </div>

                {sortedHistory.length > 0 ? (
                    <div className="relative mt-4">
                        {/* Garis bantu horizontal (50% & 100%) */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-7 bottom-5 flex flex-col justify-between"
                        >
                            <div className="border-t border-dashed border-zinc-800/80" />
                            <div className="border-t border-dashed border-zinc-800/60" />
                        </div>

                        <div className="relative z-10 flex h-36 items-end gap-1.5 sm:gap-2">
                            {sortedHistory.map((point, idx) => {
                                const pelamarHeightPct = Math.max(
                                    (point.total_pelamar_top / maxPelamarInHistory) * 100,
                                    16
                                );
                                const submitRatioInBar =
                                    point.total_pelamar_top > 0
                                        ? Math.min(
                                            (point.total_submit_top / point.total_pelamar_top) * 100,
                                            100
                                        )
                                        : 0;

                                const isLatest = idx === sortedHistory.length - 1;
                                const isActive = activeIdx === idx;

                                const showTopLabels =
                                    !isDenseChart ||
                                    isActive ||
                                    idx === 0 ||
                                    isLatest ||
                                    idx % 2 === 0;

                                return (
                                    <button
                                        type="button"
                                        key={point.tanggal}
                                        onMouseEnter={() => setSelectedIdx(idx)}
                                        onMouseLeave={() => setSelectedIdx(null)}
                                        onClick={() =>
                                            setSelectedIdx((prev) => (prev === idx ? null : idx))
                                        }
                                        className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 focus:outline-none"
                                    >
                                        {/* Area Bar + Label Tumpuk 2 Baris */}
                                        <div className="flex w-full flex-1 flex-col items-center justify-end">
                                            <div
                                                className={`mb-1 flex flex-col items-center leading-tight transition-opacity ${showTopLabels
                                                    ? "opacity-100"
                                                    : "opacity-0 group-hover:opacity-100"
                                                    }`}
                                            >
                                                <span className="font-mono text-[9px] tabular-nums text-sky-400/90">
                                                    {formatCompactID(point.total_pelamar_top)}
                                                </span>
                                                <span
                                                    className={`font-mono text-[9.5px] font-semibold tabular-nums ${isActive
                                                        ? "text-orange-400"
                                                        : "text-orange-400/80"
                                                        }`}
                                                >
                                                    {formatCompactID(point.total_submit_top)}
                                                </span>
                                            </div>

                                            {/* Batang Luar (Pelamar) */}
                                            <div
                                                style={{ height: `${pelamarHeightPct}%` }}
                                                className={`relative flex w-full max-w-[44px] items-end overflow-hidden rounded-t-md border-x border-t transition-all duration-300 ${isActive
                                                    ? "border-sky-400/45 bg-sky-500/20"
                                                    : "border-sky-500/20 bg-sky-500/10 group-hover:border-sky-400/35 group-hover:bg-sky-500/15"
                                                    }`}
                                            >
                                                {/* Batang Dalam (Submit) */}
                                                <div
                                                    style={{ height: `${Math.max(submitRatioInBar, 8)}%` }}
                                                    className={`w-full rounded-t-[4px] transition-all duration-300 ${isActive
                                                        ? "bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.4)]"
                                                        : "bg-orange-500/45 group-hover:bg-orange-500/75"
                                                        }`}
                                                />
                                            </div>
                                        </div>

                                        {/* Label Tanggal Sumbu X */}
                                        <span
                                            className={`font-mono text-[10px] tabular-nums ${isActive
                                                ? "font-semibold text-zinc-100"
                                                : "text-zinc-500 group-hover:text-zinc-300"
                                                }`}
                                        >
                                            {formatShortDate(point.tanggal)}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="mt-3 flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-800 text-xs text-zinc-600">
                        Menunggu data snapshot harian BKN
                    </div>
                )}
            </div>
        </div>
    );
}