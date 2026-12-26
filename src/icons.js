// A small solid picture of each thing to compare with, drawn for this app on a 24 by 24 grid. They take
// the color of the text around them.
const circle = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

const SHAPES = {
  // A can: rims top and bottom, a tab on the lid.
  can: '<path fill-rule="evenodd" d="M8.2 2h7.6l1.7 2.6v14.8L15.8 22H8.2l-1.7-2.6V4.600zM8 6.300h8v1.400H8zM8 16.300h8v1.400H8z"/>',
  // An open hand, palm toward us.
  hand: '<rect x="7" y="3.6" width="2.5" height="9" rx="1.25"/><rect x="10" y="2" width="2.5" height="10" rx="1.25"/><rect x="13" y="2.6" width="2.5" height="10" rx="1.25"/><rect x="16" y="5" width="2.4" height="8" rx="1.2"/><rect x="7" y="9.5" width="11.4" height="12.5" rx="4.5"/><path d="M8.3 16.5 3.9 12a1.35 1.35 0 0 1 1.9-1.900l3.8 3.600z"/>',
  // A bank card: its stripe and a line of numbers.
  card: '<path fill-rule="evenodd" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 8.500v2.500h20V8.500zM5 14.500v1.600h6v-1.600z"/>',
  // A phone: screen and a button dot.
  phone: `<path fill-rule="evenodd" d="M8.5 2h7a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8.3 4.500v12.500h7.400V4.500z${circle(12, 19.5, 0.9)}"/>`,
  // A plate from above: rim, then the well.
  plate: `<path fill-rule="evenodd" d="${circle(12, 12, 10)}${circle(12, 12, 7.4)}${circle(12, 12, 6)}"/>`,
  // A sheet of paper with a turned corner and lines of writing.
  paper: '<path fill-rule="evenodd" d="M6 2h8.500L19 6.500V20a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V3a1 1 0 0 1 1-1zM13.5 3.500V8H18zM8 11v1.500h8V11zM8 14.500V16h8v-1.500zM8 18v1.500h5V18z"/>',
  // A burrito: a wrap lying at a slant, one end folded.
  burrito: '<g transform="rotate(-28 12 12)"><path fill-rule="evenodd" d="M6 7.500h12a4.5 4.5 0 0 1 0 9H6a4.5 4.5 0 0 1 0-9zM15.3 7.500l-2.6 9h1.500l2.6-9z"/></g>',
  // A carry-on bag: grip, case, wheels.
  bag: '<path fill-rule="evenodd" d="M9 2h6a1 1 0 0 1 1 1v3h1.500a2 2 0 0 1 2 2v10.500a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2H8V3a1 1 0 0 1 1-1zM10 4v2h4V4zM9 9v8.500h1.500V9zM13.5 9v8.500H15V9z"/><circle cx="8.5" cy="21.5" r="1.3"/><circle cx="15.5" cy="21.5" r="1.3"/>',
};

export const hasIcon = (id) => id in SHAPES;
// The picture for a thing, as an element to put in the page. Nothing for a thing with no picture.
export function thingIcon(id, size = 24) {
  if (!hasIcon(id)) return null;
  const holder = document.createElement('span');
  holder.className = 'thing-icon';
  holder.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="currentColor" aria-hidden="true">${SHAPES[id]}</svg>`;
  return holder;
}
export const ICON_IDS = Object.keys(SHAPES);
