-- Рынки по всей стране: у рынка теперь есть город/район (регион — по району, см. lib/districts.ts)
-- и кишлак/джамоат или название базара (locality). Репортёр может добавить базар своего кишлака сам.
ALTER TABLE markets
  ADD COLUMN district text,
  ADD COLUMN locality text NOT NULL DEFAULT '';

UPDATE markets SET district = 'khujand' WHERE name_ru = 'Худжанд' AND district IS NULL;
UPDATE markets SET district = 'istaravshan' WHERE name_ru = 'Истаравшан' AND district IS NULL;
UPDATE markets SET district = 'isfara' WHERE name_ru = 'Исфара' AND district IS NULL;

CREATE INDEX markets_district_idx ON markets (district);

-- Базары городов и районных центров. Новые цены по ним вводят репортёры; в таблицах цен
-- показываются только рынки, по которым есть данные. На чистой базе здесь же создаются
-- и три первых рынка (сид пропускает рынки, если они уже есть).
INSERT INTO markets (name_tj, name_ru, name_en, district, locality, sort_order)
SELECT v.name_tj, v.name_ru, v.name_en, v.district, v.locality, v.sort_order
FROM (VALUES
  -- Согд
  ('Хуҷанд', 'Худжанд', 'Khujand', 'khujand', '', 1),
  ('Истаравшан', 'Истаравшан', 'Istaravshan', 'istaravshan', '', 2),
  ('Исфара', 'Исфара', 'Isfara', 'isfara', '', 3),
  ('Конибодом', 'Канибадам', 'Konibodom', 'konibodom', '', 10),
  ('Панҷакент', 'Пенджикент', 'Panjakent', 'panjakent', '', 11),
  ('Бӯстон', 'Бустон', 'Buston', 'buston', '', 12),
  ('Гулистон', 'Гулистон', 'Guliston', 'guliston', '', 13),
  ('Истиқлол', 'Истиклол', 'Istiqlol', 'istiqlol', '', 14),
  ('Ғафуров', 'Гафуров', 'Ghafurov', 'b-gafurov', 'шаҳраки Ғафуров', 15),
  ('Нов', 'Нау', 'Nov', 'spitamen', 'шаҳраки Нов', 16),
  ('Шайдон', 'Шайдан', 'Shaydon', 'asht', 'шаҳраки Шайдон', 17),
  ('Зафаробод', 'Зафарабад', 'Zafarobod', 'zafarobod', '', 18),
  ('Ғончӣ', 'Ганчи', 'Ghonchi', 'ghonchi', '', 19),
  ('Шаҳристон', 'Шахристан', 'Shahriston', 'shahriston', '', 20),
  ('Айнӣ', 'Айни', 'Ayni', 'ayni', '', 21),
  -- Хатлон
  ('Бохтар', 'Бохтар', 'Bokhtar', 'bokhtar', '', 30),
  ('Кӯлоб', 'Куляб', 'Kulob', 'kulob', '', 31),
  ('Норак', 'Нурек', 'Norak', 'norak', '', 32),
  ('Вахш', 'Вахш', 'Vakhsh', 'vakhsh', '', 33),
  ('Данғара', 'Дангара', 'Danghara', 'danghara', '', 34),
  ('Восеъ', 'Восе', 'Vose', 'vose', '', 35),
  ('Фархор', 'Фархор', 'Farkhor', 'farkhor', '', 36),
  ('Панҷ', 'Пяндж', 'Panj', 'panj', '', 37),
  -- Районы республиканского подчинения
  ('Ваҳдат', 'Вахдат', 'Vahdat', 'vahdat', '', 50),
  ('Ҳисор', 'Гиссар', 'Hisor', 'hisor', '', 51),
  ('Турсунзода', 'Турсунзаде', 'Tursunzoda', 'tursunzoda', '', 52),
  ('Сомониён', 'Сомониён', 'Somoniyon', 'rudaki', 'шаҳраки Сомониён', 53),
  ('Файзобод', 'Файзабад', 'Fayzobod', 'fayzobod', '', 54),
  ('Ғарм', 'Гарм', 'Gharm', 'rasht', 'шаҳраки Ғарм', 55),
  -- Душанбе
  ('Душанбе — Меҳргон', 'Душанбе — Мехргон', 'Dushanbe — Mehrgon', 'dushanbe', 'бозори Меҳргон', 60),
  ('Душанбе — Корвон', 'Душанбе — Корвон', 'Dushanbe — Korvon', 'dushanbe', 'бозори Корвон', 61),
  ('Душанбе — Шоҳмансур', 'Душанбе — Шохмансур', 'Dushanbe — Shohmansur', 'dushanbe', 'бозори Шоҳмансур', 62),
  -- ГБАО
  ('Хоруғ', 'Хорог', 'Khorugh', 'khorugh', '', 70),
  ('Мурғоб', 'Мургаб', 'Murghob', 'murghob', '', 71),
  ('Ишкошим', 'Ишкашим', 'Ishkoshim', 'ishkoshim', '', 72)
) AS v(name_tj, name_ru, name_en, district, locality, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM markets m WHERE m.name_ru = v.name_ru);
