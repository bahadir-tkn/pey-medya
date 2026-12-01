# Pey Medya web sitesi

Mobil öncelikli, bağımlılıksız statik site. Derleme adımı yok; dosyalar olduğu gibi yayına çıkar.

## Sayfalar

| Dosya | İçerik |
| --- | --- |
| `index.html` | Ana sayfa: giriş, hizmet listesi, biz kimiz, süreç, teklif planlayıcı, sık sorulanlar |
| `hizmetler.html` | Altı hizmetin detayı ve çalışma modelleri |
| `iletisim.html` | İletişim kanalları, teklif planlayıcı, sık sorulanlar |
| `404.html` | Bulunamayan sayfalar |

## Dosya yapısı

- `styles.css`: tüm stiller. Renkler ve yazı ölçüleri dosyanın başındaki `:root` değişkenlerinde.
- `assets/js/main.js`: üst bar, mobil menü, telefondaki alt çubuk, teklif planlayıcı, hizmetler sayfasındaki kategori çubuğu.
- `assets/icons.svg`: sitede kullanılan tüm ikonlar.
- `assets/fonts/`: Urbanist yazı tipi (Türkçe karakter destekli, kendi sunucumuzdan).
- `assets/pey-logo.png`, `assets/favicon.png`, `assets/og-image.jpg`: logo, sekme ikonu ve paylaşım görseli.

Instagram gönderilerinden alınan görseller sitede kullanılmaz. Hizmet çizimleri `hizmetler.html` içinde SVG olarak durur.

## Yerelde açma

```bash
python3 -m http.server 8000
```

Ardından tarayıcıda `http://localhost:8000` adresini açın. İkonlar harici SVG dosyasından geldiği için sayfayı doğrudan dosya olarak (`file://`) açmak yerine bu şekilde açın.

## İletişim bilgilerini değiştirme

Instagram kullanıcı adı ve e-posta adresi HTML dosyalarındaki bağlantılarda ve `assets/js/main.js` başındaki `IG_DM` ile `EMAIL` değişkenlerinde geçer. Değiştirirken hepsini birlikte güncelleyin.

## Yayın (Vercel)

Depo kökü doğrudan yayınlanabilir. `vercel.json` kısa adresleri (`/hizmetler`, `/iletisim`) ve eski `/referanslar` adresinin ana sayfaya yönlendirmesini tanımlar. `backups/` ve `Kaynak ekler/` klasörleri `.vercelignore` ile yayına dahil edilmez.

CSS veya JS dosyasını değiştirdiğinizde HTML'deki `styles.css?v=4` ve `main.js?v=4` sürüm numarasını artırın; ziyaretçiler eski dosyayı önbellekten görmez.
