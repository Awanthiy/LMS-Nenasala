const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
const WEAK = ["123456", "000000", "111111", "123123", "password", "abcdef", "qwerty"];

export function generatePassword(length = 6) {
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => ALPHABET[n % ALPHABET.length]).join("");
}

export function validatePassword(value: string, username?: string): string | null {
  if (value.length < 6) return "Password must be at least 6 characters.";
  if (value.length > 64) return "Password is too long.";
  if (WEAK.includes(value.toLowerCase())) return "This password is too easy to guess.";
  if (username && value.toLowerCase() === username.toLowerCase()) {
    return "Password cannot be the same as the username.";
  }
  return null;
}
