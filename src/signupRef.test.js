import {
  SIGNUP_REF_KEY,
  SIGNUP_REF_TTL_MS,
  currentSignupRef,
  rememberSignupRef,
  signUpRefOptions,
} from './signupRef';

function fakeStorage() {
  const data = {};
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => {
      data[key] = String(value);
    },
  };
}

test('a landing ref is remembered and sent with sign-up as user metadata', () => {
  const storage = fakeStorage();
  expect(rememberSignupRef('pricing-pro', { now: 1000, storage })).toBe(true);
  expect(currentSignupRef({ now: 2000, storage })).toBe('pricing-pro');
  expect(signUpRefOptions({ now: 2000, storage })).toEqual({
    options: { data: { signup_ref: 'pricing-pro' } },
  });
});

test('the latest button wins', () => {
  const storage = fakeStorage();
  rememberSignupRef('hero', { now: 1000, storage });
  rememberSignupRef('nav-trial', { now: 5000, storage });
  expect(currentSignupRef({ now: 6000, storage })).toBe('nav-trial');
});

test('no ref in the URL leaves a remembered one alone', () => {
  const storage = fakeStorage();
  rememberSignupRef('footer', { now: 1000, storage });
  expect(rememberSignupRef(null, { now: 2000, storage })).toBe(false);
  expect(currentSignupRef({ now: 3000, storage })).toBe('footer');
});

test('malformed refs are ignored, and sign-up then carries no metadata', () => {
  const storage = fakeStorage();
  for (const bad of ['', 'Hero', 'hero page', '<script>', 'a'.repeat(41), undefined, 42]) {
    expect(rememberSignupRef(bad, { storage })).toBe(false);
  }
  expect(storage.data[SIGNUP_REF_KEY]).toBeUndefined();
  expect(signUpRefOptions({ storage })).toEqual({});
});

test('a ref older than 30 days no longer counts', () => {
  const storage = fakeStorage();
  rememberSignupRef('hero', { now: 0, storage });
  expect(currentSignupRef({ now: SIGNUP_REF_TTL_MS, storage })).toBe('hero');
  expect(currentSignupRef({ now: SIGNUP_REF_TTL_MS + 1, storage })).toBeNull();
});

test('blocked or corrupt storage never throws', () => {
  const blocked = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  expect(rememberSignupRef('hero', { storage: blocked })).toBe(false);
  expect(currentSignupRef({ storage: blocked })).toBeNull();

  const corrupt = fakeStorage();
  corrupt.setItem(SIGNUP_REF_KEY, '{not json');
  expect(currentSignupRef({ storage: corrupt })).toBeNull();

  expect(signUpRefOptions({ storage: null })).toEqual({});
});
