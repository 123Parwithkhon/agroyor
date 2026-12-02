import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount, formatDate, formatDateRange, formatDateShort, formatDecimal, formatMoney, monthTitle, todayInDushanbe, weekdayIndex } from '../lib/format.ts';

const NBSP = ' ';

test('formatMoney tj/ru: пробелы между разрядами, запятая, «с.»', () => {
  assert.equal(formatMoney(1250), `1${NBSP}250${NBSP}с.`);
  assert.equal(formatMoney(1250, 'ru'), `1${NBSP}250${NBSP}с.`);
  assert.equal(formatMoney(12.5), `12,50${NBSP}с.`);
  assert.equal(formatMoney(0), `0${NBSP}с.`);
  assert.equal(formatMoney(1234567.891), `1${NBSP}234${NBSP}567,89${NBSP}с.`);
  assert.equal(formatMoney(999.999), `1${NBSP}000${NBSP}с.`);
});

test('formatMoney en: запятая между разрядами, точка, TJS', () => {
  assert.equal(formatMoney(1250, 'en'), `1,250${NBSP}TJS`);
  assert.equal(formatMoney(12.5, 'en'), `12.50${NBSP}TJS`);
  assert.equal(formatMoney(1234567.891, 'en'), `1,234,567.89${NBSP}TJS`);
});

test('formatAmount: без валюты, разделители по языку', () => {
  assert.equal(formatAmount(1250), `1${NBSP}250`);
  assert.equal(formatAmount(36.5, 'ru'), '36,50');
  assert.equal(formatAmount(36.5, 'en'), '36.50');
  assert.equal(formatAmount(1250, 'en'), '1,250');
});

test('formatDate', () => {
  assert.equal(formatDate('2026-12-03'), `3${NBSP}декабри${NBSP}2026`);
  assert.equal(formatDate('2026-12-03', 'ru'), `3${NBSP}декабря${NBSP}2026`);
  assert.equal(formatDate('2026-05-01', 'tj'), `1${NBSP}майи${NBSP}2026`);
  assert.equal(formatDateShort('2026-12-03', 'ru'), `3${NBSP}дек`);
  assert.equal(formatDateShort('2026-12-03', 'en'), `3${NBSP}Dec`);
  assert.equal(formatDateRange('2026-12-03', '2026-12-05', 'ru'), `3 – 5${NBSP}декабря${NBSP}2026`);
  assert.equal(formatDateRange('2026-11-30', '2026-12-02', 'en'), `30${NBSP}Nov${NBSP}2026 – 2${NBSP}Dec${NBSP}2026`);
  assert.equal(monthTitle(2026, 11, 'tj'), 'Декабр 2026');
  assert.equal(weekdayIndex('2026-12-03'), 3);
  assert.equal(formatDate('не дата', 'ru'), 'не дата');
  assert.equal(formatDate('2026-12-03', 'en'), `3${NBSP}Dec${NBSP}2026`);
});

test('todayInDushanbe: после 19:00 UTC в Душанбе уже следующий день', () => {
  assert.equal(todayInDushanbe(new Date('2026-12-02T18:59:00Z')), '2026-12-02');
  assert.equal(todayInDushanbe(new Date('2026-12-02T19:00:00Z')), '2026-12-03');
});

test('formatDecimal: измерения с запятой и без лишних нулей', () => {
  assert.equal(formatDecimal(7.2, 'ru'), '7,2');
  assert.equal(formatDecimal(7.2, 'tj'), '7,2');
  assert.equal(formatDecimal(7.2, 'en'), '7.2');
  assert.equal(formatDecimal(14, 'ru'), '14');
  assert.equal(formatDecimal(6.54, 'ru'), '6,5');
  assert.equal(formatDecimal(-3.5, 'ru'), '−3,5');
});
