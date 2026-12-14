// The one place that touches sessionStorage for auth.
//
// Why sessionStorage:
// - Any script running on the page (including an XSS payload) can read sessionStorage, exactly
//   like localStorage. Neither is safe against XSS; the defence is not having XSS (React escapes
//   output by default, and this app never uses dangerouslySetInnerHTML).
// - sessionStorage is scoped to one tab and is wiped when the tab closes, so a stolen laptop or a
//   shared computer doesn't keep a valid 24h token lying around the way localStorage would.
// - An HttpOnly cookie is the only option JavaScript can't read, but the backend issues the token
//   in the JSON body and reads it from the Authorization header, so cookies would need backend
//   changes (Set-Cookie on login, reading the cookie, and CSRF protection, which is disabled today).

const TOKEN_KEY = 'oms.token';
const FIRST_NAME_KEY = 'oms.firstName';

export const tokenStorage = {
  getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  },
  // firstName isn't in the JWT, only in the login response, so it's kept alongside for display
  getFirstName(): string | null {
    return sessionStorage.getItem(FIRST_NAME_KEY);
  },
  save(token: string, firstName: string | null) {
    sessionStorage.setItem(TOKEN_KEY, token);
    if (firstName) sessionStorage.setItem(FIRST_NAME_KEY, firstName);
    else sessionStorage.removeItem(FIRST_NAME_KEY);
  },
  clear() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(FIRST_NAME_KEY);
  },
};
