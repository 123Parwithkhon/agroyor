import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fieldErrors, loginSchema, registerSchema } from '@/lib/validation';
import { safeNext } from '@/lib/safe-next';

const ok = { email: ' Rustam@Mail.TJ ', phone: '90 123 45 67', password: '12345678', name: 'Рустам', district: 'khujand' };

test('registerSchema нормализует телефон', () => {
  const r = registerSchema.safeParse(ok);
  assert.ok(r.success);
  assert.equal(r.data.phone, '+992901234567');
});

test('registerSchema отклоняет короткий пароль', () => {
  const r = registerSchema.safeParse({ ...ok, password: '1234567' });
  assert.ok(!r.success);
  assert.equal(fieldErrors(r.error).password, 'err.passwordShort');
});

test('registerSchema отклоняет неверный телефон и район', () => {
  const r = registerSchema.safeParse({ ...ok, phone: 'abc', district: 'nowhere' });
  assert.ok(!r.success);
  const e = fieldErrors(r.error);
  assert.equal(e.phone, 'err.phoneInvalid');
  assert.equal(e.district, 'err.districtInvalid');
});

test('loginSchema требует пароль', () => {
  assert.equal(loginSchema.safeParse({ login: '901234567', password: '' }).success, false);
});

test('safeNext пропускает локальные пути и блокирует внешние', () => {
  assert.equal(safeNext('/me/equipment'), '/me/equipment');
  assert.equal(safeNext('//evil.com'), '/me');
  assert.equal(safeNext('https://evil.com'), '/me');
  assert.equal(safeNext('/\\evil.com'), '/me');
  assert.equal(safeNext(null), '/me');
});

test('registerSchema: почта в нижнем регистре, без пробелов; джамоат необязателен', () => {
  const r = registerSchema.safeParse(ok);
  assert.ok(r.success);
  if (r.success) {
    assert.equal(r.data.email, 'rustam@mail.tj');
    assert.equal(r.data.locality, '');
  }
  const bad = registerSchema.safeParse({ ...ok, email: 'rustam@', locality: 'x'.repeat(101) });
  assert.equal(bad.success, false);
  if (!bad.success) {
    const e = fieldErrors(bad.error);
    assert.equal(e.email, 'err.emailInvalid');
    assert.equal(e.locality, 'err.localityLong');
  }
});

test('loginSchema: вход по почте или по телефону', () => {
  const byEmail = loginSchema.safeParse({ login: 'Farmer@Gmail.com', password: 'x' });
  assert.ok(byEmail.success);
  if (byEmail.success) assert.deepEqual(byEmail.data.login, { email: 'farmer@gmail.com' });
  const byPhone = loginSchema.safeParse({ login: '90 123 45 67', password: 'x' });
  assert.ok(byPhone.success);
  if (byPhone.success) assert.deepEqual(byPhone.data.login, { phone: '+992901234567' });
  const bad = loginSchema.safeParse({ login: 'abc', password: 'x' });
  assert.equal(bad.success, false);
  if (!bad.success) assert.equal(fieldErrors(bad.error).login, 'err.loginInvalid');
  const badEmail = loginSchema.safeParse({ login: 'a@b', password: 'x' });
  assert.equal(badEmail.success, false);
  if (!badEmail.success) assert.equal(fieldErrors(badEmail.error).login, 'err.emailInvalid');
});
