import { COLOR_FAMILIES, type ColorFamily } from './config';

/** A color family as it exists in the catalog right now: how many lenses it has and a real photo of one. */
export type ColorStat = { name: ColorFamily; count: number; image: string };

type Lens = { color: string; image: string; bestSeller?: boolean };

/** Color families that actually have lenses, in the usual order, each with a count and a cover photo
 *  (a best seller of that color when there is one). Families with no lenses are left out. */
export function colorStats(products: Lens[]): ColorStat[] {
  return COLOR_FAMILIES.map((name) => {
    const list = products.filter((p) => p.color === name);
    const cover = list.find((p) => p.bestSeller && p.image) ?? list.find((p) => p.image);
    return { name, count: list.length, image: cover?.image ?? '' };
  }).filter((c) => c.count > 0);
}
