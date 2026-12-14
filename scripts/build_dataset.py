import os
import glob
import json
import gzip
import difflib
from datetime import datetime
import pandas as pd

RAW_SSCASN_PATH = "raw-data/sscasn_portal-sscasn_kv.json"
SNAPSHOT_DIR = "raw-data/pelamar_snapshots/*.csv"
ALIAS_CSV_PATH = "raw-data/instansi_alias.csv"
OUTPUT_DIR = "public/data"

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs("raw-data/pelamar_snapshots", exist_ok=True)


def load_formasi_nasional():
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
                if daftar and "Nasional" in str(daftar[0].get("nama_event", "")):
                    target_data = daftar
                    fetched_at = parsed.get("fetchedAt")
                    break

        kolom_dibuang = {"jobdesc", "persyaratan", "event_id", "rekrutmen_id", "nama_event", "periode"}
        bersih = [{k: v for k, v in row.items() if k not in kolom_dibuang} for row in target_data]
        df = pd.DataFrame(bersih)
    else:
        print("[1/4] Dump mentah tidak ditemukan, menggunakan fallback public/data/casn_nasional_2026.json...")
        fallback_formasi_path = os.path.join(OUTPUT_DIR, "casn_nasional_2026.json")
        fallback_stats_path = os.path.join(OUTPUT_DIR, "stats_2026.json")

        with open(fallback_formasi_path, "r", encoding="utf-8") as f:
            df = pd.DataFrame(json.load(f))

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


def load_and_match_pelamar(daftar_instansi_resmi):
    print("[2/4] Memproses snapshot pelamar dari sosmed BKN...")
    files = sorted(glob.glob(SNAPSHOT_DIR))
    if not files:
        print("      Belum ada file CSV di raw-data/pelamar_snapshots/.")
        return pd.DataFrame()

    alias_map = {}
    if os.path.exists(ALIAS_CSV_PATH):
        try:
            df_alias = pd.read_csv(ALIAS_CSV_PATH)
            if not df_alias.empty and {"alias_sosmed", "nama_resmi"}.issubset(df_alias.columns):
                alias_map = dict(zip(df_alias["alias_sosmed"].str.strip(), df_alias["nama_resmi"].str.strip()))
        except pd.errors.EmptyDataError:
            pass

    all_snaps = [pd.read_csv(fpath) for fpath in files]
    df_pelamar = pd.concat(all_snaps, ignore_index=True)
    df_pelamar["instansi_sosmed"] = df_pelamar["instansi"].astype(str).str.strip()
    df_pelamar["pelamar"] = pd.to_numeric(df_pelamar["pelamar"], errors="coerce").fillna(0).astype(int)
    df_pelamar["submit"] = pd.to_numeric(df_pelamar["submit"], errors="coerce").fillna(0).astype(int)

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


def build_outputs(df_formasi, fetched_at, df_pelamar):
    print("[3/4] Menghitung agregasi statistik (stats_2026.json)...")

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
            "tahun": 2026,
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

    stats_path = os.path.join(OUTPUT_DIR, "stats_2026.json")
    with open(stats_path, "w", encoding="utf-8") as f:
        json.dump(stats_payload, f, ensure_ascii=False)

    print("[4/4] Menyimpan dataset lengkap (casn_nasional_2026.json)...")
    json_path = os.path.join(OUTPUT_DIR, "casn_nasional_2026.json")
    df_formasi.to_json(json_path, orient="records", force_ascii=False)

    print(f"\nSelesai! File siap di {OUTPUT_DIR}/")


if __name__ == "__main__":
    df_formasi, fetched_at = load_formasi_nasional()
    daftar_instansi = df_formasi["instansi"].dropna().unique().tolist()
    df_pelamar = load_and_match_pelamar(daftar_instansi)
    build_outputs(df_formasi, fetched_at, df_pelamar)