'use strict';
/* YARDIM: bu sayfayı anlat, göster, seslendir; nasıl yaparım; video yeri. Çalışan ve firma sahibi için ayrı yazılar. */

/* Videolar hazır olunca: konu adı → { yol: 'video/para.mp4', yazi: 'video/para.vtt' }. Boşken yerinde "Video yakında" kartı durur. */
const VIDEO = {};

/* Her sayfa: [başlık, anlatım, [[seçici, 'ne yapacağı'], …], video simgesi] */
const SAYFA_YARDIM = {
  sahip: {
    bugun: ['Ana sayfa', 'Firmanın bugünkü hâli burada. Üstteki halka kaç işin bittiğini gösterir. Bir sorun varsa hemen altında yazar, düğmeye basınca çözersin.', [['.uyarik .dug', 'Önce buna bak. Acil olan hep burada durur.'], ['.ktu[href="#/isler"]', 'Bugünkü bütün işleri görmek için buraya bas.'], ['.ktu[href="#/alacak"]', 'Kimin ne kadar borcu var, burada.'], ['.ktu[href="#/menu"]', 'Binalar, makbuz ve geri kalan her şey burada.']], 'ev'],
    isler: ['Bugünkü işler', 'Bugünün işleri burada. Saati gelip de gelinmeyen iş en üstte sarı olur, yarım saatte kırmızıya döner. Çalışan kapıdaki kodu okutunca renk gider.', [['.kart.gec .dug', 'Çalışan gelmedi. Buraya basıp ara.'], ['a[href="#/isler/onay"]', 'Biten işlere bakıp onaylamak için buraya bas.'], ['a.mini.dolu[href^="#/is/"]', 'Fotoğraflara bakmak için İncele’ye bas.'], ['a[href="#/isler/biten"]', 'Kim ne zaman geldi, ne zaman çıktı, burada.'], ['[data-e=ekle]', 'Yeni bir iş eklemek için buraya bas.']], 'liste'],
    is: ['İş', 'Bu işin kimde olduğunu, fotoğraflarını ve süresini gösterir. İş bittiyse onaylarsın, beğenmediysen tekrar baktırırsın.', [['[data-e=onayla]', 'İş iyiyse buraya bas.'], ['[data-e=tekrar]', 'Beğenmediysen buraya bas, neyi beğenmediğini yaz.'], ['[data-e=ver]', 'İşi başkasına vermek için buraya bas.'], ['.foto', 'Fotoğrafı büyütmek için üstüne bas.']], 'cam'],
    alacak: ['Alacaklarım', 'Sana borcu olan binalar burada. Parayı alınca o binanın altındaki Para geldi düğmesine bas.', [['a.dug[href^="#/paraal"]', 'Parayı alınca buraya bas.'], ['[data-e=hat]', 'Borcunu hatırlatmak istersen buraya bas.'], ['a[href="#/gecmis"]', 'Eskiden aldığın paralar burada.']], 'cuz'],
    paraal: ['Para geldi', 'Paranın hepsi geldiyse Evet’e bas. Bir kısmı geldiyse Daha az verdi’ye bas, ne kadar geldiğini yaz. Yanlış yazarsan geri alırsın.', [['.tek .dug', 'Para tam geldiyse buraya bas.'], ['.tek .dug.bos', 'Eksik geldiyse buraya bas.']], 'cuz'],
    odeme: ['Binanın borcu', 'Bu binanın kalan borcu ve verdiği paralar burada. Yanlış yazdığın parayı geri alabilirsin, kayıt silinmez.', [['a.dug[href^="#/paraal"]', 'Parayı alınca buraya bas.'], ['a.dug[href^="#/hatirlat"]', 'Mesajla hatırlatmak için buraya bas.'], ['[data-e=geriAl]', 'Yanlış yazdıysan buraya bas.'], ['.dip .dug', 'Bitince buraya bas.']], 'cuz'],
    hatirlat: ['Borcunu hatırlat', 'Mesaj hazır yazılmış durur, istersen değiştir. WhatsApp açılınca göndermeyi sen yaparsın.', [['textarea', 'Mesajı buradan oku, istersen değiştir.'], ['[data-e=wp]', 'Hazırsa buraya bas.']], 'wp'],
    borc: ['Borç ekle', 'Aylık ücretin dışında bir şey alacaksan buraya yaz. Aylık ücret her ay kendiliğinden yazılır.', [['[name=site]', 'Önce binayı seç.'], ['[name=tutar]', 'Ne kadar olduğunu yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'arti'],
    gecmis: ['Ödeme geçmişi', 'Bugüne kadar aldığın bütün paralar burada. Hiçbiri silinmez. Üstteki kutuya bina adı yazıp arayabilirsin.', [['[name=ara]', 'Bina adını buraya yaz.'], ['[data-e=disa]', 'Listeyi bilgisayara almak ya da yazdırmak için buraya bas.']], 'fatura'],
    kayit: ['Ödeme kaydı', 'Tek bir ödemenin bütün bilgisi burada. Makbuz yazabilir, yanlışsa geri alabilirsin.', [['a.mini[href^="#/makbuzyaz"]', 'Makbuz vermek için buraya bas.'], ['[data-e=geriAl]', 'Yanlış yazıldıysa buraya bas.']], 'fatura'],
    ekip: ['Çalışanlarım', 'Çalışanların ve şu an nerede oldukları burada. Birinin üstüne basınca bütün bilgisi açılır.', [['.ustd[href="#/yenicalisan"]', 'Yeni çalışan eklemek için buraya bas.'], ['.minis a[href^="tel"]', 'Aramak için buraya bas.'], ['.minis a[href^="#/gelemiyor"]', 'O gün gelmiyorsa buraya bas, işlerini başkasına ver.']], 'ekip'],
    yenicalisan: ['Yeni çalışan', 'Adını ve telefonunu yazman yeter. Sonra ona bir bağlantı yollarsın, dokununca katılır. Şifre yoktur.', [['[name=ad]', 'Adını buraya yaz.'], ['[name=tel]', 'Telefonunu buraya yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'ekip'],
    calisan: ['Çalışan', 'Bu kişinin işleri, ücreti ve aylık özeti burada. Telefonu değişirse ya da işten ayrılırsa da buradan yaparsın.', [['a[href^="#/calisanay"]', 'Kaç gün geldiğini görmek için buraya bas.'], ['[data-e=telefon]', 'Telefonunu değiştirdiyse buraya bas.'], ['a[href^="#/ayril"]', 'İşten ayrıldıysa buraya bas.']], 'ekip'],
    ayril: ['İşten ayrıldı', 'Buraya basınca o kişi uygulamaya giremez. Eski işleri, saatleri ve fotoğrafları silinmez.', [['[data-e=ayril]', 'Eminsen buraya bas.']], 'cikis'],
    sahipsiz: ['Sahipsiz işler', 'Ayrılan çalışandan kalan işler burada. Kime vereceğini seç, hepsini bir kerede ver.', [['[data-ad=kim] .kart', 'Kime vereceğini buradan seç.'], ['[data-e=hepsi]', 'Sonra buraya bas.']], 'ekip'],
    gelemiyor: ['Gelemiyor', 'Gelmeyen çalışanın işlerini başkasına verirsin. Kimin boş olduğunu uygulama kendisi bulur.', [['[data-ad=sure]', 'Kaç gün gelmeyeceğini seç.'], ['.dip .dug', 'Sonra buraya bas.']], 'degis'],
    ekipduzen: ['Ekip', 'Aynı binaya birlikte gidenleri ekip yap. Planı bir kez verirsin, hepsi görür.', [['[data-ad=uye]', 'Ekipte olanlara bas.'], ['#basi', 'Ekip başını seç.'], ['.dip .dug', 'Sonra buraya bas.']], 'ekip'],
    sira: ['Günün sırası', 'O gün hangi binaya önce gidileceğini buradan dizersin. Saatleri uygulama hesaplar.', [['.gunler', 'Önce günü seç.'], ['[data-e=yukari]', 'Binayı öne almak için bu oka bas.'], ['[data-e=kaydet]', 'Bitince buraya bas.']], 'takvim'],
    calisanay: ['Aylık özet', 'Bu kişinin o ay kaç gün geldiği, kaç iş yaptığı ve kaç saat çalıştığı burada.', [['.gecis a', 'Önceki aya bakmak için buraya bas.'], ['[data-e=gonder]', 'Kendisine yollamak için buraya bas.']], 'saat'],
    duzelt: ['Süreyi düzelt', 'Çıkarken kodu okutmayı unuttuysa saati buradan yazarsın. Kimin düzelttiği yazılı kalır.', [['[name=cikis]', 'Çıkış saatini buraya yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'saat'],
    sureler: ['Bina süreleri', 'Her binanın gerçekte ne kadar sürdüğünü gösterir. Uzun sürüyorsa planını uzatmanı önerir.', [['[data-e=uzat]', 'Süreyi uzatmak için buraya bas.']], 'saat'],
    siteler: ['Binalarım', 'Temizlediğin bütün binalar burada. Birinin üstüne basınca günlerini, ücretini ve kayıtlarını görürsün.', [['.ustd[href="#/site/yeni"]', 'Yeni bina eklemek için buraya bas.'], ['a.kart', 'Ayrıntısını görmek istediğin binaya bas.']], 'bina'],
    site: ['Bina', 'Binanın günü, saati, kimin gittiği ve ücreti burada. Neyi değiştireceksen ona bas, yalnız o açılır. Sonra Kaydet’e bas.', [['a[href$="/gun"],.gunler', 'Hangi günler gidileceğini buradan seç.'], ['a[href$="/kim"]', 'Kimin gideceğini buradan değiştir.'], ['a[href$="/gidis"]', 'Aynı gün ikinci kez gidilecekse saatini buradan ekle.'], ['a[href$="/adres"]', 'Binanın adresini buradan yaz. Çalışan da görür, yol tarifi alır.'], ['a[href$="/ucret"],[name=aylik]', 'Aylık ücreti buradan yaz.'], ['a[href^="#/giriscikis"]', 'Kim ne zaman geldi, ne zaman çıktı, burada.'], ['.dip .dug', 'Bitince buraya bas.']], 'bina'],
    giriscikis: ['Giriş çıkışlar', 'Bu binaya kim ne zaman geldi, ne zaman çıktı ve ne kadar kaldı, hepsi burada. En yenisi en üstte durur.', [['a.kart', 'O günün fotoğraflarını görmek için üstüne bas.']], 'saat'],
    sitebilgi: ['Bina bilgileri', 'Kapı şifresi, anahtar ve yöneticinin telefonu burada durur. Çalışan yalnız gideceği gün görür.', [['[data-an=gorsun]', 'Çalışan görmesin istersen buradan kapat.'], ['.dip .dug', 'Bitince buraya bas.']], 'anah'],
    kodlar: ['Kapı kodları', 'Bu kâğıtları yazdırıp binanın girişine as. Çalışan gelince telefonuyla okutur, geldiği saat yazılır.', [['[data-e=yazdir]', 'Yazdırmak için buraya bas.']], 'qr'],
    plan: ['Takvim', 'Yukarıdan bir gün seç, o günün işleri altında çıkar. Her binanın günleri her hafta kendiliğinden düşer.', [['.serit a,.gecis a', 'Bakmak istediğin güne buradan bas.'], ['[data-e=ekleGun],[data-e=ekle]', 'O güne iş eklemek için buraya bas.']], 'takvim'],
    ziyaret: ['Fazladan temizlik', 'Binaya normal günü dışında bir kez daha gidilecekse buradan eklersin. Her hafta tekrar etmez.', [['[name=yer]', 'Hangi bina, seç.'], ['.dip .dug', 'Sonra buraya bas.']], 'takvim'],
    ekis: ['Ek iş', 'Dış cam gibi bir kez yapılacak işi buradan eklersin. İstersen parası borca yazılır.', [['[data-ad=ne]', 'Ne yapılacağını seç.'], ['[name=ucret]', 'Parasını buraya yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'arti'],
    hesap: ['Gelir gider', 'Firmaya gelen, giden ve sana kalan para burada. Apartman ödemeleri kendiliğinden gelir, harcamaları sen yazarsın.', [['a[href$="/gelen"]', 'Para nereden geldi, görmek için buraya bas.'], ['a[href$="/giden"]', 'Para nereye gitti, görmek için buraya bas.'], ['a.dug[href="#/giderekle/gider"]', 'Harcama yazmak için buraya bas.'], ['a.gok', 'Başka aya bakmak için buraya bas.']], 'grafik'],
    giderekle: ['Gider ya da gelir ekle', 'Ne için olduğunu seç, tutarı yaz. Fişin fotoğrafını da ekleyebilirsin. Her ay aynıysa Her ay tekrar et’i aç.', [['[data-ad=tur]', 'Ne için olduğunu seç.'], ['[name=tutar]', 'Ne kadar olduğunu yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'grafik'],
    makbuzlar: ['Makbuz ve fatura', 'Yazdığın makbuzlar ve faturalar burada. Makbuz vergisizdir, yalnız bilgi içindir.', [['a.dug[href="#/makbuzyaz/makbuz"]', 'Vergisiz makbuz yazmak için buraya bas.'], ['a.dug[href="#/makbuzyaz/fatura"]', 'Vergili yazmak için buraya bas.']], 'yaz'],
    makbuzyaz: ['Makbuz yaz', 'Kime olduğunu seç, gerisi kendiliğinden dolar. Tutarı kontrol et ve kaydet.', [['[name=site]', 'Önce binayı seç.'], ['[name=tutar]', 'Tutarı kontrol et.'], ['.dip .dug', 'Sonra buraya bas.']], 'yaz'],
    makbuz: ['Makbuz', 'Kâğıdın hazır. Yazdırabilir ya da WhatsApp’tan yollayabilirsin.', [['[data-e=yazdir]', 'Yazdırmak için buraya bas.'], ['[data-e=gonder]', 'Yollamak için buraya bas.']], 'yaz'],
    rapor: ['Aylık rapor', 'O ay binaya kaç kez geldiğini ve neler yaptığını gösteren bir kâğıt hazırlar. Bina yöneticisine verirsin.', [['[name=site]', 'Binayı seç.'], ['.dip .dug', 'Sonra buraya bas.']], 'not'],
    eksikler: ['Eksik malzemeler', 'Çalışanların istediği malzemeler burada. Yollayınca Gönderdim’e bas, çalışan görür.', [['[data-e=gonderdim]', 'Malzemeyi yollayınca buraya bas.']], 'kutu'],
    bildirim: ['Bildirimler', 'Geciken iş, biten iş, eksik malzeme gibi haberler burada. Hangilerini istediğini aşağıdan seçersin.', [['.bag .an', 'İstemediğin haberi buradan kapat.']], 'zil'],
    profil: ['Firma bilgilerim', 'Firmanın adı, telefonu ve IBAN’ı burada. Hatırlatma mesajında ve makbuzda bunlar yazar.', [['[name=telefon]', 'Telefonunu buraya yaz.'], ['[name=iban]', 'IBAN’ını buraya yaz.'], ['.dip .dug', 'Bitince buraya bas.']], 'kalem'],
    uyelik: ['Üyeliğim', 'Hangi pakette olduğunu ve ne zaman ödeyeceğini gösterir. İstediğin zaman değiştirir ya da iptal edersin.', [['a.dug[href="#/paket"]', 'Paketi değiştirmek için buraya bas.']], 'kart'],
    paket: ['Paketini seç', 'Kaç binan ve kaç çalışanın varsa ona uyan paketi seç. Sonra değiştirebilirsin.', [['[data-ad=paket]', 'Sana uyan pakete bas.'], ['[data-e=devam]', 'Sonra buraya bas.']], 'kart'],
    menu: ['Diğer işler', 'Uygulamadaki bütün sayfalar burada. Ne yapmak istiyorsan onun satırına bas.', [['a.bag[href="#/siteler"]', 'Bina eklemek ya da değiştirmek için buraya bas.'], ['a.bag[href="#/makbuzlar"]', 'Makbuz yazmak için buraya bas.'], ['a.bag[href="#/ayarlar"]', 'Şifre ve çıkış burada.']], 'hepsi'],
    ayarlar: ['Ayarlar', 'Şifreni değiştirebilir, bildirimleri seçebilir, çıkış yapabilirsin.', [['a[href="#/sifre"]', 'Şifreni değiştirmek için buraya bas.'], ['[data-e=cikis]', 'Çıkmak istersen buraya bas.']], 'ayar'],
    sifre: ['Şifremi değiştir', 'Önce şimdiki şifreni, sonra yeni şifreni yaz. Yeni şifreni bir yere not et.', [['.dip .dug', 'Yazınca buraya bas.']], 'kilit'],
    kayitlar: ['Binanın kayıtları', 'Bu binanın ilk günden bugüne bütün ödemeleri, faturaları ve anlaşmaları burada. Hiçbiri silinmez.', [], 'fatura'],
    anlasma: ['Anlaşma', 'Binayla ne kadara, hangi günler için anlaştığın burada. Değiştirince eskisi de yazılı kalır.', [['[data-e=degis]', 'Ücret ya da gün değiştiyse buraya bas.']], 'not'],
    ibanlar: ['IBAN geçmişi', 'Kullandığın bütün IBAN’lar tarihleriyle burada.', [], 'banka'],
    faturalar: ['Binanın faturaları', 'Bu binaya kestiğin faturalar burada. Birinin üstüne basınca belgesi açılır.', [], 'fatura'],
    faturaekle: ['Fatura ekle', 'Kestiğin faturanın numarasını yaz, istersen fotoğrafını ya da dosyasını ekle.', [['[name=no]', 'Fatura numarasını buraya yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'fatura'],
    fatura: ['Fatura', 'Faturanın bilgisi ve belgesi burada. Yanlışsa iptal edersin, kayıt yine durur.', [], 'fatura'],
    gider: ['Gider ya da gelir kaydı', 'Yazdığın tek bir harcama ya da gelir. Yanlışsa geri alırsın, kayıt silinmez.', [], 'grafik'],
    uyelikodeme: ['Üyelik ödemelerin', 'Uygulamaya ödediğin bütün paralar ve faturaları burada.', [], 'fatura'],
    onay: ['Paketi onayla', 'Seçtiğin paketin ücreti burada. Deneme sürümünde para çekilmez.', [['.dip .dug', 'Uygunsa buraya bas.']], 'kart'],
    hazir: ['Üyeliğin hazır', 'Firman açıldı. Şimdi çalışanını ve ilk binanı ekle.', [['a.dug', 'Başlamak için buraya bas.']], 'ok'],
    destek: ['Bize yaz', 'Sorununu yaz, gönder. Cevap aynı sayfada görünür.', [['[name=metin]', 'Sorununu buraya yaz.'], ['.dip .dug', 'Sonra buraya bas.']], 'destek']
  },
  calisan: {
    bugun: ['Ana sayfa', 'Bugün gideceğin binalar burada. En üstte sıradaki binan yazar. Binaya gelince turuncu düğmeye bas.', [['.uyarik .dug', 'Binaya gelince buraya bas.'], ['.ktu[href="#/haftam"]', 'Haftanın planı burada.'], ['.ktu[href="#/eksik"]', 'Malzeme bittiyse buraya bas.'], ['[data-e=gelemem]', 'Bugün gelemeyeceksen buraya bas.']], 'ev'],
    kod: ['Kapı kodu', 'Binanın girişindeki kâğıdı bul. Kamerayı kareye tut, kendisi okur. Okumazsa altındaki 6 sayıyı yaz.', [['[data-e=el]', 'Okumuyorsa buraya bas.'], ['[name=sayi]', 'Kâğıttaki 6 sayıyı buraya yaz.'], ['form .dug', 'Sonra buraya bas.']], 'qr'],
    is: ['İş listesi', 'Bu binada yapılacaklar burada. Birini bitirince üstüne bas, yeşil olur. Hepsi bitince fotoğrafa geç.', [['.isk', 'Bitirdiğin işin üstüne bas.'], ['a.dug[href^="#/kod"]', 'Binaya gelince buraya bas.'], ['a.dug[href^="#/son"]', 'Hepsi bitince buraya bas.']], 'liste'],
    son: ['Fotoğraf ve bitirme', 'Üstte yazan yerin fotoğrafını çek. Eksik malzeme varsa seç. Sonra yeşil düğmeye bas, iş biter.', [['[data-e=istek]', 'Önce buraya bas, istenen yeri çek.'], ['[data-ad=eksikler]', 'Biten malzeme varsa ona bas.'], ['[data-e=bitir]', 'En son buraya bas.']], 'cam'],
    bitti: ['Biten iş', 'Bu iş kaydedildi. Giriş ve çıkış saatin burada yazar.', [['.dip .dug', 'Sıradaki işe geçmek için buraya bas.']], 'ok'],
    haftam: ['Haftam', 'Bu hafta hangi gün nereye gideceğin burada. Gelecek haftaya da bakabilirsin.', [['a.dug[href="#/ayim"]', 'Bu ay kaç saat çalıştığını görmek için buraya bas.'], ['a.dug[href^="#/haftam"]', 'Öteki haftaya bakmak için buraya bas.']], 'takvim'],
    eksik: ['Eksik bildir', 'Malzeme bitince buradan yaz. Önce yeri, sonra ne bittiğini seç. Şirket sahibi hemen görür.', [['[data-ad=yer]', 'Önce yeri seç.'], ['[data-ad=ne]', 'Biten malzemeye bas.'], ['[data-e=bildir]', 'Sonra buraya bas.']], 'kutu'],
    ayim: ['Ayım', 'Bu ay kaç gün geldiğin, kaç iş bitirdiğin ve kaç saat çalıştığın burada.', [['.gecis a', 'Önceki aya bakmak için buraya bas.']], 'saat'],
    sifre: ['Şifremi değiştir', 'Önce şimdiki şifreni, sonra yeni şifreni yaz. Yeni şifreni bir yere not et.', [['.dip .dug', 'Yazınca buraya bas.']], 'kilit'],
    ayarlar: ['Ayarlar', 'Haberleri açıp kapatabilirsin. Çıkış yaparsan girmek için firmandan yeni davet istersin.', [['[data-d=bildirim],[data-an=bildirim]', 'Haber istemiyorsan buradan kapat.'], ['[data-e=cikis]', 'Çıkmak istersen buraya bas.']], 'ayar']
  }
};
/* Nasıl yaparım: kimlik: [başlık, simge, renk, [adımlar], 'düğme', yol] */
const KONU = {
  sahip: {
    para: ['Para geldi, nasıl yazarım?', 'cuz', 'c2', ['Ana sayfada Alacaklarım’a bas.', 'Parayı veren binayı bul.', 'Para geldi’ye bas.', 'Hepsini verdiyse Evet’e bas.', 'Elden mi, hesaba mı verdi, ona bas. Bitti.'], 'Alacaklarımı aç', '#/alacak'],
    calisan: ['Çalışan nasıl eklerim?', 'ekip', 'c3', ['Ana sayfada Çalışanlarım’a bas.', 'Çalışan ekle’ye bas.', 'Adını ve telefonunu yaz.', 'Daveti hazırla’ya bas.', 'Bağlantıyı WhatsApp’tan yolla. Dokununca katılır.'], 'Çalışan ekle', '#/yenicalisan'],
    bina: ['Yeni bina nasıl eklerim?', 'bina', 'c1', ['Ana sayfada Diğer işler’e, sonra Binalarım’a bas.', 'Bina ekle’ye bas.', 'Binanın adını yaz, günleri seç.', 'Kimin gideceğini ve aylık ücreti yaz.', 'Kaydet’e bas. İşler takvime kendiliğinden düşer.'], 'Bina ekle', '#/site/yeni'],
    makbuz: ['Makbuz nasıl yazarım?', 'yaz', 'c5', ['Diğer işler’den Makbuz ve fatura’ya gir.', 'Makbuz yaz, vergisiz’e bas.', 'Binayı seç, tutarı kontrol et.', 'Kaydet ve göster’e bas.', 'Yazdır ya da WhatsApp’tan gönder.'], 'Makbuz yaz', '#/makbuzyaz/makbuz'],
    gider: ['Harcamayı nasıl yazarım?', 'grafik', 'c4', ['Ana sayfada Gelir gider’e bas.', 'Gider ekle’ye bas.', 'Ne için olduğunu seç: malzeme, maaş, yakıt.', 'Tutarı yaz, Kaydet’e bas.'], 'Gider ekle', '#/giderekle/gider'],
    gelemez: ['Çalışan bugün gelmedi, ne yapayım?', 'degis', 'c2', ['Çalışanlarım sayfasını aç.', 'Gelmeyenin altında Gelemiyor’a bas.', 'Kaç gün gelmeyeceğini seç.', 'Uygulama boş olanı önerir. İşleri ver’e bas.'], 'Çalışanlarımı aç', '#/ekip'],
    ayrildi: ['Çalışan işten ayrıldı, ne yapayım?', 'cikis', 'c3', ['Çalışanlarım’da o kişinin adına bas.', 'En altta İşten ayrıldı’ya bas.', 'Girişi hemen kapanır, eski kayıtları durur.', 'Ondan kalan işleri başkasına ver.', 'Bildiği kapı şifrelerini değiştir.'], 'Çalışanlarımı aç', '#/ekip'],
    onay: ['Biten işi nasıl kontrol ederim?', 'cam', 'c1', ['Ana sayfada İşler’e bas.', 'İşe bak, onayla yazan yere, sonra İncele’ye bas.', 'Fotoğraflara ve saate bak.', 'İyiyse Onayla’ya, değilse Tekrar bakılsın’a bas.'], 'İşleri aç', '#/isler'],
    kapi: ['Kapı kodunu nasıl asarım?', 'qr', 'c5', ['Binalarım’da binaya bas.', 'Kapı kodları’na, sonra Yazdır’a bas.', 'Kâğıdı binanın girişine as.', 'Çalışan gelince telefonuyla okutur.'], 'Binalarımı aç', '#/siteler'],
    rapor: ['Yöneticiye rapor nasıl veririm?', 'not', 'c4', ['Diğer işler’den Aylık rapor’a gir.', 'Binayı ve ayı seç.', 'Raporu hazırla’ya bas.', 'Yazdır ya da gönder.'], 'Rapor hazırla', '#/rapor']
  },
  calisan: {
    kod: ['Kapıdaki kodu nasıl okuturum?', 'qr', 'c1', ['Binaya gelince Geldim, kodu okut’a bas.', 'Kamerayı girişteki kâğıda tut.', 'Kare kodu çerçevenin içine getir, kendisi okur.', 'Okumazsa kâğıttaki 6 sayıyı yaz.'], 'Ana sayfaya git', '#/bugun'],
    foto: ['Fotoğrafı nasıl çekerim?', 'cam', 'c3', ['İş listesinde Fotoğrafa geç’e bas.', 'Üstte hangi yerin istendiği yazar, ona bas.', 'Beyaz yuvarlağa basıp çek.', 'İnsanları çekme.'], 'Ana sayfaya git', '#/bugun'],
    bitir: ['İşi nasıl bitiririm?', 'ok', 'c4', ['Yaptığın işlerin üstüne bas, yeşil olsun.', 'Fotoğrafı çek.', 'Eksik malzeme varsa seç.', 'Bitirdim’e bas. Çıkışın yazılır.'], 'Ana sayfaya git', '#/bugun'],
    eksik: ['Malzeme bitti, nasıl haber veririm?', 'kutu', 'c2', ['Ana sayfada Eksik bildir’e bas.', 'Hangi binada olduğunu seç.', 'Ne bittiyse ona bas.', 'Bildir’e bas.'], 'Eksik bildir', '#/eksik'],
    gelemem: ['Bugün gelemiyorum, ne yapayım?', 'takvim', 'c5', ['Ana sayfada en altta Bugün gelemiyorum’a bas.', 'Sebebini seç ya da yaz.', 'Haber ver’e bas. Şirket sahibi işlerini başkasına verir.'], 'Ana sayfaya git', '#/bugun'],
    ekip: ['Ekiple çalışırken ne yapayım?', 'ekip', 'c3', ['Herkes kapıdaki kodu kendi telefonundan okutur.', 'Liste ortaktır. Yapacağın işte Ben yaparım’a bas.', 'Erken çıkarsan Ben çıktım’a bas.', 'İşi ekip başı bitirir.'], 'Ana sayfaya git', '#/bugun'],
    internet: ['İnternet yoksa ne olur?', 'kopuk', 'c1', ['Çalışmaya devam et.', 'İşaretlediklerin ve fotoğrafların telefonda durur.', 'Uygulamayı silme, hiçbir şey kaybolmaz.'], 'Ana sayfaya git', '#/bugun'],
    telefon: ['Telefonum değişti, nasıl girerim?', 'cep', 'c5', ['Şirket sahibine söyle.', 'Sana yeni davet bağlantısı yollar.', 'Yeni telefonunda bağlantıya dokun.', 'Eski kayıtların aynen gelir.'], 'Ana sayfaya git', '#/bugun']
  }
};

/* ---------- sesli anlatım: telefonun kendi sesi ---------- */
const Ses = {
  var: 'speechSynthesis' in self && 'SpeechSynthesisUtterance' in self, sira: 0,
  sus() { this.sira++; if (this.var) speechSynthesis.cancel(); document.querySelectorAll('[data-e=ses] span:last-child').forEach(x => { x.textContent = 'Sesli anlat'; }); },
  anlat(metin, dugme) {
    if (dugme.dataset.konusuyor) { delete dugme.dataset.konusuyor; this.sus(); return; }
    const S = speechSynthesis.getVoices(), tr = S.find(s => /^tr/i.test(s.lang)); if (S.length && !tr) throw new Hata('Bu telefonda Türkçe ses yok. Yazılı anlatımı oku.');
    this.sus(); const no = this.sira, u = new SpeechSynthesisUtterance(metin); u.lang = 'tr-TR'; u.rate = .92; if (tr) u.voice = tr;
    u.onend = u.onerror = () => { delete dugme.dataset.konusuyor; if (no === this.sira) dugme.querySelector('span:last-child').textContent = 'Sesli anlat'; };
    dugme.dataset.konusuyor = 1; dugme.querySelector('span:last-child').textContent = 'Sesi durdur'; speechSynthesis.speak(u);
  }
};

/* ---------- video yeri ---------- */
const videoYeri = (kim, ad, simge) => VIDEO[kim] ? h`<div class="vid"><video controls playsinline preload="metadata" src="${VIDEO[kim].yol}">${VIDEO[kim].yazi && h`<track kind="captions" srclang="tr" label="Türkçe" src="${VIDEO[kim].yazi}" default>`}</video></div>`
  : h`<button type="button" class="vid" data-e="video" aria-label="${ad}, video yakında"><span class="vs">${ic(simge, 230)}</span><span class="vo">Video yakında</span><span class="vd">${ic('oynat', 42)}</span><span class="va">${ad}<small>${ic('ses', 21)}Konuşarak ve yazıyla anlatır</small></span></button>`;

/* ---------- yardım içeriği: hem pencerede hem kendi sayfasında ---------- */
const yardimIci = (yer, konu) => {
  const rol = ben.rol, K = KONU[rol], ses = Ses.var && dug('Sesli anlat', 'ses', { c: 'bos kisa', ic: 'ses' });
  if (konu) { const [ad, i, c, adim, d, yol] = K[konu]; return h`<div class="sat"><span class="si ${c}">${ic(i, 34)}</span><h2 class="ad bb" tabindex="-1">${ad}</h2></div><div class="kart" style="display:grid;gap:17px">${adim.map((x, n) => h`<div class="adim"><b>${n + 1}</b><span>${x}</span></div>`)}</div>${ses}${videoYeri(`${rol}-${konu}`, ad, i)}${dugY(d, yol, { ic: 'ileri' })}`; }
  const S = SAYFA_YARDIM[rol][yer];
  return h`${S && h`<section class="kart" style="display:grid;gap:14px"><div class="sat"><span class="si c1">${ic(S[3], 34)}</span><div><div class="alt">Şu an buradasın</div><h2 class="ad bb">${S[0]}</h2></div></div><p class="met">${S[1]}</p>${S[2].length > 0 && dug('Bana göster', 'goster', { ic: 'goster' })}${ses}</section>${videoYeri(`${rol}-${yer}`, `${S[0]}: nasıl kullanılır?`, S[3])}`}
<div><h2 class="basb bol">Nasıl yaparım?</h2><div class="kart cz">${Object.entries(K).map(([k, [ad, i, c]]) => h`<button type="button" class="bag" data-e="konu" data-id="${k}"><span class="si kc ${c}">${ic(i, 28)}</span><span>${ad}</span><span class="ok2">${ic('ileri', 24)}</span></button>`)}</div></div>
${rol === 'sahip' ? dugY('Bize yaz', '#/destek', { c: 'bos', ic: 'destek' }) : ben.firmaTel && h`<a class="dug bos" href="${araY(ben.firmaTel)}">${ic('tel', 28)}<span>Şirketini ara</span></a>`}`;
};
const yardimSoz = (yer, konu) => { const S = SAYFA_YARDIM[ben.rol][yer]; return konu ? [KONU[ben.rol][konu][0], ...KONU[ben.rol][konu][3]].join(' ') : S ? `${S[0]}. ${S[1]}` : ''; };

/* her sayfanın altındaki düğme: sayfa arkada aynen durur, yazdıkların kaybolmaz */
function yardimAc() {
  Ses.sus(); if (document.querySelector('.gosteri')) return;
  const yer = parcala()[0] || 'bugun'; let konu = '', p = null;
  const ust2 = () => h`<header class="ust gerili">${konu ? h`<button type="button" class="geri" data-e="don">${ic('geri', 26)}Geri</button>` : h`<button type="button" class="geri" data-e="kapat">${ic('carpi', 24)}Kapat</button>`}<div class="basl"><h1 tabindex="-1">Yardım</h1></div></header><div class="govde yrd">${yardimIci(yer, konu)}</div>`;
  const ciz2 = k => { konu = k; Ses.sus(); const d = [...document.querySelectorAll('dialog.yardims')].pop(); haberiKurtar(d); d.innerHTML = cev(ust2()); d.scrollTop = 0; d.querySelector('h1').focus({ preventScroll: true }); };
  p = pencere(ust2(), { konu: el => { ciz2(el.dataset.id); }, don: () => { ciz2(''); }, ses: el => { Ses.anlat(yardimSoz(yer, konu), el); }, video: () => { haber('Bu video hazırlanıyor. Şimdilik yazılı anlatımı oku.'); }, goster: () => 'goster' }, 'yardims');
  document.querySelector('dialog.yardims h1')?.focus({ preventScroll: true });
  p.then(s => { Ses.sus(); if (s === 'goster') banaGoster(SAYFA_YARDIM[ben.rol][yer]?.[2] || []); });
}
document.addEventListener('click', o => { if (o.target.closest('[data-yardim]')) yardimAc(); });
addEventListener('hashchange', () => Ses.sus());

/* Yardımın kendi adresi (Ayarlar'dan, eski bağlantılardan, paketsiz firmadan) */
const yardimSayfa = async (konu = '') => {
  if (!KONU[ben.rol][konu]) konu = '';
  return { baslik: 'Yardım', birak: () => Ses.sus(), html: h`${ust({ ad: 'Yardım', geri: konu ? '#/yardim' : ben.paketsiz ? '#/paket' : '#/bugun' })}<div class="govde dar yrd">${yardimIci('', konu)}</div>`, eylem: { konu: el => { git(`#/yardim/${el.dataset.id}`); }, ses: el => { Ses.anlat(yardimSoz('', konu), el); }, video: () => { haber('Bu video hazırlanıyor. Şimdilik yazılı anlatımı oku.'); } } };
};
SAYFA.sahip.yardim = SAYFA.calisan.yardim = yardimSayfa;

/* ---------- bana göster: basılacak yeri aydınlatır, adım adım ---------- */
function banaGoster(adimlar) {
  const gor = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', bul = s => [...kok.querySelectorAll(s)].find(gor);
  const L = adimlar.filter(([s]) => bul(s)); if (!L.length) { haber('Bu sayfada basman gereken bir yer yok.'); return; }
  let n = 0, el = null; const d = document.createElement('div'); d.className = 'gosteri'; d.innerHTML = '<div class="gperde"></div><div class="ghalka"></div><div class="gbalon" role="dialog" aria-label="Bana göster"></div>'; document.body.append(d);
  const [perde, halka2, balon] = d.children, bitir = () => { d.remove(); removeEventListener('scroll', yer); removeEventListener('resize', yer); removeEventListener('hashchange', bitir); removeEventListener('keydown', tus); document.removeEventListener('click', bas, true); };
  const yer = () => {
    if (!el.isConnected) { el = bul(L[n][0]); if (!el) { bitir(); return; } }
    const r = el.getBoundingClientRect(), p = 7, W = innerWidth, H = innerHeight, x0 = Math.max(4, r.left - p), x1 = Math.min(W - 4, r.right + p), y0 = Math.max(4, r.top - p), y1 = Math.min(H - 4, r.bottom + p);
    Object.assign(halka2.style, { left: `${x0}px`, top: `${y0}px`, width: `${x1 - x0}px`, height: `${Math.max(0, y1 - y0)}px` });
    perde.style.clipPath = `path(evenodd,"M0 0H${W}V${H}H0ZM${x0} ${y0}V${y1}H${x1}V${y0}Z")`; // ortası delik: oraya gerçekten basılır
    const b = balon.offsetHeight, alta = H - y1 - 18 >= b || H - y1 > y0; balon.style.top = `${Math.max(10, Math.min(H - b - 10, alta ? y1 + 18 : y0 - b - 18))}px`;
  };
  const goster = () => {
    el = bul(L[n][0]); if (!el) { bitir(); return; } el.scrollIntoView({ block: 'center' });
    balon.innerHTML = h`${L.length > 1 && h`<div class="alt">${n + 1} / ${L.length}</div>`}<p>${L[n][1]}</p><div class="sat">${n < L.length - 1 ? h`<button type="button" class="dug bos kisa" data-g2="bitir">Bitir</button><button type="button" class="dug kisa" data-g2="ileri">Sonraki</button>` : h`<button type="button" class="dug kisa" data-g2="bitir">Anladım</button>`}</div>`.s;
    yer(); balon.querySelector('.dug:last-child').focus({ preventScroll: true });
  };
  const bas = o => { const g = o.target.closest('[data-g2]'); if (g) { o.stopPropagation(); if (g.dataset.g2 === 'ileri') { n++; goster(); } else bitir(); } else if (el?.contains(o.target)) bitir(); };
  const tus = o => { if (o.key === 'Escape') bitir(); };
  addEventListener('scroll', yer, { passive: true }); addEventListener('resize', yer); addEventListener('hashchange', bitir); addEventListener('keydown', tus); document.addEventListener('click', bas, true); goster();
}
/* yardımdaki düğme zaten açık olan sayfaya gidiyorsa pencere kapanır */
document.addEventListener('click', o => { const a = o.target.closest('dialog.yardims a[href^="#"]'); if (a && a.getAttribute('href') === location.hash) a.closest('dialog').kapat(); });
