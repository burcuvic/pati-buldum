# PAWLO · Değişiklikler (20 Kasım 2026)

Önizleme sürümü. Canlı site ve veritabanı bu paketle değiştirilmedi.

## 1. paket · Ana ekran ve takip
- Yeni kompakt ana ekran: küçük logo, üstte büyük BULDUM kartı, "Dostumu kaybettim", "Bir yerde gördüm", "Haritada kayıp ilanlar".
- Büyük yazı ayarında ve küçük ekranlarda taşma düzeltmeleri; yazılar rem birimine çevrildi.
- BULDUM: fotoğraf çek veya galeriden seç (web ve telefon).
- Oturum hatırlanıyor (persistSession). Açılışta kullanıcı ana ekranda kalıyor.
- İlan detayı: "Son görülme" özeti, Tümü / Son 7 gün / Son 24 saat filtresi, numaralı noktalar, noktalar arası mesafe.
- "Son noktayı Google Haritalar'da aç" bağlantısı (ücretsiz, anahtar gerekmez).

## 2. paket · Gizlilik ve hesap silme
- /gizlilik.html: Gizlilik Politikası ve KVKK Aydınlatma Metni (taslak; sarı alanlar doldurulmalı, hukukçu kontrolü önerilir).
- /hesap-silme.html: Google Play için web'den hesap silme (mevcut delete-account fonksiyonunu kullanır).
- Uygulama içi "Gizlilik ve veriler" ekranına bu sayfaların bağlantıları.

## 3. paket · Kedi desteği
- İlan formunda tür seçimi (Köpek / Kedi / Diğer); "Cinsi" isteğe bağlı.
- İlan listesinde ve BULDUM sonuçlarında tür filtresi.
- Köpeğe özel metinler genelleştirildi.
- Veritabanı eki: backend/migrations/2026-11-20_tur_alani.sql (HENÜZ ÇALIŞTIRILMADI). Çalıştırılmasa da ilan verme bozulmaz.

## Diğer düzeltmeler
- İlan yayınlandıktan sonra formda takılı kalma sorunu.
- İlan formundaki dev kamera ikonları.

## Yayın öncesi açık işler
- Supabase e-posta/SMTP ve yönlendirme ayarları.
- Gizlilik metnindeki veri sorumlusu ve destek e-postası.
- Tür alanı SQL'inin çalıştırılması.
- İki gerçek hesapla uçtan uca test, fiziksel telefon testi.
- Google Play hesabı (tek seferlik 25 $), 12 kişi / 14 gün kapalı test, imzalı AAB.
- Harita karo sağlayıcısı (OpenStreetMap ücretsiz sunucusu mağaza uygulaması için uygun değil).

## 3 Aralık 2026 · Yeni canlı tasarım (B + C: "Gün Batımı Çıkartmaları")
- Ana ekranın üstünde sarıdan mora gün batımı bandı, oturan köpek ve kedi siluetleri (özgün SVG).
- Çıkartma tarzı: kalın kontur, sert gölge, hafif eğik kartlar, pati/kalp/kemik çıkartmaları, noktalı zemin.
- BULDUM: mor kart, sarı yazı. Kutucuklar mercan ve lila.
- Liste, detay, butonlar ve filtreler aynı dile uyarlandı. Açık/koyu tema, hareket azaltma desteklenir.
- Yazı tipleri (Bricolage Grotesque, Fredoka, Nunito) uygulamanın içine gömülü; internetsiz çalışır.
- Küçük ekranlarda (320×568, 360×640) kaydırma olmadan sığar.
- Açılış ekranında dev BULDUM alanı: büyük kamera simgesi, kullanıcı kendi dokunur (kamera kendiliğinden açılmaz). Diğer işlemler altta küçük kartlar.
- Yardım edene kolaylık: 1. sayfa yalnızca dev BULDUM (dokununca kamera doğrudan açılır) + küçük "Galeriden seç". "Dostumu kaybettim", "Bir yerde gördüm", harita ve "Nasıl işler" 2. sayfada ("Diğer seçenekler").
- Hız: açılışta karşılaştırma modeli ve son 30 ilanın fotoğraf özellikleri arka planda hazırlanır (veri tasarrufu modunda yapılmaz); fotoğraftan sonra ilanlar gereksiz yere tekrar indirilmez.
- Koyu temada 2. sayfa başlığı ve geri oku görünürlüğü düzeltildi.

