import { useEffect, useMemo, useRef, useState } from "react";
import {
    Search,
    X,
    Building2,
    MapPin,
    GraduationCap,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    ChevronDown,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Loader2,
    Columns3,
    Check,
    RotateCcw,
    SlidersHorizontal,
    ShieldCheck,
    Accessibility,
    Gauge,
} from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import type { InstansiStat } from "./TopPeluangCard";

export interface FormasiItem {
    id: string;
    instansi: string;
    jenis_pengadaan?: string;
    jenis_formasi?: string;
    jabatan_kode?: string;
    nama_jabatan: string;
    group_pendidikan?: string;
    nama_pendidikan?: string;
    lokasi_formasi?: string;
    is_disabilitas?: string | number | boolean;
    jumlah: number;
    usia_min?: number;
    usia_max?: number;
    penghasilan_min: number;
    penghasilan_max: number;
    is_butuh_str?: string | boolean | null;
}

interface FormasiExplorerProps {
    tahun?: number;
    instansiSummary?: InstansiStat[];
    selectedInstansi?: string | null;
    onClearInstansi?: () => void;
}

type ColumnKey =
    | "instansi"
    | "penempatan"
    | "pendidikan"
    | "group_pendidikan"
    | "jenis_formasi"
    | "jenis_pengadaan"
    | "gaji"
    | "usia"
    | "keketatan";

interface ColumnConfig {
    key: ColumnKey;
    label: string;
    defaultVisible: boolean;
}

const COLUMN_DEFS: ColumnConfig[] = [
    { key: "instansi", label: "Instansi", defaultVisible: true },
    { key: "penempatan", label: "Penempatan / Lokasi", defaultVisible: true },
    { key: "pendidikan", label: "Kualifikasi Pendidikan", defaultVisible: true },
    { key: "group_pendidikan", label: "Jenjang Pendidikan", defaultVisible: false },
    { key: "jenis_formasi", label: "Jenis Formasi", defaultVisible: false },
    { key: "jenis_pengadaan", label: "Jenis Pengadaan", defaultVisible: false },
    { key: "gaji", label: "Rentang Gaji", defaultVisible: true },
    { key: "usia", label: "Batas Usia", defaultVisible: false },
    { key: "keketatan", label: "Keketatan Instansi", defaultVisible: false },
];

const DEFAULT_VISIBLE_COLS: Record<ColumnKey, boolean> = COLUMN_DEFS.reduce(
    (acc, col) => ({ ...acc, [col.key]: col.defaultVisible }),
    {} as Record<ColumnKey, boolean>
);

const STORAGE_KEY = "casn_table_columns_v5";
const PAGE_SIZE = 25;



// Komponen Morph Dropdown -> Search tanpa memicu keyboard otomatis di layar sentuh
interface MorphSearchSelectProps {
    label: string;
    placeholder: string;
    value: string | null;
    options: string[];
    onChange: (val: string | null) => void;
}

