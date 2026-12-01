/* =========================================================
   STUDIO SCENE — draws the little 3D side-table model that
   slowly turns on the monitor in the home-page illustration.
   ========================================================= */
(function () {
  "use strict";

  var modelEl = document.getElementById("studio-model");
  var topEl = document.getElementById("studio-top");
  var gridEl = document.getElementById("studio-grid");
  if (!modelEl) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Screen viewport centre and scale (in SVG units)
  var CX = 490, FLOOR_Y = 182, SCALE = 44, TILT = 0.42, CAMERA = 5;

  // ---- Side table geometry (units: roughly metres) ----
  var W = 0.7, D = 0.5, H = 1.0, T = 0.08, LEG = 0.07, SHELF = 0.34;
  function box(x0, y0, z0, x1, y1, z1) {
    var v = [
      [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]
    ];
    var e = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    return e.map(function (pair) { return [v[pair[0]], v[pair[1]]]; });
  }
  var edges = [];
  edges = edges.concat(box(-W, H - T, -D, W, H, D));                 // table top
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {          // legs
    var x = c[0] * (W - .1), z = c[1] * (D - .1);
    edges = edges.concat(box(x - LEG / 2, 0, z - LEG / 2, x + LEG / 2, H - T, z + LEG / 2));
  });
  edges = edges.concat(box(-W + .1, SHELF, -D + .1, W - .1, SHELF + .05, D - .1)); // lower shelf
  var topFace = [[-W, H, -D], [W, H, -D], [W, H, D], [-W, H, D]];

  var gridLines = [];
  for (var g = -1.4; g <= 1.41; g += 0.35) {
    gridLines.push([[g, 0, -1.4], [g, 0, 1.4]]);
    gridLines.push([[-1.4, 0, g], [1.4, 0, g]]);
  }

  function project(p, ang) {
    var ca = Math.cos(ang), sa = Math.sin(ang);
    var x = p[0] * ca - p[2] * sa;
    var z = p[0] * sa + p[2] * ca;
    var y = p[1] - H / 2;
    var ct = Math.cos(TILT), st = Math.sin(TILT);   // look down at it a little
    var y2 = y * ct - z * st;
    var z2 = y * st + z * ct;
    var f = CAMERA / (CAMERA + z2);
    return [CX + x * SCALE * f, FLOOR_Y - SCALE * .55 - y2 * SCALE * f];
  }
  function pathFor(lines, ang) {
    return lines.map(function (l) {
      var a = project(l[0], ang), b = project(l[1], ang);
      return "M" + a[0].toFixed(1) + " " + a[1].toFixed(1) + "L" + b[0].toFixed(1) + " " + b[1].toFixed(1);
    }).join("");
  }
  function draw(ang) {
    modelEl.setAttribute("d", pathFor(edges, ang));
    gridEl.setAttribute("d", pathFor(gridLines, ang));
    topEl.setAttribute("d", topFace.map(function (p, i) {
      var q = project(p, ang);
      return (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1);
    }).join("") + "Z");
  }

  if (reduceMotion) { draw(0.6); return; }

  var start = null;
  function frame(t) {
    if (start === null) start = t;
    draw(0.6 + (t - start) / 1000 * 0.3);   // one slow turn every ~20 s
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
