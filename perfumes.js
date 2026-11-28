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
  var SIZE = 460, PAD = 56;
  var MID = 0.5;
  function px(v) { return PAD + v * (SIZE - 2 * PAD); }
  function py(v) { return SIZE - PAD - v * (SIZE - 2 * PAD); }

  fetch('perfumes.json').then(function (r) { return r.json(); }).then(function (data) {
    var ratedCount = data.perfumes.length;
    var points = data.perfumes.concat(data.unrated || []).map(place);
    var lovedC = centre(points.filter(isLoved));
    var dislikedC = centre(points.filter(isDisliked));
    var check = leaveOneOut(points);

    var mid = SIZE / 2;
    var grid =
      '<line x1="' + px(MID) + '" y1="' + PAD + '" x2="' + px(MID) + '" y2="' + (SIZE - PAD) + '" stroke="#bbb" stroke-dasharray="4 4"/>' +
      '<line x1="' + PAD + '" y1="' + py(MID) + '" x2="' + (SIZE - PAD) + '" y2="' + py(MID) + '" stroke="#bbb" stroke-dasharray="4 4"/>' +
      '<rect x="' + PAD + '" y="' + PAD + '" width="' + (SIZE - 2 * PAD) + '" height="' + (SIZE - 2 * PAD) + '" fill="none" stroke="#999"/>';

    var quads =
      '<text x="' + (PAD + 6) + '" y="' + (PAD + 14) + '" font-size="10" font-family="monospace" fill="#777">bright, not warm</text>' +
      '<text x="' + (SIZE - PAD - 6) + '" y="' + (PAD + 14) + '" text-anchor="end" font-size="10" font-family="monospace" fill="#777">warm and bright</text>' +
      '<text x="' + (PAD + 6) + '" y="' + (SIZE - PAD - 6) + '" font-size="10" font-family="monospace" fill="#777">neither</text>' +
      '<text x="' + (SIZE - PAD - 6) + '" y="' + (SIZE - PAD - 6) + '" text-anchor="end" font-size="10" font-family="monospace" fill="#777">warm, not bright</text>';

    var axes =
      '<text x="' + (mid) + '" y="' + (SIZE - 14) + '" text-anchor="middle" font-size="11" font-family="monospace" fill="#333">warm notes →</text>' +
      '<text x="' + PAD + '" y="' + (SIZE - PAD + 16) + '" font-size="9" font-family="monospace" fill="#777">0</text>' +
      '<text x="' + (SIZE - PAD) + '" y="' + (SIZE - PAD + 16) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">1</text>' +
      '<text transform="translate(16 ' + mid + ') rotate(-90)" text-anchor="middle" font-size="11" font-family="monospace" fill="#333">bright notes →</text>' +
      '<text x="' + (PAD - 8) + '" y="' + (SIZE - PAD) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">0</text>' +
      '<text x="' + (PAD - 8) + '" y="' + (PAD + 4) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">1</text>';

    // Nudge labels vertically so close points stay readable.
    var order = points.map(function (p, i) { return { i: i, cx: px(p.x), cy: py(p.y) }; })
      .sort(function (a, b) { return a.cy - b.cy; });
    var labelY = {};
    var prev = -Infinity;
    order.forEach(function (o) {
      var ly = Math.max(o.cy + 4, prev + 15);
      labelY[o.i] = ly;
      prev = ly;
    });

    var dots = points.map(function (p, i) {
      var cx = px(p.x), cy = py(p.y);
      var unrated = !isLoved(p) && !isDisliked(p);
      var fill = isLoved(p) ? '#111111' : 'none';
      var stroke = isDisliked(p) ? '#b00020' : (unrated ? '#aaaaaa' : '#111111');
      return '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.8"/>' +
        '<text x="' + (cx + 10) + '" y="' + labelY[i] + '" font-size="10" font-family="monospace" fill="' + (unrated ? '#888888' : '#111111') + '">' + p.name + '</text>';
    }).join('');

    var centres = '';
    if (lovedC) centres += '<text x="' + px(lovedC.x) + '" y="' + (py(lovedC.y) - 10) + '" text-anchor="middle" font-size="12" font-family="monospace" font-weight="700" fill="#111111">+ loved centre</text>';
    if (dislikedC) centres += '<text x="' + px(dislikedC.x) + '" y="' + (py(dislikedC.y) - 10) + '" text-anchor="middle" font-size="12" font-family="monospace" font-weight="700" fill="#b00020">x disliked centre</text>';

    var svg = '<svg viewBox="0 0 ' + SIZE + ' ' + SIZE + '" width="100%" xmlns="http://www.w3.org/2000/svg">' +
      grid + quads + axes + dots + centres + '</svg>';

    var summary = 'Leave-one-out check: ' + check.correct + ' of ' + check.tested +
      " rated perfumes land nearest their own group's centre. With " + ratedCount +
      ' perfumes, this is a small sample and only shows how the notes split, not a prediction.';

    document.getElementById('chart').innerHTML = svg;
    document.getElementById('summary').textContent = summary;
  });
}