## 3 Aralık 2026 · Üyeliksiz yardım + anlık bildirim
- BULDUM → ilan seç → konum: üyelik istenmez. Kişi arka planda "misafir" olarak tanınır (Supabase anonim giriş), adı "Gizli kahraman" görünür. Misafir girişi panelde kapalıysa eski yol (kısa kayıt) devreye girer.
- Kötüye kullanım sınırı (SQL): saatte en fazla 10 bildirim, misafirde 5. Misafirler kayıp ilanı açamaz.
- Anlık bildirim: ilan sahibi ilan sayfasında "Bildirimleri aç" der; biri dostunu görünce telefonuna bildirim gelir. Web/iPhone (ana ekrana eklenmiş) için Web Push hazır; Android uygulama için Firebase (FCM) kodu hazır, Firebase projesi eklenince açılır.
- Bildirime dokununca ilgili ilan açılır (?pet= bağlantısı).
- Ana ekrana eklenebilir web uygulaması: manifest ve simgeler.
- Yeni dosyalar: backend/migrations/2026-12-03_misafir_ve_anlik_bildirim.sql (ÇALIŞTIRILMADI), backend/functions/send-push/index.ts (YÜKLENMEDİ), src/sw.js, src/manifest.webmanifest.

## 23 Aralık 2026 · Yeni açılış ekranı: Ufuktaki Düğme
- Tasarım anketini kazanan 2 numara (12 oyun 9'u) uygulandı: gün batımı arka planı, ortada yuvarlak BULDUM düğmesi, altta "Galeriden seç" ve "İlan ver".
- "İlan ver" doğrudan kayıp ilanı formuna gider. "Diğer seçenekler" sayfası menüye taşındı.

## 23 Aralık 2026 · Play Store hazırlığı
- Harita OpenFreeMap'e taşındı (anahtarsız, ticari kullanıma açık). WebGL olmayan telefonda OpenStreetMap yedeği açılır.
- Kullanım Koşulları sayfası; üyelikte 18 yaş ve koşul onayı zorunlu, misafir bildiriminde bilgilendirme.
- Gizlilik metni güncellendi (misafir kimliği, bildirim aboneliği, harita). Ad, adres ve destek e-postası hâlâ boş; dolmadan Play paketi derlenmez.
- "Gizlilik ve veriler" ekranındaki bağlantılar GitHub Pages'te de açılıyor.
- Supabase uyanık tutma görevi her gün çalışır.
- Mağaza metinleri, görseller ve form yanıtları: `magaza/`.

## 24 Aralık 2026 · Yeni ad: Pati Buldum
- Uygulama adı PAWLO'dan Pati Buldum'a, teknik kimlik `app.pawlo.mobile`'dan `com.tobustudios.patibuldum`'a geçti (Android ve iOS). Geliştirici: TOBU Studios.
- Eski test sürümü telefonda ayrı uygulama olarak kalır; silinmelidir.
- `PAWLO_*` GitHub gizli anahtar adları ve veritabanının iç adı aynı kaldı; kullanıcı görmez.

## 24 Aralık 2026 · Şifre yenileme ve doğrulama e-postası
- Girişte "Şifremi unuttum"; e-postadaki bağlantı web sitesinde yeni şifre ekranını açar.
- Üyelikten sonra "E-postanı doğrula" ekranı ve 60 saniye aralıklı "Yeniden gönder".
- E-posta bağlantıları artık GitHub Pages adresine gelir. Supabase → Authentication → URL Configuration'da Site URL ve Redirect URLs `https://burcuvic.github.io/pati-buldum/` olmalı.

## 24 Aralık 2026 · Yeni ad: PATİZ
- Uygulama adı Pati Buldum'dan PATİZ'e, teknik kimlik `com.tobustudios.patiz`'e geçti (Android ve iOS). Eski test sürümü telefondan silinmelidir.

## 24 Aralık 2026 · v8 PATİZ tasarımı
- Yeni logo: PATİ ve İZ ortadaki "İ"de birleşir, İ'nin noktası patidir. Slogan: "Her pati iz bırakır."
- Pati izi ortak motif oldu: zemin, açılıştaki tepe, bekleme ekranları, "nasıl işler" adımları, yol haritası ve zaman çizelgesi.
- Emoji madalyalar yerine bronz, gümüş, altın pati rozetleri. İlan kartında koordinat yerine "Son iz: 3 saat önce".
- Koyu temada görünmeyen yazılar düzeltildi. Gizlilik, koşullar ve hesap silme sayfaları uygulamayla aynı görünüme geçti.
- Yeni uygulama simgesi (uyarlanabilir ve tek renkli sürümüyle) ve açılış görseli: `node scripts/brand-native.cjs`.

## 24 Aralık 2026 · Anketi kazanan tasarıma dönüş
- Görünüm, ankette kazanan 2 numaraya (Ufuktaki Düğme, v7) döndü. v8 ve v9 geri alındı; ad PATİZ olarak kaldı.
- Koyu temada okunmayan yazıların düzeltmesi ve dar ekranda gizlilik tablosunun taşmaması korundu.

## 28 Aralık 2026 · Avukat görüşüne göre KVKK düzeltmeleri
- Üyelikte tek kutu Kullanım Koşulları içindir; aydınlatma metni onay istemeden gösterilir, sunulduğu tarih ve sürüm kaydedilir.
- Gizlilik metninden "açık rıza" dayanağı çıkarıldı; toplama yöntemi ve aydınlatma kaydı eklendi.
- Bekleyen aktarım notu kaldırıldı. Standart sözleşme imzalanmadan sayfaya sözleşmeden söz eden cümle eklenmemeli (avukat görüşü).
- Avukatın 28 Aralık metni sayfaya işlendi. Alınmayanlar: "ilan açıklaması" (uygulamada yok), EXIF (fotoğraf yüklenmeden önce yeniden üretildiği için kalmıyor), sözleşmeden söz eden aktarım cümlesi (henüz imzalanmadı), açık tebligat adresi (karar bekliyor).

## 29 Aralık 2026 · Eşleştirme ve ilan sahibi onayı
- Fotoğrafta kedi ya da köpek yoksa (çanta gibi) hiçbir ilan gösterilmez. Ölçüm: 225 eşya, manzara ve insan fotoğrafının 0'ı hayvan sanıldı; 150 kedi/köpek fotoğrafının 149'u tanındı.
- Benzerlik yalnızca hayvanın olduğu bölgeye bakar ve 0,55 eşiğini geçmeyen ilan gösterilmez. Farklı cinsten hayvanların yaklaşık %6'sı bu eşiği geçer; aynı dost farklı açıdan çekilince altında kalabilir. Bu yüzden galeri yolu ve sahip onayı var.
- Benzeyen yoksa "Şu an bu dostu arayan yok"; galeri yalnızca kullanıcı açarsa görünür.
- "Sahibine sor: bu mu?": sahibi onaylayana kadar bildirim haritada görünmez ve rozet sayısı artmaz.
- İlan sahibi ve bildiren farklı mesaj alır, farklı ekrana gider.
- Veritabanı eki: backend/migrations/2026-12-29_sahip_onayi.sql. Uygulama yayınlanmadan ÖNCE çalıştırılmalı.
