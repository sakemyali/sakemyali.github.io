const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

export const inWords = (count) => WORDS[count] ?? String(count);

export const plural = (count, one, many) => `${inWords(count)} ${count === 1 ? one : many}`;
