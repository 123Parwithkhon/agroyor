import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDaysIso, demoMarketFactor, demoPrice } from '@/lib/demo-prices';
import { compareMarkets, nearestMarkets } from '@/lib/margin';

test('demoPrice: цена держится 2 дня и на третий обязательно меняется', () => {
  // 2026-12-01 — начало шага (номер дня от 1970-01-01 чётный)
  for (const [base, productId, market] of [[3, 1, 1], [4, 2, 33], [75, 8, 70], [35, 6, 60]] as const) {
    let date = '2026-12-01';
    for (let i = 0; i < 60; i++) {
      const a = demoPrice(base, productId, market, date);
      const b = demoPrice(base, productId, market, addDaysIso(date, 1));
      const c = demoPrice(base, productId, market, addDaysIso(date, 2));
      assert.equal(a, b, `${date}: внутри шага цена та же`);
      assert.notEqual(b, c, `${date}: на новом шаге цена другая`);
      date = addDaysIso(date, 2);
    }
  }
});

test('demoPrice: одна дата — одна цена (детерминированно), цена положительная', () => {
  assert.equal(demoPrice(3, 1, 1, '2026-12-05'), demoPrice(3, 1, 1, '2026-12-05'));
  assert.ok(demoPrice(3, 1, 1, '2026-12-05') > 0);
});

test('demoMarketFactor: Душанбе и ГБАО дороже Хатлона', () => {
  assert.equal(demoMarketFactor(1), 1.06);
  assert.ok(demoMarketFactor(70) > demoMarketFactor(60));
  assert.ok(demoMarketFactor(60) > demoMarketFactor(33));
});

test('nearestMarkets: ближайшие по расстоянию, без расстояния — в конце', () => {
  const list = [{ id: 1, km: 300 }, { id: 2, km: null }, { id: 3, km: 12 }, { id: 4, km: 80 }];
  assert.deepEqual(nearestMarkets(list, 3).map((m) => m.id), [3, 4, 1]);
});

test('compareMarkets: «ближайший» рынок тоже платит за дорогу', () => {
  // Из Вахша: ближайший рынок в 307 км, другой — в 368 км, но дороже
  const rows = compareMarkets({
    qty: 2000, homeMarketId: 2, rent: 100, fuel: 100,
    prices: [{ marketId: 1, price: 3.25, transport: 3034 }, { marketId: 2, price: 3, transport: 2564 }],
  });
  assert.equal(rows[0]?.marketId, 1);
  assert.equal(rows[0]?.gain, 30); // 3466 − 3436, а не «−2534»
  assert.equal(rows.find((r) => r.home)?.gain, 0);
});
