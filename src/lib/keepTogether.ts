// "Sun, Dec 27 · 2 h 5 min" may only break after its dots: the spaces inside each short part become ones that don't break.
// A long part, like the name of a place, still can.
export const keepTogether = (line: string) =>
  line
    .split(' · ')
    .map((part) => (part.length > 26 ? part : part.replaceAll(' ', '\u00a0')))
    .join('\u00a0· ')
