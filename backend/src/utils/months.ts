// Same format your lessons and assignments use: "March 2027".
const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function monthNameDate(value: string): Date | null {
  const match = /^(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})$/.exec(value);
  if (!match) return null;
  return new Date(Date.UTC(Number(match[2]), NAMES.indexOf(match[1]), 1));
}