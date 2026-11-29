// Фото продуктов для таблицы цен (Wikimedia Commons, свободные лицензии, уменьшены до 400 px).
// Привязка — по английскому названию продукта (name_en из справочника). У новых продуктов,
// добавленных админом, фото нет — в таблице просто не будет картинки.
import type { PhotoCredit } from '@/lib/photo-credits';

type ProductPhoto = { src: string } & PhotoCredit;

const CC0 = 'https://creativecommons.org/publicdomain/zero/1.0';
const BY4 = 'https://creativecommons.org/licenses/by/4.0';
const BYSA4 = 'https://creativecommons.org/licenses/by-sa/4.0';
const C = 'https://commons.wikimedia.org/wiki/File:';

export const PRODUCT_PHOTOS: Record<string, ProductPhoto> = {
  onion: { src: '/products/onion.jpg', author: 'Pascal Kings', license: 'CC BY 4.0', licenseUrl: BY4, source: `${C}Harvested_vegetables(Onions).jpg` },
  potato: { src: '/products/potato.jpg', author: 'Scott Bauer, USDA ARS', license: 'Public domain', licenseUrl: null, source: `${C}Patates.jpg` },
  carrot: { src: '/products/carrot.jpg', author: 'Hajia Hijjah', license: 'CC BY-SA 4.0', licenseUrl: BYSA4, source: `${C}Harvested_carrot.jpg` },
  tomato: { src: '/products/tomato.jpg', author: 'Glenda Green', license: 'CC0', licenseUrl: CC0, source: `${C}Ripe_Red_Tomatoes.jpg` },
  apples: { src: '/products/apples.jpg', author: 'George Chernilevsky', license: 'Public domain', licenseUrl: null, source: `${C}Apples_in_basket_2018_G1.jpg` },
  'dried apricots': { src: '/products/apricots.jpg', author: 'Fumikas Sagisavas', license: 'CC0', licenseUrl: CC0, source: `${C}Turkey_dried_apricots.jpg` },
  flour: { src: '/products/flour.jpg', author: 'Uthman salma', license: 'CC0', licenseUrl: CC0, source: `${C}A_Bag_of_Wheat_Flour.jpg` },
  beef: { src: '/products/beef.jpg', author: 'Wilfredor', license: 'CC0', licenseUrl: CC0, source: `${C}Trays_of_beef_in_the_butcher%27s_counter_of_a_Carrefour,_S%C3%A3o_Paulo.jpg` },
  grapes: { src: '/products/grapes.jpg', author: 'Ian Schneider', license: 'CC0', licenseUrl: CC0, source: `${C}A_bunch_of_grapes_on_a_vine.jpg` },
  pomegranate: { src: '/products/pomegranate.jpg', author: 'Ivar Leidus', license: 'CC BY-SA 4.0', licenseUrl: BYSA4, source: `${C}Pomegranate_fruit_-_whole_and_piece_with_arils.jpg` },
  cucumbers: { src: '/products/cucumbers.jpg', author: 'Pascal Kings', license: 'CC BY 4.0', licenseUrl: BY4, source: `${C}Harvested_vegetables(Cucumbers).jpg` },
  wheat: { src: '/products/wheat.jpg', author: 'Jazzmaster1997', license: 'CC BY 4.0', licenseUrl: BY4, source: `${C}Ripe_wheat_ears.jpg` },
};

export function productPhoto(nameEn: string | null | undefined): ProductPhoto | null {
  return PRODUCT_PHOTOS[(nameEn ?? '').trim().toLowerCase()] ?? null;
}
