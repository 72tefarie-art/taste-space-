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
  function px(v) { return PAD + v * (SIZE - 2 * PAD); }
  function py(v) { return SIZE - PAD - v * (SIZE - 2 * PAD); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function quadrant(p, xs, ys) {
    var warm = p.x >= xs, bright = p.y >= ys;
    if (warm && bright) return 'Q1 WARM + BRIGHT';
    if (!warm && bright) return 'Q2 BRIGHT ONLY';
    if (!warm && !bright) return 'Q3 NEITHER';
    return 'Q4 WARM ONLY';
  }

  fetch('perfumes.json').then(function (r) { return r.json(); }).then(function (data) {
    var rated = data.perfumes.map(place);
    var points = data.perfumes.concat(data.unrated || []).map(place);
    var lovedC = centre(rated.filter(isLoved));
    var dislikedC = centre(rated.filter(isDisliked));
    var check = leaveOneOut(rated);
    var xInput = document.getElementById('xsplit');
    var yInput = document.getElementById('ysplit');

    function draw() {
      var xs = parseFloat(xInput.value), ys = parseFloat(yInput.value);
      document.getElementById('xval').textContent = xs.toFixed(2);
      document.getElementById('yval').textContent = ys.toFixed(2);

      var grid =
        '<line x1="' + px(xs) + '" y1="' + PAD + '" x2="' + px(xs) + '" y2="' + (SIZE - PAD) + '" stroke="#888" stroke-dasharray="4 4"/>' +
        '<line x1="' + PAD + '" y1="' + py(ys) + '" x2="' + (SIZE - PAD) + '" y2="' + py(ys) + '" stroke="#888" stroke-dasharray="4 4"/>' +
        '<rect x="' + PAD + '" y="' + PAD + '" width="' + (SIZE - 2 * PAD) + '" height="' + (SIZE - 2 * PAD) + '" fill="none" stroke="#111"/>';

      var quads =
        '<text x="' + (PAD + 6) + '" y="' + (PAD + 14) + '" font-size="10" font-family="monospace" fill="#777">Q2 BRIGHT ONLY</text>' +
        '<text x="' + (SIZE - PAD - 6) + '" y="' + (PAD + 14) + '" text-anchor="end" font-size="10" font-family="monospace" fill="#777">Q1 WARM + BRIGHT</text>' +
        '<text x="' + (PAD + 6) + '" y="' + (SIZE - PAD - 6) + '" font-size="10" font-family="monospace" fill="#777">Q3 NEITHER</text>' +
        '<text x="' + (SIZE - PAD - 6) + '" y="' + (SIZE - PAD - 6) + '" text-anchor="end" font-size="10" font-family="monospace" fill="#777">Q4 WARM ONLY</text>';

      var axes =
        '<text x="' + (SIZE / 2) + '" y="' + (SIZE - 14) + '" text-anchor="middle" font-size="11" font-family="monospace" fill="#111">X: WARM NOTES →</text>' +
        '<text transform="translate(16 ' + (SIZE / 2) + ') rotate(-90)" text-anchor="middle" font-size="11" font-family="monospace" fill="#111">Y: BRIGHT NOTES →</text>' +
        '<text x="' + PAD + '" y="' + (SIZE - PAD + 16) + '" font-size="9" font-family="monospace" fill="#777">0.0</text>' +
        '<text x="' + (SIZE - PAD) + '" y="' + (SIZE - PAD + 16) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">1.0</text>' +
        '<text x="' + (PAD - 8) + '" y="' + (SIZE - PAD) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">0.0</text>' +
        '<text x="' + (PAD - 8) + '" y="' + (PAD + 4) + '" text-anchor="end" font-size="9" font-family="monospace" fill="#777">1.0</text>';

      var order = points.map(function (p, i) { return { i: i, cy: py(p.y) }; })
        .sort(function (a, b) { return a.cy - b.cy; });
      var labelY = {}, prev = -Infinity;
      order.forEach(function (o) {
        var ly = Math.max(o.cy + 4, prev + 15);
        labelY[o.i] = ly; prev = ly;
      });

      var dots = points.map(function (p, i) {
        var cx = px(p.x), cy = py(p.y);
        var unrated = !isLoved(p) && !isDisliked(p);
        var fill = isLoved(p) ? '#111111' : 'none';
        var stroke = isDisliked(p) ? '#b00020' : (unrated ? '#aaaaaa' : '#111111');
        return '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6"/>' +
          '<text x="' + (cx + 8) + '" y="' + labelY[i] + '" font-size="9" font-family="monospace" fill="' + (unrated ? '#999999' : '#111111') + '">' + esc(p.name) + '</text>';
      }).join('');

      var centres = '';
      if (lovedC) centres += '<text x="' + px(lovedC.x) + '" y="' + (py(lovedC.y) - 9) + '" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#111111">+ LOVED</text>';
      if (dislikedC) centres += '<text x="' + px(dislikedC.x) + '" y="' + (py(dislikedC.y) - 9) + '" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#b00020">x DISLIKED</text>';

      document.getElementById('chart').innerHTML =
        '<svg viewBox="0 0 ' + SIZE + ' ' + SIZE + '" width="100%" xmlns="http://www.w3.org/2000/svg">' +
        grid + quads + axes + dots + centres + '</svg>';

      var counts = {};
      var rows = points.map(function (p) {
        var q = quadrant(p, xs, ys);
        counts[q] = (counts[q] || 0) + 1;
        return { p: p, q: q };
      }).sort(function (a, b) { return a.q < b.q ? -1 : a.q > b.q ? 1 : a.p.name.localeCompare(b.p.name); });

      document.getElementById('counts').textContent = Object.keys(counts).sort().map(function (k) {
        return k + ': ' + counts[k];
      }).join('   ');

      document.getElementById('table').innerHTML =
        '<table style="width:100%; border-collapse: collapse; font-size: 10px;">' +
        '<tr style="border-bottom: 1px solid #111; text-align: left;"><th>ITEM</th><th>STATUS</th><th>WARM (x)</th><th>BRIGHT (y)</th><th>QUADRANT</th></tr>' +
        rows.map(function (r) {
          var p = r.p;
          var status = p.rating === 'unrated' ? 'unrated' : p.rating;
          return '<tr style="border-bottom: 1px solid #eee;"><td>' + esc(p.name) + '</td><td>' + status +
            '</td><td>' + p.x.toFixed(2) + '</td><td>' + p.y.toFixed(2) + '</td><td>' + r.q + '</td></tr>';
        }).join('') + '</table>';
    }

    xInput.addEventListener('input', draw);
    yInput.addEventListener('input', draw);

    document.getElementById('centres').textContent = lovedC && dislikedC
      ? 'LOVED CENTRE: (' + lovedC.x.toFixed(2) + ', ' + lovedC.y.toFixed(2) + ')   DISLIKED CENTRE: (' + dislikedC.x.toFixed(2) + ', ' + dislikedC.y.toFixed(2) + ')'
      : '';
    document.getElementById('summary').textContent =
      'LEAVE-ONE-OUT: ' + check.correct + ' / ' + check.tested + ' RATED PERFUMES LAND NEAREST THEIR OWN GROUP CENTRE. CHANCE LEVEL IS ABOUT 6 / 12. THIS SHOWS HOW THE NOTES SPLIT, NOT A PREDICTION.';
    document.getElementById('count').textContent = rated.length + ' RATED / ' + (data.unrated || []).length + ' UNRATED';
    draw();
  });
}
