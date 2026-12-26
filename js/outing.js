const outings = [
  ['The $5 picnic', 'Everyone brings one snack under $5. No two people can bring the same thing.', '4 pm · Park entrance'],
  ['Album cover walk', 'Pair up and shoot a fake album cover using only what you find on a walk around campus.', '5 pm · Library steps'],
  ['The blind taste test', 'Pick a snack. Bring three brands, hide the packaging and vote for a winner.', '7 pm · Apartment kitchen'],
  ['Postcard challenge', 'Trade notebooks, sketch the view in five minutes and give your drawing to a friend.', '3 pm · Coffee shop patio']
];
let current = 0;
const invite = document.querySelector('#invite');
const preview = document.querySelector('#preview');

function showInvite(visible) {
  invite.hidden = !visible;
  preview.textContent = visible ? 'Back to idea' : 'Preview invite →';
  preview.setAttribute('aria-expanded', String(visible));
}

document.querySelector('#roll').onclick = () => {
  current = (current + 1 + Math.floor(Math.random() * (outings.length - 1))) % outings.length;
  document.querySelector('#outing').textContent = outings[current][0];
  document.querySelector('#brief').textContent = outings[current][1];
  showInvite(false);
};
preview.onclick = () => {
  invite.textContent = 'Squad Beacon · Saturday, ' + outings[current][2] + '. Who’s in?';
  showInvite(invite.hidden);
};
showInvite(false);
