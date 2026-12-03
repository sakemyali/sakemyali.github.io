const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

export const inWords = (n) => WORDS[n] ?? String(n);

export const plural = (n, one, many) => `${inWords(n)} ${n === 1 ? one : many}`;
