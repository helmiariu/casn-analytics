import asyncio
import json
import os
from playwright.async_api import async_playwright

OUTPUT_PATH = "raw-data/sscasn_portal-sscasn_kv.json"
os.makedirs("raw-data", exist_ok=True)


async def scrape_sscasn_indexeddb():
    print("[1/3] Membuka portal SSCASN dengan mode stealth...")
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--disable-blink-features=AutomationControlled", "--no-sandbox"],
        )
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
            locale="id-ID",
            timezone_id="Asia/Jakarta",
        )
        await context.add_init_script("Object.defineProperty(navigator, 'webdriver', {get: () => undefined})")
        page = await context.new_page()

        # Log jika ada request ke BKN yang diblokir (403/5xx)
        page.on("response", lambda res: print(f"   [HTTP {res.status}] {res.url[:90]}") if res.status >= 400 else None)

        res = await page.goto("https://sscasn.bkn.go.id/daftar-formasi/", wait_until="domcontentloaded", timeout=120000)
        print(f"      Status halaman utama: {res.status if res else 'No response'}")

        print("[2/3] Menunggu & mengambil data dari IndexedDB (maks 120 detik)...")
        data = await page.evaluate("""async () => {
            const sleep = (ms) => new Promise(r => setTimeout(r, ms));
            for (let attempt = 0; attempt < 60; attempt++) {
                const dbs = await indexedDB.databases();
                const target = dbs.find(d => d.name === 'sscasn_portal');
                if (target) {
                    const result = await new Promise((resolve) => {
                        const req = indexedDB.open('sscasn_portal');
                        req.onsuccess = () => {
                            const db = req.result;
                            if (!db.objectStoreNames.contains('sscasn_kv')) return resolve(null);
                            const tx = db.transaction('sscasn_kv', 'readonly');
                            const getAll = tx.objectStore('sscasn_kv').getAll();
                            getAll.onsuccess = () => resolve(getAll.result);
                            getAll.onerror = () => resolve(null);
                        };
                        req.onerror = () => resolve(null);
                    });
                    if (result && result.length > 0) return result;
                }
                await sleep(2000);
            }
            return null;
        }""")

        if not data:
            title = await page.title()
            await browser.close()
            raise RuntimeError(f"IndexedDB kosong/timeout. Judul halaman yang dimuat: '{title}'")

        await browser.close()

    print("[3/3] Menyaring event Nasional & membuang kolom tidak terpakai...")
    kolom_dibuang = {"jobdesc", "persyaratan", "event_id", "rekrutmen_id", "nama_event", "periode"}
    filtered_payload = []

    for item in data:
        parsed = json.loads(item) if isinstance(item, str) else item
        if isinstance(parsed, dict) and "data" in parsed:
            daftar = parsed["data"]
            if daftar and "Nasional" in str(daftar[0].get("nama_event", "")):
                bersih = []
                for idx, row in enumerate(daftar):
                    row_clean = {k: v for k, v in row.items() if k not in kolom_dibuang}
                    if idx == 0:
                        row_clean["nama_event"] = row.get("nama_event", "Nasional")
                    bersih.append(row_clean)

                parsed["data"] = bersih
                filtered_payload.append(json.dumps(parsed, ensure_ascii=False))
                break

    if not filtered_payload:
        raise RuntimeError("Data formasi Nasional tidak ditemukan di dalam IndexedDB.")

    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(filtered_payload, f, ensure_ascii=False)

    print(f"Selesai! Data bersih tersimpan di {OUTPUT_PATH}.")


if __name__ == "__main__":
    asyncio.run(scrape_sscasn_indexeddb())