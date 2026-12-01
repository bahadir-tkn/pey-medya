# Pey Medya web sitesi

Mobil öncelikli statik site. Gerçek zamanlı 3D giriş sahneleri (three.js) ve kemer biçimli sayfa geçişleri içerir. Sayfa hiçbir yüklemeyi beklemeden açılır; 3D sahne arkadan yüklenip kendiliğinden canlanır. Yayın için derleme adımı gerekmez; derlenmiş efekt paketi depoda durur.

## Sayfalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | 3D giriş (basamakları sırayla yanan peyderpey sahnesi), kayan bant, hizmet galerisi, biz kimiz, süreç, teklif planlayıcı, sık sorulanlar |
| `hizmetler.html` | Dönen hizmet küreleri sahnesi, altı hizmetin detayı ve hareketli çizimleri, çalışma modelleri |
| `iletisim.html` | Parlayan kemer kapı sahnesi, iletişim kanalları, teklif planlayıcı, sık sorulanlar |
| `404.html` | Bulunamayan sayfalar |

## Nasıl çalışır

- `styles.css`: tüm stiller. Renkler ve yazı ölçüleri dosyanın başındaki `:root` değişkenlerinde.
- `assets/js/main.js`: temel işlevler. Menü, telefondaki alt çubuk, teklif planlayıcı, hizmetler kategori çubuğu. Efekt paketi yüklenmese de çalışır.
- `assets/js/fx/`: derlenmiş efekt paketi. `fx.js` hemen yüklenir (GSAP, Lenis); three.js içeren 3D parçası (`parca-*.js`) sayfa açıldıktan sonra yüklenir. Elle düzenlemeyin; kaynağı `dev/src/` altında.
- `assets/icons.svg`, `assets/fonts/`, `assets/pey-logo.png`, `assets/og-image.jpg`: ikonlar, yazı tipi, logo, paylaşım görseli.

### Telefonda 3D ile metnin çakışmaması

3D sahne, ekranda metnin ve butonların kaplamadığı alanı ölçer ve kamera kadrajını o alana kaydırır (`dev/src/fx/hero.js` içindeki `makeGetFree`, `dev/src/three/stage.js` içindeki `applyFraming`). Etiketler her karede 3D nesnelerin ekrandaki konumuna taşınır. Bu yüzden hangi ekran oranı olursa olsun sahne ile yazılar birbirinden kopmaz.

### Performans ve yedekler

- Telefonda düşük çözünürlük, saniyede 30 kare; ışık parlaması ve cam kırılması kapalı. Kare süresi uzarsa kalite bir kademe daha düşer.
- Telefonda kaydırma sürerken 3D çizim duraklar; sahne ekrandan çıkınca ya da sekme arka plana geçince tamamen durur.
- Giriş kaydırmaya bağlı değildir; hızlı kaydırmada animasyon atlamaz, adres çubuğu açılıp kapanınca sahne oynamaz.
- WebGL olmayan cihazlarda 3D yerine CSS ile çizilmiş basamaklar görünür.
- "Hareketi azalt" ayarı açık olan cihazlarda geçişler ve animasyonlar kapanır; sahne tek kare olarak gösterilir.

## Efekt paketini derleme

Yalnızca `dev/src/` altındaki dosyaları değiştirdiyseniz gerekir:

```bash
cd dev
npm install
npm run build
```

Çıktı `assets/js/fx/` klasörüne yazılır. Ardından HTML dosyalarındaki `?v=8` sürüm numarasını artırın; ziyaretçiler eski dosyayı önbellekten görmez. Aynısı `styles.css` ve `main.js` değişiklikleri için de geçerlidir.

## Yerelde açma

```bash
python3 -m http.server 8000
```

Ardından tarayıcıda `http://localhost:8000` adresini açın. Sayfayı doğrudan dosya olarak (`file://`) açmayın; ES modülleri ve ikonlar sunucu gerektirir.

## İletişim bilgilerini değiştirme

Instagram kullanıcı adı ve e-posta adresi HTML dosyalarındaki bağlantılarda ve `assets/js/main.js` başındaki `IG_DM` ile `EMAIL` değişkenlerinde geçer. Değiştirirken hepsini birlikte güncelleyin.

## Yayın (Vercel)

Depo kökü doğrudan yayınlanır. `vercel.json` kısa adresleri (`/hizmetler`, `/iletisim`) ve eski `/referanslar` adresinin ana sayfaya yönlendirmesini tanımlar. `dev/`, `backups/` ve `Kaynak ekler/` klasörleri `.vercelignore` ile yayına dahil edilmez.
