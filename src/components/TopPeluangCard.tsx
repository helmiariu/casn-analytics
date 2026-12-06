import React, { useMemo, useState } from "react";
import { TrendingUp, TrendingDown, ArrowRight, Search, CheckCircle2 } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface InstansiStat {
    instansi: string;
    total_formasi: number;
    total_kuota: number;
    gaji_min_avg: number;
    gaji_max_avg: number;
    gaji_tertinggi: number;
    pelamar?: number | null;
    submit?: number | null;
    rasio_ketat?: number | null;
    persen_submit?: number | null;
    peluang_persen?: number | null;
}

interface TopPeluangCardProps {
    instansiSummary: InstansiStat[];
    snapshotDate?: string | null;
    selectedInstansi?: string | null;
    onSelectInstansi?: (instansi: string | null) => void;
}

const SEGMENT_COLORS = [
    { dot: "bg-orange-500", bar: "bg-orange-500" },
    { dot: "bg-teal-500", bar: "bg-teal-500" },
    { dot: "bg-sky-500", bar: "bg-sky-500" },
    { dot: "bg-amber-400", bar: "bg-amber-400" },
    { dot: "bg-violet-500", bar: "bg-violet-500" },
];

export default function TopPeluangCard({
    instansiSummary,
    snapshotDate,
    selectedInstansi = null,
    onSelectInstansi,
}: TopPeluangCardProps) {
    const [mode, setMode] = useState<"tertinggi" | "terendah">("tertinggi");
    const [searchQuery, setSearchQuery] = useState("");
    const [sheetOpen, setSheetOpen] = useState(false);

    const rankedInstansi = useMemo(() => {
        const valid = instansiSummary.filter(
            (item) => typeof item.submit === "number" && item.submit > 0 && typeof item.peluang_persen === "number"
        );

        return [...valid].sort((a, b) => {
            const pA = a.peluang_persen ?? 0;
            const pB = b.peluang_persen ?? 0;
            return mode === "tertinggi" ? pB - pA : pA - pB;
        });
    }, [instansiSummary, mode]);

    const top5 = useMemo(() => rankedInstansi.slice(0, 5), [rankedInstansi]);

    const totalTop5Peluang = useMemo(
        () => top5.reduce((acc, item) => acc + (item.peluang_persen ?? 0), 0),
        [top5]
    );

    const maxBarScale = useMemo(() => {
        if (top5.length === 0) return 100;
        const maxVal = Math.max(...top5.map((i) => i.peluang_persen ?? 0));
        return maxVal > 0 ? maxVal : 100;
    }, [top5]);

    const filteredAll = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return rankedInstansi;
        return rankedInstansi.filter((item) => item.instansi.toLowerCase().includes(q));
    }, [rankedInstansi, searchQuery]);

    const handlePickInstansi = (nama: string) => {
        if (!onSelectInstansi) return;
        onSelectInstansi(selectedInstansi === nama ? null : nama);
    };

    return (
        <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-800/80 bg-[#121212] p-5">
            <div>
                {/* Header Kartu */}
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h2 className="text-base font-semibold tracking-tight text-zinc-100">
                            Top 5 Peluang
                        </h2>
                        <p className="mt-0.5 text-xs text-zinc-500">
                            Rasio kuota vs berkas submit {snapshotDate ? `(${snapshotDate})` : ""}
                        </p>
                    </div>

                    {/* Toggle Tertinggi / Terendah */}
                    <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900/90 p-0.5">
                        <button
                            type="button"
                            onClick={() => setMode("tertinggi")}
                            title="Peluang Tertinggi (Paling Longgar)"
                            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${mode === "tertinggi"
                                    ? "bg-zinc-800 text-emerald-400 shadow-xs"
                                    : "text-zinc-400 hover:text-zinc-200"
                                }`}
                        >
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>Tertinggi</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode("terendah")}
                            title="Peluang Terendah (Paling Ketat)"
                            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${mode === "terendah"
                                    ? "bg-zinc-800 text-amber-400 shadow-xs"
                                    : "text-zinc-400 hover:text-zinc-200"
                                }`}
                        >
                            <TrendingDown className="h-3.5 w-3.5" />
                            <span>Terendah</span>
                        </button>
                    </div>
                </div>

                {/* Segmented Distribution Bar */}
                {top5.length > 0 ? (
                    <>
                        <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-zinc-800/90 p-0.5 gap-0.5">
                            {top5.map((item, idx) => {
                                const widthPct =
                                    totalTop5Peluang > 0
                                        ? ((item.peluang_persen ?? 0) / totalTop5Peluang) * 100
                                        : 20;
                                return (
                                    <div
                                        key={item.instansi}
                                        style={{ width: `${Math.max(widthPct, 4)}%` }}
                                        className={`h-full first:rounded-l-full last:rounded-r-full transition-all duration-300 ${SEGMENT_COLORS[idx % SEGMENT_COLORS.length].bar
                                            }`}
                                        title={`${item.instansi}: ${item.peluang_persen}%`}
                                    />
                                );
                            })}
                        </div>

                        {/* Daftar 5 Instansi Bersih */}
                        <ul className="mt-5 space-y-3.5">
                            {top5.map((item, idx) => {
                                const color = SEGMENT_COLORS[idx % SEGMENT_COLORS.length];
                                const peluang = item.peluang_persen ?? 0;
                                const miniBarPct = Math.min(Math.max((peluang / maxBarScale) * 100, 6), 100);
                                const isSelected = selectedInstansi === item.instansi;

                                return (
                                    <li key={item.instansi}>
                                        <button
                                            type="button"
                                            onClick={() => handlePickInstansi(item.instansi)}
                                            className={`group flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${isSelected
                                                    ? "bg-zinc-800/90 ring-1 ring-amber-500/40"
                                                    : "hover:bg-zinc-900/80"
                                                }`}
                                        >
                                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.dot}`} />
                                                <span className="truncate text-sm font-medium text-zinc-200 group-hover:text-white">
                                                    {item.instansi}
                                                </span>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2.5">
                                                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-800">
                                                    <div
                                                        style={{ width: `${miniBarPct}%` }}
                                                        className="h-full rounded-full bg-zinc-200 transition-all duration-300"
                                                    />
                                                </div>
                                                <span className="w-12 text-right font-mono text-xs font-medium text-zinc-300">
                                                    {peluang.toFixed(1)}%
                                                </span>
                                            </div>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </>
                ) : (
                    <div className="mt-6 flex h-44 items-center justify-center rounded-xl border border-dashed border-zinc-800 text-xs text-zinc-500">
                        Data snapshot pelamar BKN belum tersedia.
                    </div>
                )}
            </div>

            {/* Tombol Peringkat Lengkap -> Slide-Over Sheet */}
            {rankedInstansi.length > 0 && (
                <div className="mt-5 pt-3 border-t border-zinc-800/70">
                    <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                        <SheetTrigger asChild>
                            <Button
                                variant="ghost"
                                className="h-9 w-full justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3.5 text-xs font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white"
                            >
                                <span>Lihat Peringkat Lengkap ({rankedInstansi.length} Instansi)</span>
                                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
                            </Button>
                        </SheetTrigger>

                        <SheetContent
                            side="right"
                            className="w-full border-zinc-800 bg-[#111111] text-zinc-100 sm:max-w-2xl overflow-y-auto"
                        >
                            <SheetHeader className="border-b border-zinc-800/80 pb-4">
                                <SheetTitle className="text-lg text-zinc-100">
                                    Peringkat Peluang &amp; Keketatan Instansi ({rankedInstansi.length})
                                </SheetTitle>
                                <SheetDescription className="text-xs text-zinc-400">
                                    Klik salah satu instansi untuk memfilter daftar formasi jabatan di halaman utama.
                                </SheetDescription>

                                <div className="relative mt-3">
                                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                                    <Input
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Cari nama kementerian / lembaga..."
                                        className="border-zinc-800 bg-zinc-900/90 pl-9 text-sm text-zinc-100 placeholder:text-zinc-500"
                                    />
                                </div>
                            </SheetHeader>

                            <div className="mt-4 overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">
                                            <th className="py-2.5 pr-2 font-medium">#</th>
                                            <th className="py-2.5 px-2 font-medium">Instansi</th>
                                            <th className="py-2.5 px-2 text-right font-medium">Kuota</th>
                                            <th className="py-2.5 px-2 text-right font-medium">Pelamar</th>
                                            <th className="py-2.5 px-2 text-right font-medium">Submit</th>
                                            <th className="py-2.5 px-2 text-right font-medium">Rasio</th>
                                            <th className="py-2.5 pl-2 text-right font-medium">Peluang</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-zinc-800/60">
                                        {filteredAll.map((item, idx) => {
                                            const isSelected = selectedInstansi === item.instansi;
                                            return (
                                                <tr
                                                    key={item.instansi}
                                                    onClick={() => {
                                                        handlePickInstansi(item.instansi);
                                                        setSheetOpen(false);
                                                    }}
                                                    className={`cursor-pointer transition-colors ${isSelected ? "bg-amber-500/10" : "hover:bg-zinc-900/90"
                                                        }`}
                                                >
                                                    <td className="py-3 pr-2 font-mono text-zinc-500">{idx + 1}</td>
                                                    <td className="py-3 px-2 font-medium text-zinc-200">
                                                        <div className="flex items-center gap-1.5">
                                                            <span>{item.instansi}</span>
                                                            {isSelected && (
                                                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="py-3 px-2 text-right font-mono text-zinc-300">
                                                        {item.total_kuota.toLocaleString("id-ID")}
                                                    </td>
                                                    <td className="py-3 px-2 text-right font-mono text-zinc-400">
                                                        {(item.pelamar ?? 0).toLocaleString("id-ID")}
                                                    </td>
                                                    <td className="py-3 px-2 text-right font-mono text-zinc-200">
                                                        {(item.submit ?? 0).toLocaleString("id-ID")}
                                                    </td>
                                                    <td className="py-3 px-2 text-right font-mono text-zinc-400">
                                                        1 : {item.rasio_ketat ?? "-"}
                                                    </td>
                                                    <td className="py-3 pl-2 text-right font-mono font-semibold text-emerald-400">
                                                        {(item.peluang_persen ?? 0).toFixed(1)}%
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </SheetContent>
                    </Sheet>
                </div>
            )}
        </div>
    );
}