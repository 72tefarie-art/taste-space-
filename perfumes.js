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
  var SIZE = 560, PAD = 64;
  var AXIS_MAX = 0.8;   // data tops out near 0.8, so the axes zoom to 0 - 0.8
  var MID = 0.4;        // quadrant lines stay fixed at the middle of the zoomed range
  function px(v) { return PAD + (v / AXIS_MAX) * (SIZE - 2 * PAD); }
  function py(v) { return SIZE - PAD - (v / AXIS_MAX) * (SIZE - 2 * PAD); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function quadrant(x, y) {
    var warm = x >= MID, bright = y >= MID;
    if (warm && bright) return 'Q1 WARM + BRIGHT';
    if (!warm && bright) return 'Q2 BRIGHT ONLY';
    if (!warm && !bright) return 'Q3 NEITHER';
    return 'Q4 WARM ONLY';
  }

  fetch('perfumes.json').then(function (r) { return r.json(); }).then(function (data) {
    var rated = data.perfumes.map(place);
    var points = data.perfumes.concat(data.unrated || []).map(place).map(function (p, i) {
      p.n = i + 1; return p;
    });
    var lovedC = centre(rated.filter(isLoved));
    var dislikedC = centre(rated.filter(isDisliked));
    var check = leaveOneOut(rated);
    var xInput = document.getElementById('xsplit');
    var yInput = document.getElementById('ysplit');
    xInput.max = AXIS_MAX; yInput.max = AXIS_MAX;
    xInput.value = MID; yInput.value = MID;

    // Offset perfumes that share a position so their dots don't hide each other.
    var groups = {};
    points.forEach(function (p) {
      var k = p.x.toFixed(3) + ',' + p.y.toFixed(3);
      (groups[k] = groups[k] || []).push(p);
    });
    points.forEach(function (p) {
      var g = groups[p.x.toFixed(3) + ',' + p.y.toFixed(3)];
      var idx = g.indexOf(p);
      p.dx = 0; p.dy = 0;
      if (g.length > 1) {
        var a = (2 * Math.PI * idx) / g.length;
        p.dx = Math.cos(a) * 9; p.dy = Math.sin(a) * 9;
      }
    });

    function draw() {
      var tx = parseFloat(xInput.value), ty = parseFloat(yInput.value);
      document.getElementById('xval').textContent = tx.toFixed(2);
      document.getElementById('yval').textContent = ty.toFixed(2);
      document.getElementById('query-vector').textContent = '[ ' + tx.toFixed(2) + ', ' + ty.toFixed(2) + ' ]';
      document.getElementById('query-quadrant').textContent = quadrant(tx, ty);

      var grid =
        '<line x1="' + px(MID) + '" y1="' + PAD + '" x2="' + px(MID) + '" y2="' + (SIZE - PAD) + '" stroke="#888" stroke-dasharray="4 4"/>' +
        '<line x1="' + PAD + '" y1="' + py(MID) + '" x2="' + (SIZE - PAD) + '" y2="' + py(MID) + '" stroke="#888" stroke-dasharray="4 4"/>' +
        '<rect x="' + PAD + '" y="' + PAD + '" width="' + (SIZE - 2 * PAD) + '" height="' + (SIZE - 2 * PAD) + '" fill="none" stroke="#111"/>';

      var quads =
        '<text x="' + (PAD + 8) + '" y="' + (PAD + 16) + '" font-size="11" font-family="monospace" fill="#555">Q2 BRIGHT ONLY</text>' +
        '<text x="' + (SIZE - PAD - 8) + '" y="' + (PAD + 16) + '" text-anchor="end" font-size="11" font-family="monospace" fill="#555">Q1 WARM + BRIGHT</text>' +
        '<text x="' + (PAD + 8) + '" y="' + (SIZE - PAD - 8) + '" font-size="11" font-family="monospace" fill="#555">Q3 NEITHER</text>' +
        '<text x="' + (SIZE - PAD - 8) + '" y="' + (SIZE - PAD - 8) + '" text-anchor="end" font-size="11" font-family="monospace" fill="#555">Q4 WARM ONLY</text>';

      var ticks = '';
      [0, 0.2, 0.4, 0.6, 0.8].forEach(function (t) {
        ticks +=
          '<text x="' + px(t) + '" y="' + (SIZE - PAD + 18) + '" text-anchor="middle" font-size="10" font-family="monospace" fill="#555">' + t.toFixed(1) + '</text>' +
          '<text x="' + (PAD - 10) + '" y="' + (py(t) + 3) + '" text-anchor="end" font-size="10" font-family="monospace" fill="#555">' + t.toFixed(1) + '</text>';
      });

      var axes = ticks +
        '<text x="' + (SIZE / 2) + '" y="' + (SIZE - 14) + '" text-anchor="middle" font-size="12" font-family="monospace" fill="#111">X: WARM NOTE SHARE →</text>' +
        '<text transform="translate(18 ' + (SIZE / 2) + ') rotate(-90)" text-anchor="middle" font-size="12" font-family="monospace" fill="#111">Y: BRIGHT NOTE SHARE →</text>';

      var dots = points.map(function (p) {
        var cx = px(p.x) + p.dx, cy = py(p.y) + p.dy;
        var unrated = !isLoved(p) && !isDisliked(p);
        var fill = isLoved(p) ? '#111111' : 'none';
        var stroke = isDisliked(p) ? '#b00020' : (unrated ? '#999999' : '#111111');
        return '<circle cx="' + cx + '" cy="' + cy + '" r="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.6"/>' +
          '<text x="' + cx + '" y="' + (cy - 9) + '" text-anchor="middle" font-size="9" font-family="monospace" fill="' + (unrated ? '#777777' : '#111111') + '">' + p.n + '</text>';
      }).join('');

      // Query target: crosshair at the slider position, like the main page.
      var qx = px(tx), qy = py(ty);
      var target =
        '<line x1="' + (qx - 12) + '" y1="' + qy + '" x2="' + (qx + 12) + '" y2="' + qy + '" stroke="#0044cc" stroke-width="1.5"/>' +
        '<line x1="' + qx + '" y1="' + (qy - 12) + '" x2="' + qx + '" y2="' + (qy + 12) + '" stroke="#0044cc" stroke-width="1.5"/>' +
        '<circle cx="' + qx + '" cy="' + qy + '" r="3" fill="#0044cc"/>' +
        '<text x="' + (qx + 14) + '" y="' + (qy - 10) + '" font-size="10" font-family="monospace" font-weight="700" fill="#0044cc">QUERY</text>';

      var centres = '';
      if (lovedC) centres += '<text x="' + px(lovedC.x) + '" y="' + (py(lovedC.y) + 22) + '" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#111111">+ LOVED</text>';
      if (dislikedC) centres += '<text x="' + px(dislikedC.x) + '" y="' + (py(dislikedC.y) + 22) + '" text-anchor="middle" font-size="11" font-family="monospace" font-weight="700" fill="#b00020">x DISLIKED</text>';

      document.getElementById('chart').innerHTML =
        '<svg viewBox="0 0 ' + SIZE + ' ' + SIZE + '" width="100%" xmlns="http://www.w3.org/2000/svg">' +
        grid + quads + axes + dots + centres + target + '</svg>';

      var rows = points.map(function (p) {
        var d = Math.hypot(p.x - tx, p.y - ty);
        return { p: p, d: d, q: quadrant(p.x, p.y) };
      }).sort(function (a, b) { return a.d - b.d; });

      document.getElementById('table').innerHTML =
        '<table style="width:100%; border-collapse: collapse; font-size: 11px;">' +
        '<tr style="border-bottom: 1px solid #111; text-align: left;"><th>RANK</th><th>#</th><th>ITEM</th><th>STATUS</th><th>WARM</th><th>BRIGHT</th><th>DIST</th><th>QUADRANT</th></tr>' +
        rows.map(function (r, i) {
          var p = r.p;
          return '<tr style="border-bottom: 1px solid #eee;"><td>' + String(i + 1).padStart(2, '0') + '</td><td>' + p.n + '</td><td>' + esc(p.name) +
            '</td><td>' + p.rating + '</td><td>' + p.x.toFixed(2) + '</td><td>' + p.y.toFixed(2) + '</td><td>' + r.d.toFixed(2) + '</td><td>' + r.q + '</td></tr>';
        }).join('') + '</table>';
    }

    xInput.addEventListener('input', draw);
    yInput.addEventListener('input', draw);

    document.getElementById('centres').textContent = lovedC && dislikedC
      ? 'LOVED CENTRE: (' + lovedC.x.toFixed(2) + ', ' + lovedC.y.toFixed(2) + ')   DISLIKED CENTRE: (' + dislikedC.x.toFixed(2) + ', ' + dislikedC.y.toFixed(2) + ')'
      : '';
    var nLoved = rated.filter(isLoved).length, nDisliked = rated.filter(isDisliked).length;
    var baseline = Math.max(nLoved, nDisliked);
    document.getElementById('summary').textContent =
      'CHECK: EACH RATED PERFUME WAS HIDDEN IN TURN AND PLACED NEAR THE LOVED OR DISLIKED GROUP. ' +
      'CORRECT: ' + check.correct + ' / ' + check.tested + '. ' +
      'GUESSING THE MAJORITY GROUP EVERY TIME GETS ' + baseline + ' / ' + check.tested + '. ' +
      (check.correct <= baseline
        ? 'THE NOTE MAP DOES NOT SEPARATE LOVED FROM DISLIKED PERFUMES BETTER THAN THAT BASELINE. '
        : 'THE NOTE MAP BEATS THAT BASELINE, BUT WITH ONLY ' + check.tested + ' PERFUMES THIS IS WEAK EVIDENCE. ') +
      'THIS DESCRIBES THE CURRENT DATA. IT IS NOT A PREDICTION.';
    document.getElementById('count').textContent = rated.length + ' RATED / ' + (data.unrated || []).length + ' UNRATED';
    draw();
  });
}
