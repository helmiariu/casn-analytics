import os
import math
import glob
import json
import gzip
import difflib
from datetime import datetime
import pandas as pd

CONFIG_PATH = "config/pipeline.json"
RAW_SSCASN_PATH = "raw-data/sscasn_portal-sscasn_kv.json"
SNAPSHOT_DIR = "raw-data/pelamar_snapshots"
ALIAS_CSV_PATH = "raw-data/instansi_alias.csv"
OUTPUT_DIR = "public/data"

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(SNAPSHOT_DIR, exist_ok=True)


def sanitize_for_json(obj):
    """Konversi semua nilai NaN/Inf/pd.NA secara rekursif menjadi None untuk JSON valid."""
    if isinstance(obj, dict):
        return {k: sanitize_for_json(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [sanitize_for_json(v) for v in obj]
    if isinstance(obj, float) and (math.isnan(obj) or math.isinf(obj)):
        return None
    if obj is pd.NA:
        return None
    return obj


def load_config():
    if not os.path.exists(CONFIG_PATH):
        raise FileNotFoundError(f"Konfigurasi pipeline tidak ditemukan: {CONFIG_PATH}")
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def load_formasi_nasional(active_year, event_keyword, formasi_file, stats_file):
    if os.path.exists(RAW_SSCASN_PATH):
        print("[1/4] Membaca dump mentah SSCASN...")
        with open(RAW_SSCASN_PATH, "r", encoding="utf-8") as f:
            raw_items = json.load(f)

        target_data = []
        fetched_at = None
        for item_str in raw_items:
            parsed = json.loads(item_str)
            if isinstance(parsed, dict) and "data" in parsed:
                daftar = parsed["data"]
                if daftar and event_keyword.lower() in str(daftar[0].get("nama_event", "")).lower():
                    target_data = daftar
                    fetched_at = parsed.get("fetchedAt")
                    break

        kolom_dibuang = {"jobdesc", "persyaratan", "event_id", "rekrutmen_id", "nama_event", "periode"}
        bersih = [{k: v for k, v in row.items() if k not in kolom_dibuang} for row in target_data]
        df = pd.DataFrame(bersih)
    else:
        fallback_formasi_path = os.path.join(OUTPUT_DIR, formasi_file)
        fallback_stats_path = os.path.join(OUTPUT_DIR, stats_file)
        print(f"[1/4] Dump mentah tidak ditemukan, menggunakan fallback {fallback_formasi_path}...")

        with open(fallback_formasi_path, "r", encoding="utf-8") as f:
            raw_fallback = json.load(f)

        if isinstance(raw_fallback, dict) and "lookup" in raw_fallback and "rows" in raw_fallback:
            lookup = raw_fallback["lookup"]
            hydrated_rows = []
            for row in raw_fallback["rows"]:
                new_row = dict(row)
                for col, table in lookup.items():
                    idx = new_row.get(col)
                    if isinstance(idx, int) and 0 <= idx < len(table):
                        new_row[col] = table[idx]
                hydrated_rows.append(new_row)
            df = pd.DataFrame(hydrated_rows)
        else:
            df = pd.DataFrame(raw_fallback)

        fetched_at = None
        if os.path.exists(fallback_stats_path):
            with open(fallback_stats_path, "r", encoding="utf-8") as f:
                stats_data = json.load(f)
                fetched_at = stats_data.get("meta", {}).get("formasi_fetched_at")

    for col in ["penghasilan_min", "penghasilan_max", "jumlah", "usia_min", "usia_max"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce").fillna(0)

    print(f"      Berhasil memuat {len(df):,} formasi ({df['instansi'].nunique()} instansi).")
    return df, fetched_at


def validate_pelamar_df(df_pelamar, csv_path):
    required_cols = {"tanggal", "instansi", "pelamar", "submit"}
    missing_cols = sorted(required_cols - set(df_pelamar.columns))
    if missing_cols:
        raise ValueError(f"Kolom wajib tidak ditemukan di {csv_path}: {missing_cols}")

    for idx, tgl in enumerate(df_pelamar["tanggal"]):
        tgl_str = str(tgl).strip()
        valid_date = False
        for fmt in ("%Y-%m-%d", "%Y-%m-%d %H:%M", "%Y-%m-%d %H:%M:%S"):
            try:
                datetime.strptime(tgl_str, fmt)
                valid_date = True
                break
            except ValueError:
                continue
        if not valid_date:
            raise ValueError(
                f"Format tanggal tidak valid pada baris {idx + 2} di {csv_path}: '{tgl_str}'."
            )

    df_pelamar["tanggal"] = df_pelamar["tanggal"].astype(str).str.strip()
    df_pelamar["instansi_sosmed"] = df_pelamar["instansi"].astype(str).str.strip()

    dups = df_pelamar[df_pelamar.duplicated(subset=["tanggal", "instansi_sosmed"], keep=False)]
    if not dups.empty:
        sample = dups[["tanggal", "instansi_sosmed"]].iloc[0].to_dict()
        raise ValueError(f"Ditemukan duplikasi (tanggal, instansi) di {csv_path}: {sample}")

    pelamar_num = pd.to_numeric(df_pelamar["pelamar"], errors="coerce")
    submit_num = pd.to_numeric(df_pelamar["submit"], errors="coerce")
    if pelamar_num.isna().any() or submit_num.isna().any():
        raise ValueError(f"Nilai 'pelamar' atau 'submit' harus numerik di {csv_path}.")

    if (pelamar_num < 0).any() or (submit_num < 0).any():
        raise ValueError(f"Nilai 'pelamar' dan 'submit' tidak boleh negatif di {csv_path}.")

    if (submit_num > pelamar_num).any():
        invalid_row = df_pelamar[submit_num > pelamar_num].iloc[0][["tanggal", "instansi_sosmed", "pelamar", "submit"]].to_dict()
        raise ValueError(f"Nilai 'submit' melebihi 'pelamar' di {csv_path}: {invalid_row}")

    df_pelamar["pelamar"] = pelamar_num.astype(int)
    df_pelamar["submit"] = submit_num.astype(int)
    return df_pelamar


def load_and_match_pelamar(daftar_instansi_resmi, active_year):
    print("[2/4] Memproses snapshot pelamar dari sosmed BKN...")
    csv_path = os.path.join(SNAPSHOT_DIR, f"pelamar_{active_year}.csv")
    if not os.path.exists(csv_path):
        print(f"      Belum ada file CSV di {csv_path}.")
        return pd.DataFrame()

    alias_map = {}
    if os.path.exists(ALIAS_CSV_PATH):
        try:
            df_alias = pd.read_csv(ALIAS_CSV_PATH)
            if not df_alias.empty and {"alias_sosmed", "nama_resmi"}.issubset(df_alias.columns):
                alias_map = dict(zip(df_alias["alias_sosmed"].str.strip(), df_alias["nama_resmi"].str.strip()))
        except pd.errors.EmptyDataError:
            pass

    df_pelamar = pd.read_csv(csv_path)
    if df_pelamar.empty:
        return pd.DataFrame()

    df_pelamar = validate_pelamar_df(df_pelamar, csv_path)

    def resolve_instansi(nama_sosmed):
        if nama_sosmed in alias_map:
            return alias_map[nama_sosmed]
        if nama_sosmed in daftar_instansi_resmi:
            return nama_sosmed
        kandidat = difflib.get_close_matches(nama_sosmed, daftar_instansi_resmi, n=1, cutoff=0.65)
        if kandidat:
            alias_map[nama_sosmed] = kandidat[0]
            return kandidat[0]
        print(f"      [PERINGATAN] Instansi belum cocok otomatis: '{nama_sosmed}'")
        return nama_sosmed

    df_pelamar["instansi_resmi"] = df_pelamar["instansi_sosmed"].apply(resolve_instansi)

    pd.DataFrame(
        [{"alias_sosmed": k, "nama_resmi": v} for k, v in sorted(alias_map.items())]
    ).to_csv(ALIAS_CSV_PATH, index=False)

    return df_pelamar


def build_outputs(df_formasi, fetched_at, df_pelamar, active_year, stats_file, formasi_file):
    print(f"[3/4] Menghitung agregasi statistik ({stats_file})...")

    agg_instansi = (
        df_formasi.groupby("instansi", as_index=False)
        .agg(
            total_formasi=("id", "count"),
            total_kuota=("jumlah", "sum"),
            gaji_min_avg=("penghasilan_min", "mean"),
            gaji_max_avg=("penghasilan_max", "mean"),
            gaji_tertinggi=("penghasilan_max", "max"),
        )
    )
    agg_instansi["gaji_min_avg"] = agg_instansi["gaji_min_avg"].round(0).astype(int)
    agg_instansi["gaji_max_avg"] = agg_instansi["gaji_max_avg"].round(0).astype(int)

    latest_pelamar_date = None
    time_series_pelamar = []

    if not df_pelamar.empty:
        latest_pelamar_date = str(df_pelamar["tanggal"].max())
        df_latest = df_pelamar[df_pelamar["tanggal"] == latest_pelamar_date].copy()
        df_latest = df_latest.groupby("instansi_resmi", as_index=False)[["pelamar", "submit"]].sum()

        agg_instansi = agg_instansi.merge(
            df_latest, left_on="instansi", right_on="instansi_resmi", how="left"
        ).drop(columns=["instansi_resmi"], errors="ignore")

        agg_instansi["rasio_ketat"] = (
            agg_instansi["submit"] / agg_instansi["total_kuota"].replace(0, pd.NA)
        ).round(2)

        agg_instansi["persen_submit"] = (
            (agg_instansi["submit"] / agg_instansi["pelamar"].replace(0, pd.NA)) * 100
        ).round(1)

        agg_instansi["peluang_persen"] = (
            ((agg_instansi["total_kuota"] / agg_instansi["submit"].replace(0, pd.NA)) * 100)
            .clip(upper=100)
            .round(1)
        )

        for tgl, group in df_pelamar.groupby("tanggal"):
            time_series_pelamar.append({
                "tanggal": str(tgl),
                "total_pelamar_top": int(group["pelamar"].sum()),
                "total_submit_top": int(group["submit"].sum()),
                "detail": group[["instansi_resmi", "pelamar", "submit"]]
                .rename(columns={"instansi_resmi": "instansi"})
                .to_dict(orient="records"),
            })

    # Prioritaskan instansi yang memiliki data pelamar BKN di urutan atas
    if "peluang_persen" in agg_instansi.columns:
        agg_instansi["has_pelamar"] = agg_instansi["peluang_persen"].notna()
        agg_instansi = agg_instansi.sort_values(
            by=["has_pelamar", "total_kuota"], ascending=[False, False]
        ).drop(columns=["has_pelamar"])
    else:
        agg_instansi = agg_instansi.sort_values(by="total_kuota", ascending=False)

    agg_instansi = agg_instansi.where(pd.notnull(agg_instansi), None)

    stats_payload = {
        "meta": {
            "tahun": active_year,
            "generated_at": datetime.now().isoformat(),
            "formasi_fetched_at": fetched_at,
            "pelamar_snapshot_at": latest_pelamar_date,
        },
        "kpi": {
            "total_jabatan_formasi": int(len(df_formasi)),
            "total_kuota": int(df_formasi["jumlah"].sum()),
            "total_instansi": int(df_formasi["instansi"].nunique()),
            "rata_gaji_max": int(df_formasi["penghasilan_max"].mean().round(0)),
            "gaji_max_tertinggi": int(df_formasi["penghasilan_max"].max()),
        },
        "instansi_summary": agg_instansi.to_dict(orient="records"),
        "top_jabatan": (
            df_formasi.groupby("nama_jabatan", as_index=False)["jumlah"]
            .sum()
            .sort_values(by="jumlah", ascending=False)
            .head(15)
            .to_dict(orient="records")
        ),
        "pelamar_history": time_series_pelamar,
    }

    stats_path = os.path.join(OUTPUT_DIR, stats_file)
    with open(stats_path, "w", encoding="utf-8") as f:
        json.dump(sanitize_for_json(stats_payload), f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    print(f"[4/4] Menyimpan dataset lengkap terkompresi ({formasi_file})...")
    lookup_cols = ["instansi", "jenis_pengadaan", "jenis_formasi", "group_pendidikan"]
    lookup = {}
    df_compressed = df_formasi.copy()
    for col in lookup_cols:
        if col in df_compressed.columns:
            uniques = []
            val_to_idx = {}
            indices = []
            for val in df_compressed[col]:
                if pd.isna(val):
                    indices.append(None)
                else:
                    s = str(val)
                    if s not in val_to_idx:
                        val_to_idx[s] = len(uniques)
                        uniques.append(s)
                    indices.append(val_to_idx[s])
            lookup[col] = uniques
            df_compressed[col] = indices
        else:
            lookup[col] = []

    df_compressed = df_compressed.where(pd.notnull(df_compressed), None)
    compressed_payload = {
        "lookup": lookup,
        "rows": df_compressed.to_dict(orient="records"),
    }

    json_path = os.path.join(OUTPUT_DIR, formasi_file)
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(sanitize_for_json(compressed_payload), f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    print(f"\nSelesai! File siap di {OUTPUT_DIR}/")


if __name__ == "__main__":
    config = load_config()
    event_keyword = str(config.get("event_keyword", "Nasional"))
    periods = config.get("periods", [])

    periods_path = os.path.join(OUTPUT_DIR, "periods.json")
    with open(periods_path, "w", encoding="utf-8") as f:
        json.dump(sanitize_for_json(periods), f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)

    active_periods = [p for p in periods if p.get("status") == "active"]
    if not active_periods:
        raise RuntimeError("Tidak ada periode berstatus 'active' di config/pipeline.json.")

    for period in active_periods:
        year = period["year"]
        stats_file = period["stats_file"]
        formasi_file = period["formasi_file"]
        df_formasi, fetched_at = load_formasi_nasional(year, event_keyword, formasi_file, stats_file)
        daftar_instansi = df_formasi["instansi"].dropna().unique().tolist()
        df_pelamar = load_and_match_pelamar(daftar_instansi, year)
        build_outputs(df_formasi, fetched_at, df_pelamar, year, stats_file, formasi_file)