import { randomInt } from 'node:crypto';

// No 0/O/1/I, so numbers read aloud over a pharmacy counter can't be confused.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function rxNumber(): string {
  const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `RX-${pick(4)}-${pick(4)}`;
}
