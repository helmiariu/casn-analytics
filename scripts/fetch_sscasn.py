from datetime import datetime, timezone
import json
import os
import requests

OUTPUT_PATH = "raw-data/sscasn_portal-sscasn_kv.json"
EVENT_URL = "https://api-rekrutmen.bkn.go.id/portal/api/event"
SPF_BASE_URL = "https://api-rekrutmen.bkn.go.id/portal/api/spf"

HEADERS = {
    "Accept": "*/*",
    "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
    "Origin": "https://sscasn.bkn.go.id",
    "Referer": "https://sscasn.bkn.go.id/",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
}


def fetch_sscasn_api():
    os.makedirs("raw-data", exist_ok=True)
    session = requests.Session()
    session.headers.update(HEADERS)

    print("[1/3] Mengambil daftar event dari API BKN...")
    res_event = session.get(EVENT_URL, timeout=30)
    res_event.raise_for_status()
    event_payload = res_event.json()

    # Ekstrak daftar event dari berbagai kemungkinan struktur respons API
    events = (
        event_payload
        if isinstance(event_payload, list)
        else event_payload.get("data") or event_payload.get("result") or []
    )

    nasional_id = None
    nasional_name = "Nasional"
    for ev in events:
        if not isinstance(ev, dict):
            continue
        nama = str(ev.get("nama_event") or ev.get("nama") or ev.get("name") or "")
        if "nasional" in nama.lower():
            nasional_id = ev.get("id") or ev.get("event_id") or ev.get("uuid")
            nasional_name = nama
            break

    # Fallback ke UUID Nasional yang terdeteksi jika struktur JSON event berubah
    if not nasional_id:
        nasional_id = "01a1f6d0-b9de-7098-8ffc-ea929f5ad285"
        print(f"      Menggunakan fallback UUID Nasional: {nasional_id}")
    else:
        print(f"      Ditemukan event '{nasional_name}' -> ID: {nasional_id}")

    print("[2/3] Mengunduh data formasi Nasional (~5 MB)...")
    res_spf = session.get(f"{SPF_BASE_URL}/{nasional_id}", timeout=120)
    res_spf.raise_for_status()
    spf_payload = res_spf.json()

    daftar = (
        spf_payload
        if isinstance(spf_payload, list)
        else spf_payload.get("data") or spf_payload.get("result") or []
    )
    if not daftar:
        raise RuntimeError("Respons API formasi kosong atau struktur berubah.")

    print(f"[3/3] Menyaring {len(daftar):,} formasi & membuang kolom berat...")
    kolom_dibuang = {"jobdesc", "persyaratan", "event_id", "rekrutmen_id", "nama_event", "periode"}
    bersih = []
    for idx, row in enumerate(daftar):
        row_clean = {k: v for k, v in row.items() if k not in kolom_dibuang}
        if idx == 0:
            row_clean["nama_event"] = row.get("nama_event", nasional_name)
        bersih.append(row_clean)

    # Bungkus dalam format yang 100% kompatibel dengan build_dataset.py
    wrapped = [
        json.dumps(
            {
                "fetchedAt": datetime.now(timezone.utc).isoformat(),
                "data": bersih,
            },
            ensure_ascii=False,
        )
    ]

    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(wrapped, f, ensure_ascii=False)

    size_mb = os.path.getsize(OUTPUT_PATH) / (1024 * 1024)
    print(f"Selesai! Tersimpan di {OUTPUT_PATH} ({size_mb:.2f} MB).")


if __name__ == "__main__":
    fetch_sscasn_api()