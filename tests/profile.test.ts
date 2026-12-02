import { test } from 'node:test';
import assert from 'node:assert/strict';
import { profileSchema } from '@/lib/validation';

test('profileSchema: нормализует телефон, кишлак необязателен', () => {
  const r = profileSchema.safeParse({ name: '  Фарход  ', phone: '93 123 45 67', district: 'isfara', locality: '' });
  assert.ok(r.success);
  assert.equal(r.data.name, 'Фарход');
  assert.equal(r.data.phone, '+992931234567');
  assert.equal(r.data.locality, '');
});

test('profileSchema: короткое имя, чужой район и неверный телефон — ошибки у полей', () => {
  const r = profileSchema.safeParse({ name: 'Ф', phone: '123', district: 'moscow', locality: '' });
  assert.ok(!r.success);
  const paths = new Set(r.error.issues.map((i) => String(i.path[0])));
  assert.ok(paths.has('name') && paths.has('phone') && paths.has('district'));
});
