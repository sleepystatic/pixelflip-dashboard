/**
 * Which landing-page button brought a visitor to the dashboard.
 *
 * pixelflip.app links here with ?ref=<button> (hero, nav-trial, pricing-pro...;
 * the full list is DashboardRef in the landing repo's lib/site.ts). The ref is
 * kept for 30 days, so it still counts if they come back and sign up later, and
 * it is saved on the new account as Supabase user metadata `signup_ref`.
 *
 * It is self-reported and best-effort: good for counting sign-ups, never for
 * anything that grants access.
 */
export const SIGNUP_REF_KEY = 'pixelflip_signup_ref_v1';
export const SIGNUP_REF_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VALID_REF = /^[a-z0-9-]{1,40}$/;

function defaultStorage() {
  try {
    return window.localStorage;
  } catch {
    return null; // blocked in some private modes
  }
}

/** Remember a ref from the URL; the latest button wins. Malformed refs are ignored. */
export function rememberSignupRef(ref, { now = Date.now(), storage = defaultStorage() } = {}) {
  if (!storage || typeof ref !== 'string' || !VALID_REF.test(ref)) return false;
  try {
    storage.setItem(SIGNUP_REF_KEY, JSON.stringify({ ref, at: now }));
    return true;
  } catch {
    return false;
  }
}

/** The remembered ref, or null when there is none or it is older than 30 days. */
export function currentSignupRef({ now = Date.now(), storage = defaultStorage() } = {}) {
  if (!storage) return null;
  try {
    const saved = JSON.parse(storage.getItem(SIGNUP_REF_KEY) || 'null');
    if (!saved || typeof saved.ref !== 'string' || !VALID_REF.test(saved.ref)) return null;
    if (typeof saved.at !== 'number' || now - saved.at > SIGNUP_REF_TTL_MS) return null;
    return saved.ref;
  } catch {
    return null;
  }
}

/** Extra arguments for supabase.auth.signUp: the ref as user metadata, or nothing. */
export function signUpRefOptions(opts) {
  const ref = currentSignupRef(opts);
  return ref ? { options: { data: { signup_ref: ref } } } : {};
}
