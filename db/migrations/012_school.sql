-- «Мактаби деҳқон» — школа для начинающих дехкан: курсы → уроки → короткий тест, прогресс ученика.
-- Тексты на трёх языках; админ правит их в /admin/school. Начальные уроки кладёт npm run db:seed.

CREATE TABLE courses (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug        text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]{2,40}$'),
  icon        text NOT NULL DEFAULT 'sprout',
  sort_order  integer NOT NULL DEFAULT 0,
  published   boolean NOT NULL DEFAULT true,
  title_tj    text NOT NULL CHECK (length(title_tj) BETWEEN 1 AND 120),
  title_ru    text NOT NULL CHECK (length(title_ru) BETWEEN 1 AND 120),
  title_en    text NOT NULL CHECK (length(title_en) BETWEEN 1 AND 120),
  summary_tj  text NOT NULL DEFAULT '' CHECK (length(summary_tj) <= 400),
  summary_ru  text NOT NULL DEFAULT '' CHECK (length(summary_ru) <= 400),
  summary_en  text NOT NULL DEFAULT '' CHECK (length(summary_en) <= 400),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE lessons (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  course_id   integer NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  slug        text NOT NULL CHECK (slug ~ '^[a-z0-9-]{2,40}$'),
  sort_order  integer NOT NULL DEFAULT 0,
  minutes     smallint NOT NULL DEFAULT 5 CHECK (minutes BETWEEN 1 AND 120),
  published   boolean NOT NULL DEFAULT true,
  -- Ссылка «Попробовать в AgroYor» (внутренний путь, например /equipment?work=irrigation)
  action_href text NOT NULL DEFAULT '' CHECK (action_href = '' OR action_href ~ '^/[^/]'),
  title_tj    text NOT NULL CHECK (length(title_tj) BETWEEN 1 AND 160),
  title_ru    text NOT NULL CHECK (length(title_ru) BETWEEN 1 AND 160),
  title_en    text NOT NULL CHECK (length(title_en) BETWEEN 1 AND 160),
  -- Текст урока: абзацы через пустую строку, строки «- …» — список
  body_tj     text NOT NULL DEFAULT '' CHECK (length(body_tj) <= 8000),
  body_ru     text NOT NULL DEFAULT '' CHECK (length(body_ru) <= 8000),
  body_en     text NOT NULL DEFAULT '' CHECK (length(body_en) <= 8000),
  -- «Из опыта»: короткий практический совет
  tip_tj      text NOT NULL DEFAULT '' CHECK (length(tip_tj) <= 600),
  tip_ru      text NOT NULL DEFAULT '' CHECK (length(tip_ru) <= 600),
  tip_en      text NOT NULL DEFAULT '' CHECK (length(tip_en) <= 600),
  UNIQUE (course_id, slug)
);

CREATE TABLE quiz_questions (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lesson_id   integer NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  sort_order  integer NOT NULL DEFAULT 0,
  question_tj text NOT NULL CHECK (length(question_tj) BETWEEN 1 AND 300),
  question_ru text NOT NULL CHECK (length(question_ru) BETWEEN 1 AND 300),
  question_en text NOT NULL CHECK (length(question_en) BETWEEN 1 AND 300),
  -- Варианты ответа в одном порядке на всех языках
  options_tj  text[] NOT NULL CHECK (cardinality(options_tj) BETWEEN 2 AND 5),
  options_ru  text[] NOT NULL CHECK (cardinality(options_ru) BETWEEN 2 AND 5),
  options_en  text[] NOT NULL CHECK (cardinality(options_en) BETWEEN 2 AND 5),
  -- Номер верного варианта, с нуля
  correct     smallint NOT NULL CHECK (correct >= 0 AND correct < cardinality(options_ru)),
  explain_tj  text NOT NULL DEFAULT '' CHECK (length(explain_tj) <= 500),
  explain_ru  text NOT NULL DEFAULT '' CHECK (length(explain_ru) <= 500),
  explain_en  text NOT NULL DEFAULT '' CHECK (length(explain_en) <= 500),
  CHECK (cardinality(options_tj) = cardinality(options_ru) AND cardinality(options_en) = cardinality(options_ru))
);

CREATE INDEX quiz_questions_lesson_idx ON quiz_questions (lesson_id, sort_order);

-- Пройденные уроки: строка появляется, когда тест сдан (или урок без теста отмечен прочитанным)
CREATE TABLE lesson_progress (
  user_id      integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id    integer NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  quiz_score   smallint,
  quiz_total   smallint,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