function MorphSearchSelect({
    label,
    placeholder,
    value,
    options,
    onChange,
}: MorphSearchSelectProps) {
    const [open, setOpen] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [allowTouchKeyboard, setAllowTouchKeyboard] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
                setSearchText("");
                setAllowTouchKeyboard(false);
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, []);

    const filteredOptions = useMemo(() => {
        const q = searchText.trim().toLowerCase();
        if (!q) return options.slice(0, 120);
        return options.filter((opt) => opt.toLowerCase().includes(q)).slice(0, 120);
    }, [options, searchText]);

    const handleOpenMorph = () => {
        setOpen(true);
        setSearchText("");
        setAllowTouchKeyboard(false);
        requestAnimationFrame(() => {
            inputRef.current?.focus({ preventScroll: true });
        });
    };

    return (
        <div className="relative" ref={containerRef}>
            <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-medium text-zinc-400">{label}</span>
                <span className="font-mono text-[10px] text-zinc-500">
                    {options.length.toLocaleString("id-ID")} opsi
                </span>
            </div>

            {!open ? (
                <button
                    type="button"
                    onClick={handleOpenMorph}
                    className={`flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-xs transition-colors ${value
                        ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                        : "border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:border-zinc-700 hover:bg-zinc-800/80"
                        }`}
                >
                    <span className="truncate">{value || placeholder}</span>
                    <div className="flex shrink-0 items-center gap-1">
                        {value && (
                            <span
                                role="button"
                                tabIndex={-1}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onChange(null);
                                }}
                                className="rounded p-0.5 text-amber-300 hover:bg-amber-500/20"
                                title="Hapus pilihan"
                            >
                                <X className="h-3 w-3" />
                            </span>
                        )}
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                    </div>
                </button>
            ) : (
                <div className="relative flex h-9 w-full items-center rounded-lg border border-amber-500/60 bg-zinc-950 px-2.5">
                    <Search className="mr-2 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <input
                        ref={inputRef}
                        type="text"
                        inputMode={allowTouchKeyboard ? "text" : "none"}
                        onPointerDown={() => setAllowTouchKeyboard(true)}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        placeholder={`Ketik cari ${label.toLowerCase()}...`}
                        className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                    <button
                        type="button"
                        onClick={() => {
                            setOpen(false);
                            setSearchText("");
                            setAllowTouchKeyboard(false);
                        }}
                        className="ml-1 rounded p-0.5 text-zinc-500 hover:text-zinc-300"
                    >
                        <X className="h-3.5 w-3.5" />
                    </button>
                </div>
            )}

            {open && (
                <div className="absolute left-0 right-0 z-40 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-zinc-800 bg-[#161616] p-1 shadow-2xl">
                    {value && (
                        <button
                            type="button"
                            onClick={() => {
                                onChange(null);
                                setOpen(false);
                                setSearchText("");
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-amber-400 hover:bg-zinc-800/80"
                        >
                            <span>Tampilkan Semua {label}</span>
                            <X className="h-3 w-3" />
                        </button>
                    )}

                    {filteredOptions.length === 0 ? (
                        <div className="px-3 py-4 text-center text-xs text-zinc-500">
                            Tidak ada opsi yang cocok.
                        </div>
                    ) : (
                        filteredOptions.map((opt) => {
                            const selected = value === opt;
                            return (
                                <button
                                    key={opt}
                                    type="button"
                                    onClick={() => {
                                        onChange(opt);
                                        setOpen(false);
                                        setSearchText("");
                                        setAllowTouchKeyboard(false);
                                    }}
                                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${selected
                                        ? "bg-amber-500/15 font-medium text-amber-300"
                                        : "text-zinc-200 hover:bg-zinc-800/90"
                                        }`}
                                >
                                    <span className="line-clamp-2">{opt}</span>
                                    {selected && <Check className="h-3.5 w-3.5 shrink-0 text-amber-400" />}
                                </button>
                            );
                        })
                    )}
                    {options.length > 120 && !searchText && (
                        <div className="border-t border-zinc-800/80 px-2.5 py-1.5 text-[10px] text-zinc-500">
                            Menampilkan 120 pertama. Ketik di atas untuk mencari spesifik.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default function FormasiExplorer({
    tahun = 2026,
    instansiSummary = [],
    selectedInstansi: propInstansi = null,
    onClearInstansi,
}: FormasiExplorerProps) {
    const [data, setData] = useState<FormasiItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // Lookup map Keketatan & Peluang Instansi dari stats_2026.json
    const instansiMap = useMemo(() => {
        const map = new Map<string, InstansiStat>();
        for (const item of instansiSummary) {
            map.set(item.instansi, item);
        }
        return map;
    }, [instansiSummary]);

    // State 5 Filter Cascading
    const [filterInstansi, setFilterInstansi] = useState<string | null>(propInstansi);
    const [filterJenisFormasi, setFilterJenisFormasi] = useState<string | null>(null);
    const [filterPendidikan, setFilterPendidikan] = useState<string | null>(null);
    const [filterJabatan, setFilterJabatan] = useState<string | null>(null);
    const [filterLokasi, setFilterLokasi] = useState<string | null>(null);

    const [filterPanelOpen, setFilterPanelOpen] = useState(false);

    // State Sorting di Judul Kolom
    const [sortField, setSortField] = useState<"kuota" | "gaji" | "keketatan">("kuota");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

    const [page, setPage] = useState(1);
    const [activeRow, setActiveRow] = useState<FormasiItem | null>(null);

    // State Visibilitas Kolom
    const [visibleCols, setVisibleCols] =
        useState<Record<ColumnKey, boolean>>(DEFAULT_VISIBLE_COLS);
    const [colMenuOpen, setColMenuOpen] = useState(false);
    const colMenuRef = useRef<HTMLDivElement>(null);
    const tableTopRef = useRef<HTMLDivElement>(null);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkViewport = () => setIsMobile(window.innerWidth < 740);
        checkViewport();
        window.addEventListener("resize", checkViewport);
        return () => window.removeEventListener("resize", checkViewport);
    }, []);

    useEffect(() => {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                setVisibleCols((prev) => ({ ...prev, ...parsed }));
            }
        } catch { }
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) {
                setColMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const toggleColumn = (key: ColumnKey) => {
        setVisibleCols((prev) => {
            const next = { ...prev, [key]: !prev[key] };
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch { }
            return next;
        });
    };

    const resetColumns = () => {
        setVisibleCols(DEFAULT_VISIBLE_COLS);
        try {
            localStorage.removeItem(STORAGE_KEY);
        } catch { }
    };

    const activeColCount = useMemo(
        () => Object.values(visibleCols).filter(Boolean).length,
        [visibleCols]
    );

    // Sinkronisasi klik instansi dari Bento Kanan (TopPeluangCard)
    useEffect(() => {
        const handler = (e: Event) => {
            const custom = e as CustomEvent<string | null>;
            const nextInstansi = custom.detail ?? null;
            setFilterInstansi(nextInstansi);
            setFilterJenisFormasi(null);
            setFilterPendidikan(null);
            setFilterJabatan(null);
            setFilterLokasi(null);
        };
        window.addEventListener("casn:select-instansi", handler);
        return () => window.removeEventListener("casn:select-instansi", handler);
    }, []);

    const handleSelectInstansi = (val: string | null) => {
        setFilterInstansi(val);
        setFilterJenisFormasi(null);
        setFilterPendidikan(null);
        setFilterJabatan(null);
        setFilterLokasi(null);
        if (!val) onClearInstansi?.();
        window.dispatchEvent(new CustomEvent("casn:select-instansi", { detail: val }));
    };

    const resetAllFilters = () => {
        handleSelectInstansi(null);
    };

    // Fetch dataset JSON
    useEffect(() => {
        let cancelled = false;

        async function loadDataset() {
            try {
                setLoading(true);
                setErrorMsg(null);
                const res = await fetch(`/data/casn_nasional_${tahun}.json`);
                if (!res.ok) throw new Error(`Gagal memuat dataset (${res.status})`);

                const rawJson = await res.json();
                let parsed: FormasiItem[];
                if (
                    rawJson &&
                    !Array.isArray(rawJson) &&
                    rawJson.lookup &&
                    Array.isArray(rawJson.rows)
                ) {
                    const { lookup, rows } = rawJson as {
                        lookup: {
                            instansi?: string[];
                            jenis_pengadaan?: string[];
                            jenis_formasi?: string[];
                            group_pendidikan?: string[];
                        };
                        rows: Array<Record<string, unknown>>;
                    };
                    parsed = rows.map((row) => ({
                        ...(row as unknown as FormasiItem),
                        instansi:
                            typeof row.instansi === "number" && lookup.instansi
                                ? (lookup.instansi[row.instansi] ?? "")
                                : String(row.instansi ?? ""),
                        jenis_pengadaan:
                            typeof row.jenis_pengadaan === "number" && lookup.jenis_pengadaan
                                ? lookup.jenis_pengadaan[row.jenis_pengadaan]
                                : (row.jenis_pengadaan as string | undefined),
                        jenis_formasi:
                            typeof row.jenis_formasi === "number" && lookup.jenis_formasi
                                ? lookup.jenis_formasi[row.jenis_formasi]
                                : (row.jenis_formasi as string | undefined),
                        group_pendidikan:
                            typeof row.group_pendidikan === "number" && lookup.group_pendidikan
                                ? lookup.group_pendidikan[row.group_pendidikan]
                                : (row.group_pendidikan as string | undefined),
                    }));
                } else {
                    parsed = rawJson as FormasiItem[];
                }
                if (!cancelled) {
                    setData(parsed);
                    setErrorMsg(null);
                }
            } catch (err) {
                if (!cancelled) {
                    setErrorMsg(err instanceof Error ? err.message : "Gagal memproses data.");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadDataset();
        return () => {
            cancelled = true;
        };
    }, [tahun]);

    const extractJurusanList = (raw?: string | null): string[] => {
        if (!raw) return [];
        return String(raw)
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);
    };

    const formatLokasiRingkas = (lokasiRaw?: string | null, instansi?: string): string => {
        if (!lokasiRaw) return "-";
        const parts = String(lokasiRaw)
            .split("|")
            .map((s) => s.trim())
            .filter(Boolean);
        if (parts.length > 1 && instansi && parts[0].toLowerCase() === instansi.toLowerCase()) {
            return parts.slice(1).join(" • ");
        }
        return parts.join(" • ");
    };

    // Hitung opsi unik secara Cascading
    const {
        instansiOptions,
        jenisFormasiOptions,
        pendidikanOptions,
        jabatanOptions,
        lokasiOptions,
    } = useMemo(() => {
        const instSet = new Set<string>();
        const jenisSet = new Set<string>();
        const pendSet = new Set<string>();
        const jabSet = new Set<string>();
        const lokSet = new Set<string>();

        for (const item of data) {
            if (item.instansi) instSet.add(item.instansi);

            if (filterInstansi && item.instansi !== filterInstansi) continue;

            const jenis = item.jenis_formasi || "UMUM";
            const lokasiText = formatLokasiRingkas(item.lokasi_formasi, item.instansi);
            const jurusanList = extractJurusanList(item.nama_pendidikan);

            const matchJenis = !filterJenisFormasi || jenis === filterJenisFormasi;
            const matchPend = !filterPendidikan || jurusanList.includes(filterPendidikan);
            const matchJab = !filterJabatan || item.nama_jabatan === filterJabatan;
            const matchLok = !filterLokasi || lokasiText === filterLokasi;

            if (matchPend && matchJab && matchLok && jenis) jenisSet.add(jenis);
            if (matchJenis && matchJab && matchLok) {
                jurusanList.forEach((j) => pendSet.add(j));
            }
            if (matchJenis && matchPend && matchLok && item.nama_jabatan) {
                jabSet.add(item.nama_jabatan);
            }
            if (matchJenis && matchPend && matchJab && lokasiText && lokasiText !== "-") {
                lokSet.add(lokasiText);
            }
        }

        return {
            instansiOptions: Array.from(instSet).sort((a, b) => a.localeCompare(b)),
            jenisFormasiOptions: Array.from(jenisSet).sort((a, b) => a.localeCompare(b)),
            pendidikanOptions: Array.from(pendSet).sort((a, b) => a.localeCompare(b)),
            jabatanOptions: Array.from(jabSet).sort((a, b) => a.localeCompare(b)),
            lokasiOptions: Array.from(lokSet).sort((a, b) => a.localeCompare(b)),
        };
    }, [
        data,
        filterInstansi,
        filterJenisFormasi,
        filterPendidikan,
        filterJabatan,
        filterLokasi,
    ]);

    useEffect(() => {
        setPage(1);
    }, [
        filterInstansi,
        filterJenisFormasi,
        filterPendidikan,
        filterJabatan,
        filterLokasi,
        sortField,
        sortDir,
    ]);

    // Penyaringan & pengurutan data tabel
    const filteredData = useMemo(() => {
        const filtered = data.filter((item) => {
            if (filterInstansi && item.instansi !== filterInstansi) return false;

            const jenis = item.jenis_formasi || "UMUM";
            if (filterJenisFormasi && jenis !== filterJenisFormasi) return false;

            if (filterPendidikan) {
                const jurusanList = extractJurusanList(item.nama_pendidikan);
                if (!jurusanList.includes(filterPendidikan)) return false;
            }

            if (filterJabatan && item.nama_jabatan !== filterJabatan) return false;

            if (filterLokasi) {
                const lokasiText = formatLokasiRingkas(item.lokasi_formasi, item.instansi);
                if (lokasiText !== filterLokasi) return false;
            }

            return true;
        });

        return filtered.sort((a, b) => {
            if (sortField === "keketatan") {
                // Urutkan berdasarkan peluang_persen instansi (yang belum punya data ditaruh di bawah)
                const pA = instansiMap.get(a.instansi)?.peluang_persen ?? -1;
                const pB = instansiMap.get(b.instansi)?.peluang_persen ?? -1;
                if (pA === -1 && pB === -1) return 0;
                if (pA === -1) return 1;
                if (pB === -1) return -1;
                return sortDir === "desc" ? pB - pA : pA - pB;
            }

            const valA = sortField === "gaji" ? Number(a.penghasilan_max) || 0 : Number(a.jumlah) || 0;
            const valB = sortField === "gaji" ? Number(b.penghasilan_max) || 0 : Number(b.jumlah) || 0;
            return sortDir === "desc" ? valB - valA : valA - valB;
        });
    }, [
        data,
        filterInstansi,
        filterJenisFormasi,
        filterPendidikan,
        filterJabatan,
        filterLokasi,
        sortField,
        sortDir,
        instansiMap,
    ]);

    // Ringkasan otomatis khusus ketika filter Pendidikan dipilih
    const pendidikanSummary = useMemo(() => {
        if (!filterPendidikan) return null;
        let totalKuota = 0;
        const instSet = new Set<string>();
        for (const item of filteredData) {
            totalKuota += Number(item.jumlah) || 0;
            if (item.instansi) instSet.add(item.instansi);
        }
        return {
            totalPosisi: filteredData.length,
            totalKuota,
            totalInstansi: instSet.size,
        };
    }, [filterPendidikan, filteredData]);

    const handleHeaderSort = (field: "kuota" | "gaji" | "keketatan") => {
        if (sortField === field) {
            setSortDir((prev) => (prev === "desc" ? "asc" : "desc"));
        } else {
            setSortField(field);
            setSortDir("desc");
        }
    };

    const activeFilterCount = [
        filterInstansi,
        filterJenisFormasi,
        filterPendidikan,
        filterJabatan,
        filterLokasi,
    ].filter(Boolean).length;

    const totalPages = Math.max(1, Math.ceil(filteredData.length / PAGE_SIZE));
    const paginatedRows = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return filteredData.slice(start, start + PAGE_SIZE);
    }, [filteredData, page]);

    const goToPage = (targetPage: number) => {
        const clamped = Math.min(Math.max(1, targetPage), totalPages);
        setPage(clamped);
        tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const formatRupiahShort = (val: number) => {
        if (!val || val <= 0) return "-";
        const juta = val / 1_000_000;
        return `Rp ${juta.toFixed(1).replace(".0", "")} jt`;
    };

    const formatRupiahFull = (val: number) => {
        if (!val || val <= 0) return "-";
        return new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
        }).format(val);
    };



    const activeInstansiStat = activeRow ? instansiMap.get(activeRow.instansi) : undefined;

    return (
        <div ref={tableTopRef} className="rounded-2xl border border-zinc-800/80 bg-[#121212] p-5">
            {/* Header & Toolbar */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-semibold tracking-tight text-zinc-100">
                            Eksplorasi Jabatan &amp; Formasi
                        </h2>
                        {!loading && (
                            <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-xs text-zinc-400">
                                {filteredData.length.toLocaleString("id-ID")} posisi
                            </span>
                        )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">
                        Saring berdasarkan instansi, pendidikan, atau jabatan dan klik baris untuk detail syarat.
                    </p>
                </div>

                {/* Toolbar Kanan: Tombol Filter + Tombol Kolom */}
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setFilterPanelOpen((prev) => !prev)}
                        className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${filterPanelOpen || activeFilterCount > 0
                            ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                            : "border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                            }`}
                    >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>Filter</span>
                        {activeFilterCount > 0 && (
                            <span className="ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[10px] font-bold text-zinc-950">
                                {activeFilterCount}
                            </span>
                        )}
                    </button>

                    <div className="relative" ref={colMenuRef}>
                        <button
                            type="button"
                            onClick={() => setColMenuOpen((prev) => !prev)}
                            className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${colMenuOpen
                                ? "border-sky-500/50 bg-zinc-800 text-white"
                                : "border-zinc-800 bg-zinc-900/90 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                                }`}
                        >
                            <Columns3 className="h-3.5 w-3.5 text-sky-400" />
                            <span>
                                Kolom ({activeColCount}/{COLUMN_DEFS.length})
                            </span>
                        </button>

                        {colMenuOpen && (
                            <div className="absolute right-0 z-30 mt-2 w-60 rounded-xl border border-zinc-800 bg-[#161616] p-2 shadow-xl">
                                <div className="flex items-center justify-between border-b border-zinc-800/80 px-2 pb-2 pt-1">
                                    <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                                        Tampilkan Kolom
                                    </span>
                                    <button
                                        type="button"
                                        onClick={resetColumns}
                                        className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-amber-400"
                                        title="Kembalikan ke pengaturan awal"
                                    >
                                        <RotateCcw className="h-3 w-3" />
                                        Reset
                                    </button>
                                </div>

                                <div className="mt-1.5 space-y-0.5">
                                    {COLUMN_DEFS.map((col) => {
                                        const checked = visibleCols[col.key];
                                        return (
                                            <button
                                                key={col.key}
                                                type="button"
                                                onClick={() => toggleColumn(col.key)}
                                                className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs text-zinc-200 transition-colors hover:bg-zinc-800/80"
                                            >
                                                <span>{col.label}</span>
                                                <span
                                                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${checked
                                                        ? "border-amber-500 bg-amber-500/20 text-amber-400"
                                                        : "border-zinc-700 bg-zinc-900 text-transparent"
                                                        }`}
                                                >
                                                    <Check className="h-3 w-3" />
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Panel Cascading Filter */}
            {filterPanelOpen && (
                <div className="mt-4 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-300">
                            Filter Spesifik (Opsi otomatis menyesuaikan pilihan Anda)
                        </span>
                        {activeFilterCount > 0 && (
                            <button
                                type="button"
                                onClick={resetAllFilters}
                                className="inline-flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300"
                            >
                                <RotateCcw className="h-3 w-3" />
                                Reset Semua ({activeFilterCount})
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <MorphSearchSelect
                            label="Instansi"
                            placeholder="Semua Instansi"
                            value={filterInstansi}
                            options={instansiOptions}
                            onChange={handleSelectInstansi}
                        />

                        <MorphSearchSelect
                            label="Jenis Formasi"
                            placeholder="Semua Jenis (Umum, dll)"
                            value={filterJenisFormasi}
                            options={jenisFormasiOptions}
                            onChange={setFilterJenisFormasi}
                        />

                        <MorphSearchSelect
                            label="Pendidikan"
                            placeholder="Semua Kualifikasi Jurusan"
                            value={filterPendidikan}
                            options={pendidikanOptions}
                            onChange={setFilterPendidikan}
                        />

                        <MorphSearchSelect
                            label="Nama Jabatan"
                            placeholder="Semua Nama Jabatan"
                            value={filterJabatan}
                            options={jabatanOptions}
                            onChange={setFilterJabatan}
                        />

                        <div className="sm:col-span-2">
                            <MorphSearchSelect
                                label="Lokasi / Unit Penempatan"
                                placeholder="Semua Lokasi Penempatan"
                                value={filterLokasi}
                                options={lokasiOptions}
                                onChange={setFilterLokasi}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Pill Filter Aktif */}
            {activeFilterCount > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-zinc-500">Filter Aktif:</span>

                    {filterInstansi && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
                            <Building2 className="h-3 w-3" />
                            <span className="max-w-[200px] truncate">{filterInstansi}</span>
                            <button
                                type="button"
                                onClick={() => handleSelectInstansi(null)}
                                className="rounded-full p-0.5 hover:bg-amber-500/20"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    )}

                    {filterJenisFormasi && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-1 text-xs text-zinc-200">
                            <span>Formasi: {filterJenisFormasi}</span>
                            <button
                                type="button"
                                onClick={() => setFilterJenisFormasi(null)}
                                className="rounded-full p-0.5 hover:bg-zinc-700"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    )}

                    {filterPendidikan && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs text-sky-300">
                            <GraduationCap className="h-3 w-3" />
                            <span className="max-w-[200px] truncate">{filterPendidikan}</span>
                            <button
                                type="button"
                                onClick={() => setFilterPendidikan(null)}
                                className="rounded-full p-0.5 hover:bg-sky-500/20"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    )}

                    {filterJabatan && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
                            <span className="max-w-[200px] truncate">{filterJabatan}</span>
                            <button
                                type="button"
                                onClick={() => setFilterJabatan(null)}
                                className="rounded-full p-0.5 hover:bg-emerald-500/20"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    )}

                    {filterLokasi && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs text-violet-300">
                            <MapPin className="h-3 w-3" />
                            <span className="max-w-[200px] truncate">{filterLokasi}</span>
                            <button
                                type="button"
                                onClick={() => setFilterLokasi(null)}
                                className="rounded-full p-0.5 hover:bg-violet-500/20"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </span>
                    )}
                </div>
            )}

            {/* Banner Ringkasan Otomatis saat Pendidikan Dipilih */}
            {pendidikanSummary && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/20 bg-sky-500/5 px-3.5 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-sky-200">
                        <GraduationCap className="h-4 w-4 shrink-0 text-sky-400" />
                        <span>
                            Kualifikasi <strong>{filterPendidikan}</strong> terbuka di{" "}
                            <strong>{pendidikanSummary.totalInstansi} instansi</strong> (
                            <strong>{pendidikanSummary.totalPosisi.toLocaleString("id-ID")}</strong> formasi jabatan)
                        </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-400">
                        Total Kuota: {pendidikanSummary.totalKuota.toLocaleString("id-ID")} kursi
                    </span>
                </div>
            )}

            {/* Area Tabel Dinamis */}
            <div className="mt-4 overflow-x-auto rounded-xl border border-zinc-800/80">
                {loading ? (
                    <div className="flex h-64 flex-col items-center justify-center gap-2 text-xs text-zinc-400">
                        <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
                        <span>Memuat database formasi nasional...</span>
                    </div>
                ) : errorMsg ? (
                    <div className="flex h-48 items-center justify-center text-xs text-red-400">
                        {errorMsg}
                    </div>
                ) : paginatedRows.length === 0 ? (
                    <div className="flex h-48 flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                        <span>Tidak ada formasi yang cocok dengan kombinasi filter Anda.</span>
                        {activeFilterCount > 0 && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={resetAllFilters}
                                className="text-xs text-amber-400 hover:text-amber-300"
                            >
                                Reset Semua Filter
                            </Button>
                        )}
                    </div>
                ) : (
                    <table className="w-full text-left text-xs">
                        <thead>
                            <tr className="border-b border-zinc-800 bg-zinc-900/60 text-[11px] uppercase tracking-wider text-zinc-500">
                                <th className="py-3 pl-4 pr-3 font-medium">Nama Jabatan</th>

                                {visibleCols.instansi && (
                                    <th className="py-3 px-3 font-medium">Instansi</th>
                                )}
                                {visibleCols.penempatan && (
                                    <th className="py-3 px-3 font-medium">Penempatan</th>
                                )}
                                {visibleCols.pendidikan && (
                                    <th className="py-3 px-3 font-medium">Pendidikan</th>
                                )}
                                {visibleCols.group_pendidikan && (
                                    <th className="py-3 px-3 font-medium">Jenjang</th>
                                )}
                                {visibleCols.jenis_formasi && (
                                    <th className="py-3 px-3 font-medium">Formasi</th>
                                )}
                                {visibleCols.jenis_pengadaan && (
                                    <th className="py-3 px-3 font-medium">Pengadaan</th>
                                )}

                                {visibleCols.gaji && (
                                    <th className="py-3 px-3 text-right font-medium">
                                        <button
                                            type="button"
                                            onClick={() => handleHeaderSort("gaji")}
                                            className={`inline-flex items-center justify-end gap-1 uppercase transition-colors hover:text-zinc-200 ${sortField === "gaji" ? "text-amber-400" : ""
                                                }`}
                                        >
                                            <span>Rentang Gaji</span>
                                            {sortField === "gaji" ? (
                                                sortDir === "desc" ? (
                                                    <ArrowDown className="h-3 w-3" />
                                                ) : (
                                                    <ArrowUp className="h-3 w-3" />
                                                )
                                            ) : (
                                                <ArrowUpDown className="h-3 w-3 opacity-50" />
                                            )}
                                        </button>
                                    </th>
                                )}

                                {visibleCols.usia && (
                                    <th className="py-3 px-3 text-center font-medium">Usia</th>
                                )}

                                {visibleCols.keketatan && (
                                    <th className="py-3 px-3 text-right font-medium">
                                        <button
                                            type="button"
                                            onClick={() => handleHeaderSort("keketatan")}
                                            title="Urutkan berdasarkan Peluang / Keketatan Instansi"
                                            className={`inline-flex items-center justify-end gap-1 uppercase transition-colors hover:text-zinc-200 ${sortField === "keketatan" ? "text-amber-400" : ""
                                                }`}
                                        >
                                            <span>Keketatan</span>
                                            {sortField === "keketatan" ? (
                                                sortDir === "desc" ? (
                                                    <ArrowDown className="h-3 w-3" />
                                                ) : (
                                                    <ArrowUp className="h-3 w-3" />
                                                )
                                            ) : (
                                                <ArrowUpDown className="h-3 w-3 opacity-50" />
                                            )}
                                        </button>
                                    </th>
                                )}

                                <th className="py-3 pl-3 pr-4 text-right font-medium">
                                    <button
                                        type="button"
                                        onClick={() => handleHeaderSort("kuota")}
                                        className={`inline-flex items-center justify-end gap-1 uppercase transition-colors hover:text-zinc-200 ${sortField === "kuota" ? "text-amber-400" : ""
                                            }`}
                                    >
                                        <span>Kuota</span>
                                        {sortField === "kuota" ? (
                                            sortDir === "desc" ? (
                                                <ArrowDown className="h-3 w-3" />
                                            ) : (
                                                <ArrowUp className="h-3 w-3" />
                                            )
                                        ) : (
                                            <ArrowUpDown className="h-3 w-3 opacity-50" />
                                        )}
                                    </button>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800/60">
                            {paginatedRows.map((row) => {
                                const statInst = instansiMap.get(row.instansi);
                                const hasKeketatan =
                                    statInst &&
                                    typeof statInst.peluang_persen === "number" &&
                                    statInst.rasio_ketat != null;

                                return (
                                    <tr
                                        key={row.id}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            requestAnimationFrame(() => setActiveRow(row));
                                        }}
                                        className="cursor-pointer transition-colors hover:bg-zinc-900/90"
                                    >
                                        <td className="min-w-[200px] max-w-xs py-3 pl-4 pr-3 align-top font-medium text-zinc-100">
                                            {row.nama_jabatan}
                                        </td>

                                        {visibleCols.instansi && (
                                            <td className="min-w-[180px] max-w-xs py-3 px-3 align-top text-zinc-300">
                                                <div className="line-clamp-2">{row.instansi}</div>
                                            </td>
                                        )}

                                        {visibleCols.penempatan && (
                                            <td className="min-w-[200px] max-w-xs py-3 px-3 align-top text-zinc-400">
                                                <div className="line-clamp-2">
                                                    {formatLokasiRingkas(row.lokasi_formasi, row.instansi)}
                                                </div>
                                            </td>
                                        )}

                                        {visibleCols.pendidikan && (
                                            <td className="min-w-[220px] max-w-sm py-3 px-3 align-top text-zinc-400">
                                                <div className="line-clamp-2">
                                                    {extractJurusanList(row.nama_pendidikan).join(", ") || "-"}
                                                </div>
                                            </td>
                                        )}

                                        {visibleCols.group_pendidikan && (
                                            <td className="min-w-[140px] py-3 px-3 align-top text-zinc-400">
                                                {row.group_pendidikan || "-"}
                                            </td>
                                        )}

                                        {visibleCols.jenis_formasi && (
                                            <td className="whitespace-nowrap py-3 px-3 align-top">
                                                <span className="rounded border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300">
                                                    {row.jenis_formasi || "UMUM"}
                                                </span>
                                            </td>
                                        )}

                                        {visibleCols.jenis_pengadaan && (
                                            <td className="whitespace-nowrap py-3 px-3 align-top">
                                                <span className="rounded border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[11px] text-sky-300">
                                                    {row.jenis_pengadaan || "CPNS"}
                                                </span>
                                            </td>
                                        )}

                                        {visibleCols.gaji && (
                                            <td className="whitespace-nowrap py-3 px-3 text-right align-top font-mono text-zinc-300">
                                                {formatRupiahShort(row.penghasilan_min)} –{" "}
                                                {formatRupiahShort(row.penghasilan_max)}
                                            </td>
                                        )}

                                        {visibleCols.usia && (
                                            <td className="whitespace-nowrap py-3 px-3 text-center align-top font-mono text-zinc-400">
                                                {row.usia_min || 18}–{row.usia_max || 35} th
                                            </td>
                                        )}

                                        {visibleCols.keketatan && (
                                            <td className="whitespace-nowrap py-3 px-3 text-right align-top font-mono">
                                                {hasKeketatan ? (
                                                    <div className="inline-flex flex-col items-end">
                                                        <span className="text-xs font-semibold text-emerald-400">
                                                            {statInst.peluang_persen!.toFixed(1)}%
                                                        </span>
                                                        <span className="text-[10px] text-zinc-500">
                                                            1 : {statInst.rasio_ketat}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-zinc-600">-</span>
                                                )}
                                            </td>
                                        )}

                                        <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right align-top">
                                            <span className="inline-flex items-center rounded-md bg-zinc-800/90 px-2 py-0.5 font-mono font-semibold text-amber-400">
                                                {Number(row.jumlah || 0).toLocaleString("id-ID")}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Footer Pagination */}
            {!loading && filteredData.length > 0 && (
                <div className="mt-4 flex flex-col items-center justify-between gap-3 text-xs text-zinc-400 sm:flex-row">
                    <div>
                        Menampilkan{" "}
                        <strong className="text-zinc-200">
                            {((page - 1) * PAGE_SIZE + 1).toLocaleString("id-ID")}
                        </strong>{" "}
                        –{" "}
                        <strong className="text-zinc-200">
                            {Math.min(page * PAGE_SIZE, filteredData.length).toLocaleString("id-ID")}
                        </strong>{" "}
                        dari{" "}
                        <strong className="text-zinc-200">
                            {filteredData.length.toLocaleString("id-ID")}
                        </strong>{" "}
                        formasi
                    </div>

                    <div className="flex items-center gap-1.5">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => goToPage(1)}
                            title="Halaman Pertama"
                            className="h-8 border-zinc-800 bg-zinc-900 px-2 text-xs text-zinc-300 hover:bg-zinc-800"
                        >
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page <= 1}
                            onClick={() => goToPage(page - 1)}
                            title="Halaman Sebelumnya"
                            className="h-8 border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>

                        <div className="flex items-center gap-1.5 px-1.5 font-mono text-xs text-zinc-300">
                            <span>Hal</span>
                            <input
                                type="number"
                                min={1}
                                max={totalPages}
                                value={page}
                                onChange={(e) => {
                                    const val = parseInt(e.target.value, 10);
                                    if (!isNaN(val)) goToPage(val);
                                }}
                                aria-label="Nomor halaman"
                                className="h-8 w-14 rounded-md border border-zinc-800 bg-zinc-950 px-1.5 text-center font-mono text-xs text-zinc-100 focus:border-amber-500/60 focus:outline-none"
                            />
                            <span className="text-zinc-500">/ {totalPages.toLocaleString("id-ID")}</span>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages}
                            onClick={() => goToPage(page + 1)}
                            title="Halaman Berikutnya"
                            className="h-8 border-zinc-800 bg-zinc-900 px-2.5 text-xs text-zinc-300 hover:bg-zinc-800"
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages}
                            onClick={() => goToPage(totalPages)}
                            title="Halaman Terakhir"
                            className="h-8 border-zinc-800 bg-zinc-900 px-2 text-xs text-zinc-300 hover:bg-zinc-800"
                        >
                            <ChevronsRight className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Responsive Sheet Detail Jabatan (Bottom di Mobile <740px, Right di Desktop) */}
            <Sheet
                open={activeRow !== null}
                onOpenChange={(open) => {
                    if (!open) setActiveRow(null);
                }}
            >
                <SheetContent
                    side={isMobile ? "bottom" : "right"}
                    className={
                        isMobile
                            ? "flex h-[85dvh] max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-zinc-800 bg-[#111111] p-0 text-zinc-100"
                            : "flex h-full w-[95vw] !max-w-none flex-col overflow-hidden border-l border-zinc-800 bg-[#111111] p-0 text-zinc-100 sm:!max-w-2xl"
                    }
                >
                    {activeRow && (
                        <>
                            {isMobile && (
                                <div className="flex shrink-0 justify-center pt-2.5 pb-1">
                                    <div className="h-1 w-10 rounded-full bg-zinc-700" />
                                </div>
                            )}

                            <SheetHeader className="shrink-0 border-b border-zinc-800/80 px-6 pt-5 pb-4 text-left">
                                <div className="flex flex-wrap items-center gap-2 pr-6">
                                    <span className="rounded-md bg-amber-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-400">
                                        Kuota Jabatan: {Number(activeRow.jumlah || 0).toLocaleString("id-ID")} Formasi
                                    </span>
                                    {activeRow.jenis_pengadaan && (
                                        <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs text-sky-300">
                                            {activeRow.jenis_pengadaan}
                                        </span>
                                    )}
                                    {activeRow.jenis_formasi && (
                                        <span className="rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-xs text-zinc-300">
                                            {activeRow.jenis_formasi}
                                        </span>
                                    )}
                                </div>

                                <SheetTitle className="mt-2 text-lg leading-snug text-zinc-100">
                                    {activeRow.nama_jabatan}
                                </SheetTitle>
                                <SheetDescription className="text-xs text-zinc-400">
                                    {activeRow.instansi}
                                </SheetDescription>
                            </SheetHeader>

                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-5 text-xs touch-pan-y">
                                {/* Indikator Keketatan Instansi */}
                                {activeInstansiStat &&
                                    typeof activeInstansiStat.peluang_persen === "number" && (
                                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2 font-medium text-emerald-300">
                                                    <Gauge className="h-4 w-4 text-emerald-400" />
                                                    <span>Tingkat Persaingan Instansi</span>
                                                </div>
                                                <span className="font-mono text-sm font-bold text-emerald-400">
                                                    Peluang {activeInstansiStat.peluang_persen.toFixed(1)}%
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-[11px] text-zinc-400">
                                                Rasio keketatan agregat instansi{" "}
                                                <strong className="font-mono text-zinc-200">
                                                    1 : {activeInstansiStat.rasio_ketat}
                                                </strong>{" "}
                                                ({(activeInstansiStat.submit ?? 0).toLocaleString("id-ID")} submit vs{" "}
                                                {activeInstansiStat.total_kuota.toLocaleString("id-ID")} total kuota instansi).
                                            </p>
                                        </div>
                                    )}

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
                                        <span className="text-[11px] text-zinc-500">Estimasi Penghasilan</span>
                                        <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">
                                            {formatRupiahFull(activeRow.penghasilan_min)}
                                        </p>
                                        <p className="font-mono text-[11px] text-zinc-400">
                                            s/d {formatRupiahFull(activeRow.penghasilan_max)}
                                        </p>
                                    </div>

                                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-3.5">
                                        <span className="text-[11px] text-zinc-500">Batas Usia Pelamar</span>
                                        <p className="mt-1 font-mono text-sm font-semibold text-zinc-200">
                                            {activeRow.usia_min || 18} – {activeRow.usia_max || 35} Tahun
                                        </p>
                                        {activeRow.group_pendidikan && (
                                            <p className="mt-0.5 text-[11px] text-zinc-400">
                                                {activeRow.group_pendidikan}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3">
                                        <Accessibility className="h-4 w-4 shrink-0 text-violet-400" />
                                        <div>
                                            <span className="block text-[10px] text-zinc-500">Formasi Disabilitas</span>
                                            <span className="font-medium text-zinc-200">
                                                {String(activeRow.is_disabilitas) === "1" ? "Dapat Dilamar" : "Tidak"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-3">
                                        <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                                        <div>
                                            <span className="block text-[10px] text-zinc-500">Syarat STR</span>
                                            <span className="font-medium text-zinc-200">
                                                {activeRow.is_butuh_str ? "Wajib STR" : "Tidak Wajib"}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {activeRow.lokasi_formasi && (
                                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4">
                                        <div className="flex items-center gap-2 font-medium text-zinc-300">
                                            <MapPin className="h-4 w-4 text-sky-400" />
                                            <span>Unit Kerja &amp; Lokasi Penempatan</span>
                                        </div>
                                        <p className="mt-2 leading-relaxed text-zinc-400">
                                            {formatLokasiRingkas(activeRow.lokasi_formasi, activeRow.instansi)}
                                        </p>
                                    </div>
                                )}

                                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4">
                                    <div className="flex items-center gap-2 font-medium text-zinc-300">
                                        <GraduationCap className="h-4 w-4 text-amber-400" />
                                        <span>Kualifikasi Pendidikan yang Diterima</span>
                                    </div>
                                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                                        {extractJurusanList(activeRow.nama_pendidikan).length > 0 ? (
                                            extractJurusanList(activeRow.nama_pendidikan).map((jurusan, i) => (
                                                <span
                                                    key={i}
                                                    className="rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-[11px] text-zinc-300"
                                                >
                                                    {jurusan}
                                                </span>
                                            ))
                                        ) : (
                                            <span className="text-zinc-500">Tidak tercantum</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    );
}