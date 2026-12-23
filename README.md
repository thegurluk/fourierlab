# FourierLab

CENG 376 Digital Image Processing dönem projesi. Uygulama gri tonlu görüntülerdeki periyodik çizgi gürültüsünü azaltır. Aynı girdiyi Gauss alçak geçiren filtre ve simetrik Gauss çentik filtresiyle işler. JavaScript ile yazılmıştır. Makine öğrenmesi veya nesne tanıma kullanmaz.

## Başlatma

Klasörü bir arada tut ve **index.html** dosyasına çift tıkla. Güncel bir Chrome veya Edge tarayıcısı yeterli. Uygulama çevrimdışı çalışır. Görüntüler bilgisayardan çıkmaz. Sağ üstteki Quick guide İngilizce kullanım bilgisini açar.

- [İngilizce rapor](docs/Report.pdf) ve [düzenlenebilir metin](docs/Report.md)
- [Beş slaytlık etkileşimli sunum](docs/presentation.html)
- [12 deneyin 48 ölçümü](docs/results.csv)
- [Gürültülü deneme görüntüsü](examples/stripes.png)

## Canlı gösterim

1. İlk açılışta Resolution chart seçilidir. Görüntüdeki dikey çizgiler özgün desenin parçasıdır. Çapraz çizgileri uygulama ekler. İmleci ince dikey çizgilere götür ve alttaki üç büyütmeyi karşılaştır.
2. Horizontal cycles kaydırıcısını seç ve sağ oka bir kez bas. Yatay frekans 36'dan 36,5'e çıkar. Gürültü enerjisi komşu frekanslara yayıldığı için çentik filtresinin PSNR değeri düşer. Notch σ değerini değiştirip ayrıntılara bak.
3. Reset ile başlangıca dön. Spektrumda başka bir noktaya tıkla. Seçim her zaman merkez etrafında simetrik iki frekansa uygulanır. Use known pair düğmesi eklenen gürültünün frekansına döner.
4. Woven texture örneğinde Amplitude değerini 20 yap ve Suggest peak düğmesine bas. Program gerçek dokuyu gürültü sanabilir. Bu örnek otomatik seçimin sınırını gösterir.
5. Presentation bağlantısı sunumu açar. Sağ ve sol oklarla ya da ekrandaki düğmelerle ilerle. Dördüncü slaytta kaydırıcıya odaklandığında oklar frekansı değiştirir. İlerlemek için sağ alttaki düğmeyi kullan. Tam ekran için sağdaki simgeye bas.

## Fotoğraf işleme

Open image ile bir PNG, JPEG, BMP veya WebP dosyası seç. Örnek olarak examples/stripes.png dosyasını açabilirsin. Clean image modunda önce Suggest peak düğmesine bas veya spektrumdaki parlak bir noktaya tıkla. Clear çentik seçimini kaldırır. Save PNG düğmeleri çalışılan boyuttaki görüntüleri kaydeder.

Fotoğrafın oranları korunur. Uzun kenar en fazla 512 piksel olur ve işlem sonrası her kenar en az 8 piksel olmalıdır. Renkler griye dönüştürülür. Frekans alanında tek bir simetrik çift seçilebilir. Farklı yönlerde birçok parazit varsa tek çift yetersiz kalabilir.

Clean image modunda temiz referans bulunmadığından kalite puanı hesaplanmaz. Add stripes moduna geçersen yüklenen fotoğrafı referans kabul edip üzerine ek gürültü koyar. Puanlar yalnızca sonradan eklenen bozulmayı ölçer. Export metrics düğmesi ayarlarla birlikte ölçümleri CSV olarak kaydeder.

## Kaynak kod ve testler

- src/processing.js dosyasında 2B FFT, filtreler, frekans önerisi, PSNR ve blok tabanlı SSIM hesapları bulunur.
- src/ui.js görüntü okuma, griye dönüştürme, çizim ve indirmeyi yönetir.
- src/style.css ekran düzenini belirler.
- tests/check.js sayısal doğruluk ve boyut testlerini çalıştırır.
- tests/experiments.js deneyleri yeniden çalıştırarak docs/results.csv dosyasını günceller.

Yalnızca testler için Node.js gerekir. Proje klasöründe aşağıdaki komutları çalıştırabilirsin.

```sh
node tests/check.js
node tests/experiments.js
```

İlk komut başarılı olduğunda PASS yazar. İkinci komut üç sentetik desen, iki gürültü genliği ve iki frekans için sonuç üretir. Infinity değeri 8 bitlik görüntüler arasında hiç piksel farkı kalmadığını gösterir.
