export function sentenceCase(text) {
  return text.charAt(0) + text.slice(1).toLowerCase();
}

export function lowerFirst(text) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function twoDigits(value) {
  return String(value).padStart(2, "0");
}
