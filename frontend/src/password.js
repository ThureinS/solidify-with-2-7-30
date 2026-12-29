// The same password rule as the server (src/dto/auth.schemas.js). The server
// still checks it; here the answer comes without a request.
export const PASSWORD_RULE = 'Use at least 8 characters, with a letter and a number.';

export function isGoodPassword(password) {
  return password.length >= 8 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
}
