import React, { useMemo, useState } from "react";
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
    const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

    // Urutkan kronologis dari tanggal terlama ke terbaru
    const sortedHistory = useMemo(() => {
        return [...(pelamarHistory ?? [])].sort((a, b) =>
            a.tanggal.localeCompare(b.tanggal)
        );
    }, [pelamarHistory]);

    const latestSnapshot =
        sortedHistory.length > 0 ? sortedHistory[sortedHistory.length - 1] : null;

    const totalPelamarLatest = latestSnapshot?.total_pelamar_top ?? 0;
    const totalSubmitLatest = latestSnapshot?.total_submit_top ?? 0;
    const persenSubmit =
        totalPelamarLatest > 0
            ? ((totalSubmitLatest / totalPelamarLatest) * 100).toFixed(1)
            : "0.0";

    // Hitung nilai maksimum untuk skala tinggi batang grafik
    const maxSubmitInHistory = useMemo(() => {
        if (sortedHistory.length === 0) return 1;
        const maxVal = Math.max(...sortedHistory.map((d) => d.total_submit_top));
        return maxVal > 0 ? maxVal : 1;
    }, [sortedHistory]);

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

    const activePoint =
        hoveredIdx !== null ? sortedHistory[hoveredIdx] : latestSnapshot;

    return (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-800/80 bg-[#121212] p-5">
            <div>
                {/* Header Kartu */}
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold tracking-tight text-zinc-100">
                            Ringkasan Nasional {tahun}
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            Total formasi SSCASN &amp; progres submit pelamar BKN
                        </p>
                    </div>
                    {snapshotDate && (
                        <span className="shrink-0 rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-1 font-mono text-[11px] text-zinc-400">
                            {formatShortDate(snapshotDate)}
                        </span>
                    )}
                </div>

                {/* 3 Baris Metrik Utama */}
                <div className="mt-5 space-y-3.5">
                    {/* Metrik 1: Total Kuota */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/25">
                                <Briefcase className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Total Kuota Formasi</p>
                                <p className="text-[11px] text-zinc-500">
                                    {kpi.total_jabatan_formasi.toLocaleString("id-ID")} posisi • {kpi.total_instansi} instansi
                                </p>
                            </div>
                        </div>
                        <span className="font-mono text-sm font-semibold text-zinc-100">
                            {kpi.total_kuota.toLocaleString("id-ID")}
                        </span>
                    </div>

                    {/* Metrik 2: Total Pelamar (Top Instansi BKN) */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/25">
                                <Users className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Pelamar Masuk</p>
                                <p className="text-[11px] text-zinc-500">Akumulasi instansi rilis BKN</p>
                            </div>
                        </div>
                        <span className="font-mono text-sm font-semibold text-zinc-100">
                            {totalPelamarLatest > 0 ? totalPelamarLatest.toLocaleString("id-ID") : "-"}
                        </span>
                    </div>

                    {/* Metrik 3: Berkas Submit */}
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/25">
                                <CheckCircle2 className="h-4 w-4" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-zinc-200">Berkas Submit</p>
                                <p className="text-[11px] text-zinc-500">
                                    Tingkat kunci pendaftaran
                                </p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="font-mono text-sm font-semibold text-zinc-100">
                                {totalSubmitLatest > 0 ? totalSubmitLatest.toLocaleString("id-ID") : "-"}
                            </span>
                            {totalPelamarLatest > 0 && (
                                <span className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                                    {persenSubmit}%
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Grafik Batang Tren Submit Harian */}
            <div className="mt-6 border-t border-zinc-800/70 pt-4">
                <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-400">Tren Akumulasi Submit</span>
                    {activePoint && (
                        <span className="font-mono text-[11px] text-amber-400">
                            {formatShortDate(activePoint.tanggal)}:{" "}
                            <strong>{activePoint.total_submit_top.toLocaleString("id-ID")}</strong> submit
                        </span>
                    )}
                </div>

                {sortedHistory.length > 0 ? (
                    <div className="mt-3 flex h-28 items-end gap-2 pt-2">
                        {sortedHistory.map((point, idx) => {
                            const heightPct = Math.max(
                                (point.total_submit_top / maxSubmitInHistory) * 100,
                                14
                            );
                            const isLatest = idx === sortedHistory.length - 1;
                            const isHovered = hoveredIdx === idx;

                            return (
                                <div
                                    key={point.tanggal}
                                    onMouseEnter={() => setHoveredIdx(idx)}
                                    onMouseLeave={() => setHoveredIdx(null)}
                                    className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-1.5"
                                >
                                    <div className="flex w-full flex-1 items-end justify-center">
                                        <div
                                            style={{ height: `${heightPct}%` }}
                                            className={`w-full max-w-[42px] rounded-t-md transition-all duration-300 ${isHovered || isLatest
                                                    ? "bg-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.35)]"
                                                    : "bg-orange-500/25 group-hover:bg-orange-500/60"
                                                }`}
                                        />
                                    </div>
                                    <span
                                        className={`font-mono text-[10px] ${isHovered || isLatest
                                                ? "font-semibold text-zinc-200"
                                                : "text-zinc-500"
                                            }`}
                                    >
                                        {formatShortDate(point.tanggal)}
                                    </span>
                                </div>
                            );
                        })}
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