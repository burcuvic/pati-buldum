# PATİZ · Google Play başvuru paketi

Bu dosyadaki metinleri Play Console'daki alanlara kopyalayın. **Şifre veya anahtar bu depoya yazılmaz; depo herkese açıktır.**

## Sıra
1. https://play.google.com/console/signup adresinde hesap açın (tek seferlik 25 $, kimlik doğrulaması istenir).
2. `src/pages/gizlilik.html` içindeki sarı alanları doldurun: ad/unvan, adres, destek e-postası. Dolmadan Play paketi derlenmez.
3. İmza anahtarını oluşturup GitHub'a ekleyin (aşağıda).
4. GitHub → Actions → "PATİZ Play paketi (imzalı AAB)" → Run workflow → dal: `pawlo-v3`. Çıkan `.aab` dosyasını indirin.
5. Play Console → Uygulama oluştur → Türkçe, Uygulama, Ücretsiz. Aşağıdaki metin ve formları girin.
6. Test → Kapalı test: `.aab` dosyasını yükleyin, en az 12 kişinin Gmail adresini ekleyin. 14 gün kesintisiz testte kalsınlar.
7. 14 gün sonra "Üretim erişimi için başvur".

## Mağaza metni
**Uygulama adı (en çok 30):** PATİZ: Kayıp Kedi ve Köpek

**Kısa açıklama (en çok 80):** Kayıp bir dost mu gördün? Fotoğrafını çek, konumunu bildir, yuvasına dönsün.

**Tam açıklama:**

Sokakta kayıp olabilecek bir kedi ya da köpek mi gördün? PATİZ ile fotoğrafını çek, benzeyen kayıp ilanı varsa sahibine “bu mu?” diye sor.

GÖRDÜYSEN
• BULDUM'a dokun, fotoğraf çek ya da galeriden seç
• Benzer kayıp ilanlarına yan yana bak
• Doğru dostu seç, konumu bildir. Üyelik gerekmez

KAYBETTİYSEN
• İki fotoğraf ve son görüldüğü yerle ücretsiz ilan ver
• Görülme noktalarını haritada ve zaman sırasıyla izle
• Dostun yuvasına dönünce ilanı kapat

GİZLİLİĞİN
• Fotoğraf karşılaştırması telefonunda yapılır
• E-posta adresin toplulukta görünmez, adını gizleyebilirsin
• Hesabını ve verilerini istediğin zaman silebilirsin

Fotoğraf sıralaması genel görsel benzerliğe dayanır; kesin kimlik tespiti değildir. Kayıp ilanlarının fotoğrafı ve konumu herkese açıktır.

**Kategori:** Sosyal (alternatif: Haritalar ve Navigasyon)

**Görseller:** `one-cikan-gorsel.png` (1024×500), `ekran-1.png` … `ekran-3.png`, simge: `src/icon-512.png`

**Geliştirici:** TOBU Studios · **Destek e-postası:** tobustudios@gmail.com
**Gizlilik politikası:** https://burcuvic.github.io/pati-buldum/gizlilik.html
**Hesap silme:** https://burcuvic.github.io/pati-buldum/hesap-silme.html

## Veri güvenliği formu
- Veri topluyor mu? **Evet**. Aktarımda şifreli mi? **Evet**. Kullanıcı silme isteyebilir mi? **Evet**.
- Hesap oluşturma yöntemi: **e-posta ve şifre**.

| Veri türü | Zorunlu mu? | Amaç |
|---|---|---|
| Ad | İsteğe bağlı (yalnızca üyelikte) | Hesap yönetimi, uygulama işlevi |
| E-posta | İsteğe bağlı (yalnızca üyelikte) | Hesap yönetimi |
| Kullanıcı kimliği (misafir kimliği dahil) | Zorunlu (bildirim/ilan gönderince) | Uygulama işlevi, güvenlik |
| Kesin konum | İsteğe bağlı | Uygulama işlevi |
| Fotoğraflar | İsteğe bağlı | Uygulama işlevi |
| Diğer kullanıcı içerikleri (ilan, bildirim) | İsteğe bağlı | Uygulama işlevi, güvenlik |

Reklam veya analiz amacıyla veri kullanılmaz. Son gönderimden önce yanıtları Console'daki güncel tanımlarla karşılaştırın.

## Diğer formlar
- **Reklam:** Yok. **Devlet/finans/sağlık/haber uygulaması:** Hayır.
- **Hedef yaş:** 18 ve üzeri.
- **İçerik derecelendirmesi:** Şiddet, cinsellik, kumar, uyuşturucu: Hayır. Kullanıcılar içerik paylaşıyor: **Evet**. Kullanıcının konumu başkalarıyla paylaşılıyor: **Evet** (bildirim noktası).
- **Kullanıcı içeriği:** Koşul onayı, "İlanı bildir" ve "Kullanıcıyı gizle" vardır. Gelen bildirimleri düzenli incelemek sizin sorumluluğunuzdadır (Supabase → `content_reports`).
- **Uygulama erişimi:** İnceleme ekibi için doğrulanmış bir deneme hesabının e-posta ve şifresini yalnızca Play Console'a yazın.

## İmza anahtarı (kendi bilgisayarınızda)
Java (JDK 17+) kurulu olmalı. Şifreyi kendiniz belirleyin.

```bash
keytool -genkeypair -v -keystore upload.jks -alias pawlo -keyalg RSA -keysize 2048 -validity 10000
```

Dosyayı metne çevirin. Mac/Linux:

```bash
base64 < upload.jks | tr -d '\n' > upload.txt
```

Windows PowerShell:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\upload.jks")) | Set-Content -NoNewline upload.txt
```

GitHub → depo → Settings → Secrets and variables → Actions → New repository secret:

| Ad | Değer |
|---|---|
| `PAWLO_UPLOAD_KEYSTORE_B64` | `upload.txt` içeriği |
| `PAWLO_KEYSTORE_PASSWORD` | belirlediğiniz şifre |
| `PAWLO_KEY_ALIAS` | `pawlo` |
| `PAWLO_KEY_PASSWORD` | aynı şifre |

`upload.jks` ve şifreyi güvenli bir yerde yedekleyin, `upload.txt` dosyasını silin.

## Yayından önce elle denenecekler
- [ ] Gerçek e-postayla üyelik: doğrulama e-postası geliyor mu? Gelmiyorsa Supabase → Authentication → SMTP.
- [ ] Android telefonda kamera, galeri, konum ve harita
- [ ] Çanta gibi bir eşya çek: hiçbir ilan çıkmamalı
- [ ] İki hesapla: ilan → “Sahibine sor” → sahibi “Evet” der → harita ve bildirene haber; ayrıca “Hayır” → haritada görünmez
- [ ] Hesap silme
- [ ] "Vanilya / Deneme" ilanını silme veya kapatma
- [ ] Supabase ücretli plan kararı (ücretsiz planda proje duraklayabilir)
- [ ] Gizlilik ve kullanım metinlerinin hukukçu kontrolü (KVKK yurt dışı aktarımı dahil)
