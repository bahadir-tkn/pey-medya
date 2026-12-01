# Pey Medya web sitesi

Mobil öncelikli statik site. Gerçek zamanlı 3D giriş sahneleri (three.js), kaydırmaya bağlı kamera hareketi, kemer biçimli açılış ve sayfa geçişleri içerir. Yayın için derleme adımı gerekmez; derlenmiş efekt paketi depoda durur.

## Sayfalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | 3D giriş (peyderpey basamakları ve 360° hizmet halkası), kayan bant, hizmet galerisi, biz kimiz, süreç, teklif planlayıcı, sık sorulanlar |
| `hizmetler.html` | Dönen hizmet küreleri sahnesi, altı hizmetin detayı ve hareketli çizimleri, çalışma modelleri |
| `iletisim.html` | Parlayan kemer kapı sahnesi, iletişim kanalları, teklif planlayıcı, sık sorulanlar |
| `404.html` | Bulunamayan sayfalar |

## Nasıl çalışır

- `styles.css`: tüm stiller. Renkler ve yazı ölçüleri dosyanın başındaki `:root` değişkenlerinde.
- `assets/js/main.js`: temel işlevler. Menü, telefondaki alt çubuk, teklif planlayıcı, hizmetler kategori çubuğu. Efekt paketi yüklenmese de çalışır.
- `assets/js/fx.js`: derlenmiş efekt paketi (three.js, GSAP, Lenis). Elle düzenlemeyin; kaynağı `dev/src/` altında.
- `assets/icons.svg`, `assets/fonts/`, `assets/pey-logo.png`, `assets/og-image.jpg`: ikonlar, yazı tipi, logo, paylaşım görseli.

### Telefonda 3D ile metnin çakışmaması

3D sahne, ekranda metnin ve butonların kaplamadığı alanı ölçer ve kamera kadrajını o alana kaydırır (`dev/src/fx/hero.js` içindeki `makeGetFree`, `dev/src/three/stage.js` içindeki `applyFraming`). Etiketler her karede 3D nesnelerin ekrandaki konumuna taşınır. Bu yüzden hangi ekran oranı olursa olsun sahne ile yazılar birbirinden kopmaz.

### Performans ve yedekler

- Telefon orta kalite kademesiyle başlar. Kare süresi uzarsa kalite kendiliğinden düşer (ışık parlaması, gölge ve cam kırılması kapanır).
- Sahne ekrandan çıkınca ya da sekme arka plana geçince çizim durur.
- WebGL olmayan cihazlarda 3D yerine CSS ile çizilmiş basamaklar görünür.
- "Hareketi azalt" ayarı açık olan cihazlarda kaydırma kilidi, perde ve animasyonlar kapanır; sahne tek kare olarak gösterilir.

## Efekt paketini derleme

Yalnızca `dev/src/` altındaki dosyaları değiştirdiyseniz gerekir:

```bash
cd dev
npm install
npm run build
```

Çıktı `assets/js/fx.js` dosyasına yazılır. Ardından HTML dosyalarındaki `?v=6` sürüm numarasını artırın; ziyaretçiler eski dosyayı önbellekten görmez. Aynısı `styles.css` ve `main.js` değişiklikleri için de geçerlidir.

## Yerelde açma

```bash
python3 -m http.server 8000
```

Ardından tarayıcıda `http://localhost:8000` adresini açın. Sayfayı doğrudan dosya olarak (`file://`) açmayın; ES modülleri ve ikonlar sunucu gerektirir.

## İletişim bilgilerini değiştirme

Instagram kullanıcı adı ve e-posta adresi HTML dosyalarındaki bağlantılarda ve `assets/js/main.js` başındaki `IG_DM` ile `EMAIL` değişkenlerinde geçer. Değiştirirken hepsini birlikte güncelleyin.

## Yayın (Vercel)

Depo kökü doğrudan yayınlanır. `vercel.json` kısa adresleri (`/hizmetler`, `/iletisim`) ve eski `/referanslar` adresinin ana sayfaya yönlendirmesini tanımlar. `dev/`, `backups/` ve `Kaynak ekler/` klasörleri `.vercelignore` ile yayına dahil edilmez.
