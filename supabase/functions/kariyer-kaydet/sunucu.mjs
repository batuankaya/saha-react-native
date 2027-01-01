// "kariyer-kaydet" Edge Function: kullanıcıyı doğrular, hamleleri motorda yeniden oynatır
// ve sonucu kariyerler tablosuna kendisi yazar (istemcinin gönderdiği skora güvenilmez).
import { dogrula } from './uretilen/dogrula.mjs';
import { veriKur } from './uretilen/yukleyici.mjs';
import { girdidenSatira } from './uretilen/esleme.mjs';
import { ham, ceviri } from './uretilen/veri.mjs';

// Oyun içeriği iki dil için bir kez hazırlanır; her istekte yeniden kurulmaz.
const veri = { tr: veriKur('tr', ham), en: veriKur('en', ham, ceviri) };
const { env, serve } = globalThis.Deno;
const url = env.get('SUPABASE_URL');
const servis = env.get('SUPABASE_SERVICE_ROLE_KEY');
// Tarayıcıdan (web sürümü) çağrılabilmesi için CORS başlıkları.
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
};
// Yalnız başarılı/başarısız bilgisi ve HTTP durum kodu döner.
const yanit = status => Response.json({ ok: status === 200 }, { status, headers: cors });

// İstek işleyicisi: yöntem kontrolü -> oturum doğrulama -> oyun doğrulama -> kayıt.
serve(async req => {
  if (req.method === 'OPTIONS') return yanit(200);
  if (req.method !== 'POST') return yanit(405);
  const authorization = req.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return yanit(401);
  try {
    // Jetonu Supabase Auth'a sorarak kullanıcıyı öğren.
    const auth = await fetch(url + '/auth/v1/user', {
      headers: { apikey: env.get('SUPABASE_ANON_KEY'), authorization },
    });
    if (!auth.ok) return yanit(401);
    const user = await auth.json();
    if (!user.id || user.is_anonymous) return yanit(403);
    let govde = '';
    let satir;
    try {
      // Gövde parça parça okunur; 8192 karakteri aşarsa erken kesilir.
      for await (const parca of req.body.pipeThrough(new TextDecoderStream())) {
        govde += parca;
        if (govde.length > 8192) return yanit(413);
      }
      const oyun = JSON.parse(govde);
      // Motor hamleleri yeniden oynatır; geçersiz veri hata fırlatır ve 400 döner.
      const sonuc = dogrula(oyun.dil === 'en' ? veri.en : veri.tr, oyun);
      satir = girdidenSatira(sonuc);
    } catch {
      return yanit(400);
    }
    // Ekleme servis anahtarıyla yapılır; kullanıcı kimliği istemciden değil doğrulanan oturumdan alınır.
    const kayit = await fetch(url + '/rest/v1/kariyerler', {
      method: 'POST',
      headers: { apikey: servis, authorization: 'Bearer ' + servis, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...satir, kullanici_id: user.id, dogrulandi: true }),
    });
    if (kayit.ok) return yanit(200);
    const hata = await kayit.json();
    // P0001: veritabanındaki kota tetikleyicisinin hatası (çok sık kayıt).
    return yanit(hata.code === 'P0001' ? 429 : 500);
  } catch {
    return yanit(503);
  }
});
