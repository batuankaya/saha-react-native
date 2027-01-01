/** Bitiş ekranları — sema.md Bölüm 6. Dart `model/son.dart`. */

import { kosulAyristir, type HamKosul, type Kosul } from './tipler';

/** `sonlar.json` içindeki ham tetikleyici. */
export type HamTetik = { bar?: string; yon?: string; yas?: number; olay?: string };

/** `sonlar.json` içindeki ham bitiş kaydı. */
export type HamSon = {
  id: string;
  tip?: string;
  tetik?: HamTetik;
  kosul?: HamKosul;
  baslik?: string;
  metin?: string;
  oncelik?: number;
};

/** Bir bitişi neyin tetiklediği: bar sınırı, yaş ya da olay. */
export interface Tetik {
  bar?: string;
  /** "alt" | "ust" */
  yon?: string;
  yas?: number;
  olay?: string;
}

/** Ayrıştırılmış bitiş (son) modeli. */
export interface Son {
  id: string;
  /** "erken" | "emeklilik" */
  tip: string;
  tetik: Tetik;
  kosul: Kosul;
  /** `kosul` içinde gelen ama Kosul şemasına ait olmayan üst yaş sınırı. */
  yasMax: number | null;
  baslik: string;
  metin: string;
  oncelik: number;
}

/** Ham JSON kaydını `Son` modeline çevirir; eksik alanlara varsayılan verir. */
export function sonAyristir(j: HamSon): Son {
  const t = j.tetik ?? {};
  return {
    id: j.id,
    tip: j.tip ?? 'erken',
    tetik: { bar: t.bar, yon: t.yon, yas: t.yas, olay: t.olay },
    kosul: kosulAyristir(j.kosul),
    yasMax: j.kosul?.yas_max ?? null,
    baslik: j.baslik ?? '',
    metin: j.metin ?? '',
    oncelik: Math.trunc(j.oncelik ?? 0),
  };
}
