// Deno için mobil motorun aynı kaynaklarını ve oyun verilerini paketle.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import ts from 'typescript';

// Üretilen .mjs dosyalarının yazılacağı klasör.
const hedef = 'supabase/functions/kariyer-kaydet/uretilen';
mkdirSync(hedef, { recursive: true });
// Paketlenecek TS modülleri; döngü sırasında bulunan motor bağımlılıkları da bu kümeye eklenir.
const dosyalar = new Set(['motor/dogrula', 'api/esleme']);
for (const dosya of dosyalar) {
  const kaynak = readFileSync('src/' + dosya + '.ts', 'utf8');
  // Yalnız tipleri silip ES modülü JavaScript'ine çevirir.
  const { outputText } = ts.transpileModule(kaynak, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  });
  // Göreli importları .mjs uzantılı yap (Deno uzantı ister) ve içe aktarılan modülü de sıraya al.
  const js = outputText.replace(/from '\.\/([a-z]+)'/g, (_, ad) => {
    dosyalar.add('motor/' + ad);
    return "from './" + ad + ".mjs'";
  });
  writeFileSync(hedef + '/' + dosya.split('/')[1] + '.mjs', js);
}
// Oyun içeriğini (kartlar, sonlar, İngilizce çeviri) JSON'dan okuyup tek bir veri.mjs modülüne göm.
const oku = ad => JSON.parse(readFileSync('assets/veri/' + ad + '.json', 'utf8'));
const veri = { kartlar: oku('kartlar'), baslangic: oku('baslangic'), sonlar: oku('sonlar'),
  basarimlar: oku('basarimlar'), karakterler: {}, mekanlar: {} };
const en = { diger: oku('ceviri/en/diger'), kartlar: oku('ceviri/en/kartlar') };
writeFileSync(hedef + '/veri.mjs', 'export const ham = ' + JSON.stringify(veri) +
  ';\nexport const ceviri = ' + JSON.stringify(en) + ';\n');
