// Places each rated perfume on a warm-vs-bright chart from its notes,
// then builds a centre for loved and disliked perfumes.
// Note lists are keyword matches on the notes in perfumes.json.

var WARM = ['vanilla', 'amber', 'musk', 'patchouli', 'sandalwood', 'tonka', 'chocolate',
  'caramel', 'honey', 'praline', 'nutmeg', 'caraway', 'cedar', 'toffee', 'gourmand'];
var BRIGHT = ['bergamot', 'mandarin', 'orange', 'grapefruit', 'citrus', 'citruses', 'pear',
  'pineapple', 'melon', 'kiwi', 'lychee', 'litchi', 'raspberry', 'pomegranate', 'mango',
  'sorbet', 'coconut', 'apricot', 'peach', 'plum', 'cassis', 'black currant', 'blackcurrant'];

function collectNames(value, out) {
  if (typeof value === 'string') { out.push(value.toLowerCase()); return out; }
  if (Array.isArray(value)) { value.forEach(function (v) { collectNames(v, out); }); return out; }
  if (value && typeof value === 'object') {
    if (typeof value.note === 'string') { out.push(value.note.toLowerCase()); return out; }
    Object.keys(value).forEach(function (k) {
      if (k !== 'votes') collectNames(value[k], out);
    });
  }
  return out;
}

function noteNames(perfume) {
  var names = collectNames(perfume.notes, []);
  return names.filter(function (n, i) { return names.indexOf(n) === i; });
}

function matches(name, list) {
  return list.some(function (k) { return name.indexOf(k) !== -1; });
}

function place(perfume) {
  var names = noteNames(perfume);
  var warm = names.filter(function (n) { return matches(n, WARM); }).length;
  var bright = names.filter(function (n) { return matches(n, BRIGHT); }).length;
  var total = Math.max(names.length, 1);
  return { name: perfume.name, rating: perfume.rating, x: warm / total, y: bright / total,
           warm: warm, bright: bright, total: total };
}

function centre(points) {
  if (!points.length) return null;
  var x = 0, y = 0;
  points.forEach(function (p) { x += p.x; y += p.y; });
  return { x: x / points.length, y: y / points.length };
}

function isLoved(p) { return p.rating === 'love' || p.rating === 'like'; }
function isDisliked(p) { return p.rating === 'dislike'; }

// Leave-one-out check: does each perfume land closer to the centre of its own group?
function leaveOneOut(points) {
  var correct = 0, tested = 0;
  points.forEach(function (p, i) {
    if (!isLoved(p) && !isDisliked(p)) return;
    var rest = points.filter(function (_, j) { return j !== i; });
    var lovedC = centre(rest.filter(isLoved));
    var dislikedC = centre(rest.filter(isDisliked));
    if (!lovedC || !dislikedC) return;
    tested++;
    var dl = Math.hypot(p.x - lovedC.x, p.y - lovedC.y);
    var dd = Math.hypot(p.x - dislikedC.x, p.y - dislikedC.y);
    var guess = dl <= dd ? 'loved' : 'disliked';
    var truth = isLoved(p) ? 'loved' : 'disliked';
    if (guess === truth) correct++;
  });
  return { correct: correct, tested: tested };
}

if (typeof module !== 'undefined') {
  module.exports = { place: place, centre: centre, leaveOneOut: leaveOneOut, noteNames: noteNames };
}

if (typeof document !== 'undefined') {
  var SIZE = 300, PAD = 30;
  function px(v) { return PAD + v * (SIZE - 2 * PAD); }
  function py(v) { return SIZE - PAD - v * (SIZE - 2 * PAD); }

  fetch('perfumes.json').then(function (r) { return r.json(); }).then(function (data) {
    var points = data.perfumes.map(place);
    var lovedC = centre(points.filter(isLoved));
    var dislikedC = centre(points.filter(isDisliked));
    var check = leaveOneOut(points);

    var dots = points.map(function (p) {
      var cx = px(p.x), cy = py(p.y);
      var fill = isLoved(p) ? '#111111' : 'none';
      var stroke = isDisliked(p) ? '#b00020' : '#111111';
      return '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.5"/>' +
        '<text x="' + (cx + 7) + '" y="' + (cy + 3) + '" font-size="8" font-family="monospace" fill="#111111">' + p.name + '</text>';
    }).join('');

    var centres = '';
    if (lovedC) centres += '<text x="' + px(lovedC.x) + '" y="' + py(lovedC.y) + '" font-size="12" font-family="monospace" fill="#111111">+ loved</text>';
    if (dislikedC) centres += '<text x="' + px(dislikedC.x) + '" y="' + py(dislikedC.y) + '" font-size="12" font-family="monospace" fill="#b00020">x disliked</text>';

    var svg = '<svg viewBox="0 0 ' + SIZE + ' ' + SIZE + '" width="100%" xmlns="http://www.w3.org/2000/svg">' +
      '<line x1="' + PAD + '" y1="' + (SIZE - PAD) + '" x2="' + (SIZE - PAD) + '" y2="' + (SIZE - PAD) + '" stroke="#999"/>' +
      '<line x1="' + PAD + '" y1="' + PAD + '" x2="' + PAD + '" y2="' + (SIZE - PAD) + '" stroke="#999"/>' +
      '<text x="' + (SIZE / 2 - 20) + '" y="' + (SIZE - 8) + '" font-size="10" font-family="monospace" fill="#555">warm notes →</text>' +
      '<text x="4" y="' + (PAD - 10) + '" font-size="10" font-family="monospace" fill="#555">bright notes ↑</text>' +
      dots + centres + '</svg>';

    var summary = 'Leave-one-out check: ' + check.correct + ' of ' + check.tested +
      ' rated perfumes land nearest their own group\'s centre. With ' + points.length +
      ' perfumes, this is a small sample and only shows how the notes split, not a prediction.';

    document.getElementById('chart').innerHTML = svg;
    document.getElementById('summary').textContent = summary;
  });
}
