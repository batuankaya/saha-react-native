// Yerel deneme. Gerçek ağ veya kullanıcı bilgisi kullanılmaz.
import assert from 'node:assert/strict';
import { Oyun } from './functions/kariyer-kaydet/uretilen/oyun.mjs';
import { veriKur } from './functions/kariyer-kaydet/uretilen/yukleyici.mjs';
import { ham } from './functions/kariyer-kaydet/uretilen/veri.mjs';

// istek: sunucunun Deno.serve'e verdiği işleyici; satir: veritabanına yazılmak istenen satır.
let istek;
let satir;
// Deno ortamını ve fetch'i taklit et: gerçek Supabase yerine bellekte yanıt üretilir.
globalThis.Deno = { env: { get: () => 'test' }, serve: fn => { istek = fn; } };
globalThis.fetch = async (url, options) => {
  if (url === 'test/auth/v1/user') {
    return options.headers.authorization === 'Bearer test' ? Response.json({ id: 'ali' }) : new Response(null, { status: 401 });
  }
  assert.equal(url, 'test/rest/v1/kariyerler');
  satir = JSON.parse(options.body);
  return new Response(null, { status: 201 });
};
// Sunucu yüklenince işleyicisini yukarıdaki sahte Deno.serve'e kaydeder.
await import('./functions/kariyer-kaydet/sunucu.mjs');
// Sunucuya sahte POST isteği gönderen yardımcı.
const gonder = (body, authorization = 'Bearer test') => istek(new Request('https://example.invalid', {
  method: 'POST', headers: { authorization }, body: JSON.stringify(body),
}));
// Hatalı istekler reddedilmeli: geçersiz oturum (401), eksik veri (400), çok büyük gövde (413).
assert.equal((await gonder({}, 'Bearer bad')).status, 401);
assert.equal((await gonder({})).status, 400);
assert.equal((await gonder('x'.repeat(8193))).status, 413);
assert.equal(satir, undefined);
// Aynı tohumla yerelde bir oyun oynayıp hamleleri biriktir.
const veri = veriKur('tr', ham);
const oyun = Oyun.yeni(veri, 42);
const hamleler = [];
while (!oyun.bitis && hamleler.length < 100) {
  oyun.oyna(oyun.sonrakiKart(), 'sag');
  hamleler.push({ yon: 'sag' });
}
// Araya uydurma kart_sayisi ve kullanici_id koy: sunucu bunlara güvenmemeli.
const istekVerisi = { oyuncuAdi: 'Arda', tohum: 42, hamleler, gunluk: false, kart_sayisi: 999, kullanici_id: 'veli' };
assert.equal((await gonder(istekVerisi)).status, 200);
assert.equal(satir.kullanici_id, 'ali');
assert.equal(satir.kart_sayisi, hamleler.length);
assert.equal(satir.dogrulandi, true);
console.log('Kariyer doğrulama kontrolleri geçti.');
