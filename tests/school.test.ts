import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error — .mjs без типов
import { SCHOOL, shuffleQuestion } from '../scripts/lib/school-data.mjs';

type Q = { q: Record<string, string>; options: Record<string, string[]>; correct: number; explain: Record<string, string> };
type Lesson = { slug: string; title: Record<string, string>; body: Record<string, string>; tip: Record<string, string>; quiz: Q[] };
type Course = { slug: string; lessons: Lesson[] };

test('школа: все тексты на трёх языках, варианты совпадают по числу', () => {
  for (const c of SCHOOL as Course[]) {
    assert.match(c.slug, /^[a-z0-9-]{2,40}$/);
    for (const l of c.lessons) {
      for (const lang of ['tj', 'ru', 'en']) {
        assert.ok(l.title[lang] && l.body[lang] && l.tip[lang], `${l.slug}.${lang}`);
      }
      assert.equal(l.quiz.length, 3, l.slug);
      for (const q of l.quiz) {
        const n = q.options.ru!.length;
        assert.ok(n >= 2 && n <= 5);
        assert.equal(q.options.tj!.length, n);
        assert.equal(q.options.en!.length, n);
      }
    }
  }
});

test('перемешивание вариантов сохраняет верный ответ на всех языках', () => {
  const q: Q = {
    q: { tj: 'a', ru: 'a', en: 'a' },
    options: { tj: ['T0', 'T1', 'T2'], ru: ['R0', 'R1', 'R2'], en: ['E0', 'E1', 'E2'] },
    correct: 0,
    explain: { tj: '', ru: '', en: '' },
  };
  const positions = new Set<number>();
  for (let seed = 0; seed < 6; seed++) {
    const s = shuffleQuestion(q, seed) as Q;
    assert.equal(s.options.ru![s.correct], 'R0');
    assert.equal(s.options.tj![s.correct], 'T0');
    assert.equal(s.options.en![s.correct], 'E0');
    positions.add(s.correct);
  }
  assert.ok(positions.size > 1, 'верный ответ не всегда на одном месте');
});
