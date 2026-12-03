// The animated effects of a Shinobi card (UI/CardBuilder.dm says who may use which; UI/CardStyle.js lists the names).
// A card is drawn once into a still picture (drawCard in UI/CharacterCard.js). Every frame, the animator copies that picture to the screen and draws the effect over it:
// one effect (style.fx) and one frame animation (style.fxFrame), clipped to the shape of the card. An aura is drawn behind the portrait: it is drawn on its own small canvas and the sprite is cut out of it.
// One loop drives every animated card on the page. It runs only while the page is shown and a card is in view, it draws one still frame when the system asks for reduced motion, and no effect draws more than MAX_PARTICLES pieces.
// An effect is a function of the time only (t, in ms), so a particle has the same place at the same time whatever happened before.
window.CardEffects = (function () {
	var CC = window.CanvasCard;
	var CS = window.CardStyle;
	var MAX_PARTICLES = 60;
	var STILL_T = 1700;
	var TILT_DEGREES = 8;

	function rnd(i, k) {
		var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
		return x - Math.floor(x);
	}
	// How many pieces: n for a normal card, more for a big one, never more than the cap
	function count(E, n) { return Math.min(MAX_PARTICLES, Math.max(4, Math.round(n * Math.min(1.4, (E.W * E.H) / (290 * 378))))); }
	function fade(p, edge) { return Math.max(0, Math.min(1, p / edge, (1 - p) / edge)); }
	function rgba(rgb, a) { return "rgba(" + rgb + "," + a + ")"; }

	var EFFECTS = {};
	var FRAME_EFFECTS = {};

	// ---- tier 2 (grade B): the sheen, a cool band of light that sweeps across the card (its key is glint) ----
	EFFECTS.glint = function (ctx, t, E) {
		var period = 4800, p = (t % period) / period * 1.7 - 0.35;
		if (p < -0.2 || p > 1.2) return;
		var diag = Math.sqrt(E.W * E.W + E.H * E.H), bw = 56, x = (p - 0.5) * (diag + bw * 2);
		ctx.save();
		ctx.translate(E.W / 2, E.H / 2);
		ctx.rotate(-Math.PI / 5.5);
		var g = ctx.createLinearGradient(x - bw, 0, x + bw, 0);
		if (E.light) {
			g.addColorStop(0, "rgba(70,100,140,0)"); g.addColorStop(0.3, "rgba(70,100,140,0.13)");
			g.addColorStop(0.5, "rgba(236,245,255,0.88)");
			g.addColorStop(0.7, "rgba(70,100,140,0.13)"); g.addColorStop(1, "rgba(70,100,140,0)");
		} else {
			ctx.globalCompositeOperation = "screen";
			g.addColorStop(0, "rgba(190,215,255,0)"); g.addColorStop(0.5, "rgba(200,222,255,0.34)"); g.addColorStop(1, "rgba(190,215,255,0)");
		}
		ctx.fillStyle = g;
		ctx.fillRect(x - bw, -diag, bw * 2, diag * 2);
		ctx.restore();
	};

	// ---- tier 4 (grade S): holo sheen. It follows the pointer. ----
	EFFECTS.holo = function (ctx, t, E) {
		var W = E.W, H = E.H, px = E.pointer.x * W, py = E.pointer.y * H;
		var ang = (E.pointer.x - 0.5) * 1.3 + 0.7, len = Math.sqrt(W * W + H * H) / 2, shift = E.pointer.x * 0.7 + E.pointer.y * 0.4;
		var g = ctx.createLinearGradient(W / 2 - Math.cos(ang) * len, H / 2 - Math.sin(ang) * len, W / 2 + Math.cos(ang) * len, H / 2 + Math.sin(ang) * len);
		for (var i = 0; i <= 6; i++) g.addColorStop(i / 6, "hsla(" + (((i * 60 + shift * 360) % 360 + 360) % 360) + ",90%,62%," + (E.light ? 0.3 : 0.15) + ")");
		ctx.save();
		ctx.globalCompositeOperation = E.light ? "multiply" : "screen";
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, W, H);
		ctx.globalAlpha = E.light ? 0.1 : 0.07;
		ctx.lineWidth = 1;
		for (var x = -H + (shift * 40) % 6, k = 0; x < W; x += 6, k++) {
			ctx.strokeStyle = "hsl(" + ((k * 11 + shift * 300) % 360) + ",85%,60%)";
			ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke();
		}
		ctx.restore();
		var gl = ctx.createRadialGradient(px, py, 0, px, py, Math.max(W, H) * 0.5);
		gl.addColorStop(0, "rgba(255,255,255," + (E.light ? 0.55 : 0.3) + ")");
		gl.addColorStop(1, "rgba(255,255,255,0)");
		ctx.save();
		ctx.globalCompositeOperation = E.light ? "source-over" : "screen";
		ctx.fillStyle = gl;
		ctx.fillRect(0, 0, W, H);
		ctx.restore();
	};

	// ---- tier 3 (grade A): metal foil (the foil of UI/CanvasCard.js) ----
	EFFECTS.foil = function (ctx, t, E) {
		CC.drawFoil(ctx, E.W, E.H, t, E.pointer);
	};

	// ---- tier 3: village effects ----
	function leaf(ctx, s) {
		ctx.beginPath();
		ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.9, -s * 0.1, 0, s); ctx.quadraticCurveTo(-s * 0.9, -s * 0.1, 0, -s);
		ctx.fill();
	}
	EFFECTS.leaves = function (ctx, t, E) {
		var n = count(E, 16), cols = E.light ? ["#4f8a3a", "#3b6f2c", "#7aa23c"] : ["#79b85f", "#5f9f4a", "#a6cf6a"];
		for (var i = 0; i < n; i++) {
			var dur = 9000 + 6000 * rnd(i, 2), ph = ((t + rnd(i, 3) * dur) / dur) % 1;
			var x = ((rnd(i, 4) * (E.W + 40) + ph * E.W * 0.35 + Math.sin(ph * 12.5 + i) * 14) % (E.W + 40)) - 20;
			var y = -12 + ph * (E.H + 24), s = 4 + 4 * rnd(i, 6);
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(ph * 6.28 * (1.2 + rnd(i, 5)) + i);
			ctx.globalAlpha = fade(ph, 0.12) * 0.85;
			ctx.fillStyle = cols[i % 3];
			leaf(ctx, s);
			ctx.strokeStyle = "rgba(20,50,15,0.6)";
			ctx.lineWidth = 1;
			ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.stroke();
			ctx.restore();
		}
	};
	// Drifting sand (Suna): a desert wind. The wind swells and a gust blows through every few seconds. Streaks of sand fly past (longer and faster in a gust), long bands of dust stream across, and a dune lies along the bottom of the card with its ripples shifting and a lit crest.
	EFFECTS.sand = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, sec = t / 1000, i, g;
		var tan = light ? "150,105,45" : "228,190,120", deep = light ? "120,80,30" : "205,155,85";
		var swell = 0.55 + 0.45 * Math.sin(sec / 2.8), gp = (sec % 7.5) / 7.5, gust = Math.exp(-Math.pow((gp - 0.5) * 8, 2)), wind = 1 + swell * 0.6 + gust * 2.2;
		for (i = 0; i < 4; i++) {
			var by = H * (0.13 + 0.2 * i) + Math.sin(sec / 2.2 + i * 1.7) * 14, bx = ((sec * (22 + 10 * i) * wind + i * 170) % (W + 340)) - 170;
			ctx.save();
			ctx.translate(bx, by);
			ctx.scale(1, 0.12);
			g = ctx.createRadialGradient(0, 0, 0, 0, 0, 160);
			g.addColorStop(0, rgba(tan, (light ? 0.34 : 0.26) + 0.3 * gust)); g.addColorStop(1, rgba(tan, 0));
			ctx.fillStyle = g;
			ctx.fillRect(-160, -160, 320, 320);
			ctx.restore();
		}
		var n = count(E, 40);
		ctx.lineCap = "round";
		for (i = 0; i < n; i++) {
			var sp = 55 + 130 * rnd(i, 1), x = ((rnd(i, 2) * (W + 80) + sec * sp * wind * 0.6) % (W + 80)) - 40;
			var y = rnd(i, 3) * H * 0.86 + Math.sin(sec * (1 + 2 * rnd(i, 4)) + i) * 6 * (0.4 + gust) + (x / W) * 8, len = 2 + sp * 0.06 * wind;
			ctx.strokeStyle = rgba(tan, (0.3 + 0.5 * rnd(i, 5)) * (0.7 + 0.3 * gust));
			ctx.lineWidth = rnd(i, 6) < 0.3 ? 1.6 : 1;
			ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len, y - len * 0.09); ctx.stroke();
		}
		var top = H * 0.83;
		g = ctx.createLinearGradient(0, top - 14, 0, H);
		g.addColorStop(0, rgba(deep, 0)); g.addColorStop(0.35, rgba(deep, light ? 0.22 : 0.14)); g.addColorStop(1, rgba(deep, light ? 0.4 : 0.28));
		ctx.fillStyle = g;
		ctx.beginPath(); ctx.moveTo(0, H);
		for (i = 0; i <= W; i += 6) ctx.lineTo(i, top + Math.sin(i * 0.011 + 1.2) * 9 + Math.sin(i * 0.027 + sec * 0.12) * 3);
		ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
		ctx.lineWidth = 1;
		for (var r = 0; r < 6; r++) {
			ctx.strokeStyle = rgba(deep, (light ? 0.26 : 0.17) + 0.02 * r);
			ctx.beginPath();
			for (i = 0; i <= W; i += 5) {
				var yy = top + 10 + r * (H - top - 12) / 6 + Math.sin(i * 0.05 + sec * (0.5 + 0.2 * r) + r) * 2 + Math.sin(i * 0.013 + r * 2) * 4;
				if (i) ctx.lineTo(i, yy); else ctx.moveTo(i, yy);
			}
			ctx.stroke();
		}
		ctx.strokeStyle = light ? "rgba(255,238,190,0.5)" : "rgba(255,232,170," + (0.2 + 0.2 * gust) + ")";
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		for (i = 0; i <= W; i += 5) {
			var cy = top + Math.sin(i * 0.011 + 1.2) * 9 + Math.sin(i * 0.027 + sec * 0.12) * 3;
			if (i) ctx.lineTo(i, cy); else ctx.moveTo(i, cy);
		}
		ctx.stroke();
	};
	// Mist (Kiri): the Hidden Mist. Banks of thick fog roll across the card at three heights and at different speeds, so they pass in front of each other; the fog is deeper at the bottom and the top and thinner in the middle, a pale light comes through from above, and water droplets glint and slide on the "glass".
	EFFECTS.mist = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, sec = t / 1000, i, g;
		var col = light ? "98,126,146" : "216,232,242";
		g = ctx.createLinearGradient(0, 0, 0, H * 0.45);
		g.addColorStop(0, rgba(col, light ? 0.3 : 0.2)); g.addColorStop(1, rgba(col, 0));
		ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.45);
		var rows = [
			{ y: 0.82, hh: 0.3, sp: 9, a: light ? 0.44 : 0.31, n: 4, r: 190 },
			{ y: 0.5, hh: 0.22, sp: -6, a: light ? 0.24 : 0.16, n: 3, r: 170 },
			{ y: 0.17, hh: 0.24, sp: 5, a: light ? 0.32 : 0.22, n: 3, r: 180 }
		];
		rows.forEach(function (R, ri) {
			for (var k = 0; k < R.n; k++) {
				var span = W + 2 * R.r, x = ((sec * R.sp + k * span / R.n + ri * 91) % span + span) % span - R.r;
				var y = H * R.y + Math.sin(sec / 3.4 + k * 1.9 + ri) * 12, a = R.a * (0.8 + 0.2 * Math.sin(sec / 2.6 + k + ri));
				ctx.save();
				ctx.translate(x, y);
				ctx.scale(1, R.hh * 1.2);
				var f = ctx.createRadialGradient(0, 0, 0, 0, 0, R.r);
				f.addColorStop(0, rgba(col, a)); f.addColorStop(0.55, rgba(col, a * 0.55)); f.addColorStop(1, rgba(col, 0));
				ctx.fillStyle = f;
				ctx.fillRect(-R.r, -R.r, R.r * 2, R.r * 2);
				ctx.restore();
			}
		});
		var nd = count(E, 12);
		for (i = 0; i < nd; i++) {
			var dx = rnd(i, 11) * W, dy0 = rnd(i, 12) * H, cyc = 9000 + 6000 * rnd(i, 13), dph = ((t + rnd(i, 14) * cyc) % cyc) / cyc;
			var dy = (dy0 + dph * H * 0.5 * rnd(i, 15)) % H, da = Math.sin(dph * Math.PI);
			ctx.fillStyle = light ? "rgba(255,255,255," + 0.7 * da + ")" : "rgba(235,246,255," + 0.55 * da + ")";
			ctx.beginPath(); ctx.arc(dx, dy, 1.1 + 1.2 * rnd(i, 16), 0, 6.2832); ctx.fill();
			ctx.fillStyle = light ? "rgba(70,100,125," + 0.4 * da + ")" : "rgba(255,255,255," + 0.9 * da + ")";
			ctx.fillRect(Math.round(dx) - 1, Math.round(dy) - 1, 1, 1);
		}
	};
	// Bounty stamp (Missing-nin): a Bingo Book entry. Every nine seconds a red seal reading the two kanji for missing-nin slams onto the card, at a slightly different place and angle each time: a shock ring and a spray of ink drops, then the worn seal stays a few seconds and fades. The time is shifted so the still picture of a reduced-motion page shows the seal.
	EFFECTS.stamp = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, cyc = 9000, tt = (t + 3200) % cyc, n = Math.floor((t + 3200) / cyc), i;
		var cx = W * (0.4 + 0.2 * rnd(n, 1)), cy = H * (0.52 + 0.1 * rnd(n, 2)), rot = (rnd(n, 3) - 0.5) * 0.5, R = 46;
		var hit = 130, alpha = tt < 4700 ? 1 : Math.max(0, 1 - (tt - 4700) / 1800);
		if (alpha <= 0) return;
		var sc = tt < hit ? 1.9 - 0.9 * (tt / hit) : 1, fa = tt < hit ? tt / hit : 1;
		var red = light ? "170,20,28" : "214,40,44";
		if (tt >= hit && tt < hit + 520) {
			var sp = (tt - hit) / 520;
			ctx.strokeStyle = rgba(red, 0.55 * (1 - sp)); ctx.lineWidth = 3 * (1 - sp) + 1;
			ctx.beginPath(); ctx.arc(cx, cy, R * (1 + sp * 1.5), 0, 6.2832); ctx.stroke();
			for (i = 0; i < 16; i++) {
				var a = rnd(n * 9 + i, 4) * 6.2832, d = R * (1.05 + 0.9 * rnd(n * 9 + i, 5) * (0.4 + sp)), r0 = 0.8 + 2.4 * rnd(n * 9 + i, 6);
				ctx.fillStyle = rgba(red, 0.85 * (1 - sp * 0.6));
				ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r0, 0, 6.2832); ctx.fill();
			}
		}
		ctx.save();
		ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = fa * alpha * 0.88;
		ctx.strokeStyle = rgba(red, 1); ctx.fillStyle = rgba(red, 1);
		ctx.lineWidth = 4.5; ctx.setLineDash([30, 2, 12, 3, 40, 2, 20, 4]);
		ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.stroke();
		ctx.setLineDash([]); ctx.lineWidth = 1.6;
		ctx.beginPath(); ctx.arc(0, 0, R - 7, 0, 6.2832); ctx.stroke();
		ctx.font = "700 34px Meiryo, 'MS Gothic', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
		ctx.fillText(String.fromCharCode(0x629c), 0, -17); ctx.fillText(String.fromCharCode(0x5fcd), 0, 17);
		ctx.globalCompositeOperation = "destination-out";
		for (i = 0; i < 40; i++) {
			ctx.globalAlpha = 0.5 * rnd(i, 21);
			ctx.beginPath(); ctx.arc((rnd(i, 22) - 0.5) * R * 2, (rnd(i, 23) - 0.5) * R * 2, 0.8 + 1.8 * rnd(i, 24), 0, 6.2832); ctx.fill();
		}
		ctx.restore();
	};

	// ---- tier 4: auras. They draw into the area behind the portrait: E.w, E.h are its size. ----
	function aura(draw) { draw.aura = true; return draw; }
	EFFECTS.aura_fire = aura(function (ctx, t, E) {
		var g = ctx.createRadialGradient(E.w / 2, E.h, 0, E.w / 2, E.h, E.h * 1.1);
		g.addColorStop(0, "rgba(255,120,30,0.6)"); g.addColorStop(1, "rgba(255,60,10,0)");
		ctx.fillStyle = g; ctx.fillRect(0, 0, E.w, E.h);
		for (var i = 0; i < 26; i++) {
			var ph = ((t + rnd(i, 1) * 3000) / (1500 + 1200 * rnd(i, 2))) % 1;
			var x = rnd(i, 3) * E.w + Math.sin(ph * 8 + i) * 5, y = E.h - ph * E.h * 1.05, r = (1 - ph) * (2 + 3.5 * rnd(i, 4));
			ctx.fillStyle = "hsla(" + (8 + 45 * (1 - ph)) + ",100%,55%," + ((1 - ph) * 0.9) + ")";
			ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
		}
	});
	EFFECTS.aura_water = aura(function (ctx, t, E) {
		var g = ctx.createRadialGradient(E.w / 2, E.h * 0.8, 0, E.w / 2, E.h * 0.8, E.h);
		g.addColorStop(0, "rgba(60,150,255,0.5)"); g.addColorStop(1, "rgba(40,110,230,0)");
		ctx.fillStyle = g; ctx.fillRect(0, 0, E.w, E.h);
		ctx.lineWidth = 1.5;
		for (var k = 0; k < 3; k++) {
			var ph = ((t / 2600) + k / 3) % 1, rx = ph * E.w * 0.75;
			ctx.strokeStyle = (E.light ? "rgba(30,110,200," : "rgba(150,210,255,") + ((1 - ph) * 0.9) + ")";
			ctx.beginPath(); ctx.ellipse(E.w / 2, E.h * 0.78, rx, rx * 0.3, 0, 0, 6.2832); ctx.stroke();
		}
		for (var i = 0; i < 8; i++) {
			var bp = ((t + rnd(i, 1) * 4000) / 3500) % 1;
			ctx.fillStyle = (E.light ? "rgba(40,110,190," : "rgba(200,235,255,") + ((1 - bp) * 0.85) + ")";
			ctx.beginPath(); ctx.arc(rnd(i, 2) * E.w + Math.sin(bp * 7 + i) * 3, E.h - bp * E.h, 1 + rnd(i, 3), 0, 6.2832); ctx.fill();
		}
	});
	EFFECTS.aura_wind = aura(function (ctx, t, E) {
		var g = ctx.createRadialGradient(E.w / 2, E.h / 2, 0, E.w / 2, E.h / 2, E.w * 0.7);
		g.addColorStop(0, E.light ? "rgba(60,150,100,0.3)" : "rgba(150,230,170,0.22)"); g.addColorStop(1, E.light ? "rgba(60,150,100,0)" : "rgba(150,230,170,0)");
		ctx.fillStyle = g; ctx.fillRect(0, 0, E.w, E.h);
		ctx.lineCap = "round";
		for (var i = 0; i < 9; i++) {
			var head = ((t * 0.07 * (0.7 + rnd(i, 1)) + rnd(i, 2) * (E.w + 80)) % (E.w + 80)) - 20, tail = 28 + 26 * rnd(i, 3), y = E.h * rnd(i, 4) + Math.sin(t / 500 + i) * 3;
			var lg = ctx.createLinearGradient(head - tail, y, head, y);
			lg.addColorStop(0, E.light ? "rgba(30,110,70,0)" : "rgba(225,255,230,0)"); lg.addColorStop(1, E.light ? "rgba(30,110,70,0.85)" : "rgba(225,255,230,0.75)");
			ctx.strokeStyle = lg; ctx.lineWidth = 1.2;
			ctx.beginPath(); ctx.moveTo(head - tail, y); ctx.quadraticCurveTo(head - tail / 2, y - 2, head, y); ctx.arc(head, y - 3, 3, Math.PI / 2, -Math.PI, true); ctx.stroke();
		}
	});
	EFFECTS.aura_earth = aura(function (ctx, t, E) {
		var g = ctx.createRadialGradient(E.w / 2, E.h, 0, E.w / 2, E.h, E.h * 1.1);
		g.addColorStop(0, "rgba(190,130,60,0.5)"); g.addColorStop(1, "rgba(150,100,40,0)");
		ctx.fillStyle = g; ctx.fillRect(0, 0, E.w, E.h);
		for (var i = 0; i < 26; i++) {
			var ph = ((t + rnd(i, 1) * 5000) / (4500 + 2500 * rnd(i, 2))) % 1;
			ctx.fillStyle = (E.light ? "rgba(120,80,30," : "rgba(225,190,130,") + (fade(ph, 0.2) * 0.9) + ")";
			ctx.fillRect(Math.round(rnd(i, 3) * E.w + Math.sin(ph * 6 + i) * 4), Math.round(E.h - ph * E.h), rnd(i, 4) < 0.3 ? 2 : 1, 1);
		}
		for (var j = 0; j < 7; j++) {
			var a = t / (1800 + 600 * j) + j * 1.3, x = E.w / 2 + Math.cos(a) * (E.w * 0.38), y = E.h * 0.55 + Math.sin(a) * E.h * 0.28 + Math.sin(t / 400 + j) * 2;
			ctx.fillStyle = "#6b4a2a"; ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
			ctx.fillStyle = "#b08a58"; ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
		}
	});
	EFFECTS.aura_lightning = aura(function (ctx, t, E) {
		var pulse = 0.25 + 0.15 * Math.sin(t / 260), g = ctx.createRadialGradient(E.w / 2, E.h / 2, 0, E.w / 2, E.h / 2, E.w * 0.75);
		g.addColorStop(0, "rgba(120,200,255," + pulse + ")"); g.addColorStop(1, "rgba(90,150,255,0)");
		ctx.fillStyle = g; ctx.fillRect(0, 0, E.w, E.h);
		var slot = Math.floor(t / 120);
		ctx.lineJoin = "round";
		for (var k = 0; k < 3; k++) {
			if (rnd(slot, k + 1) < 0.5) continue;
			var side = Math.floor(rnd(slot, k + 5) * 4), x = rnd(slot, k + 9) * E.w, y = rnd(slot, k + 13) * E.h, ex = rnd(slot, k + 17) * E.w, ey = rnd(slot, k + 21) * E.h;
			if (side === 0) y = 0; else if (side === 1) x = 0; else if (side === 2) x = E.w; else y = E.h;
			var pts = [[x, y]];
			for (var s = 1; s <= 7; s++) pts.push([x + (ex - x) * s / 7 + (rnd(slot * 7 + s, k) - 0.5) * 16, y + (ey - y) * s / 7 + (rnd(slot * 7 + s, k + 3) - 0.5) * 16]);
			[[E.light ? "rgba(70,120,255,0.45)" : "rgba(120,200,255,0.4)", 3.5], [E.light ? "rgba(30,60,170,0.95)" : "rgba(255,255,255,0.95)", 1.1]].forEach(function (st) {
				ctx.strokeStyle = st[0]; ctx.lineWidth = st[1];
				ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
			});
		}
	});

	// ---- rewards ----
	EFFECTS.sakura = function (ctx, t, E) {
		var n = count(E, 26), cols = E.light ? ["#d9728f", "#e68ca3", "#c95f7f"] : ["#f4a6c0", "#f8c0d2", "#ee8fb0"];
		for (var i = 0; i < n; i++) {
			var dur = 8000 + 5000 * rnd(i, 2), ph = ((t + rnd(i, 3) * dur) / dur) % 1;
			var x = ((rnd(i, 4) * (E.W + 40) + ph * E.W * 0.3 + Math.sin(ph * 10 + i) * 16) % (E.W + 40)) - 20, y = -10 + ph * (E.H + 20), s = 4.5 + 3.5 * rnd(i, 6);
			ctx.save();
			ctx.translate(x, y);
			ctx.rotate(ph * 8 + i);
			ctx.scale(1, 0.55 + 0.45 * Math.sin(ph * 14 + i));
			ctx.globalAlpha = fade(ph, 0.1) * 0.9;
			ctx.fillStyle = cols[i % 3];
			ctx.beginPath(); ctx.moveTo(0, -s); ctx.bezierCurveTo(s, -s * 0.6, s * 0.7, s * 0.6, 0, s); ctx.bezierCurveTo(-s * 0.7, s * 0.6, -s, -s * 0.6, 0, -s * 0.5); ctx.closePath(); ctx.fill();
			ctx.restore();
		}
	};
	// Fireflies: a warm dusk. A green haze lies low on the card, and fireflies drift on slow loops at three depths (a few big blurred ones close to the glass, small sharp ones far away). Each one blinks the way a firefly does: a quick rise, a bright moment, a slow fade, then a faint ember until the next flash. A bright one leaves a short trail.
	function fireflyAt(i, tt, W, H) {
		var depth = rnd(i, 8);
		return {
			x: W * (0.08 + 0.84 * rnd(i, 1)) + Math.sin(tt / (2400 + 1600 * rnd(i, 2)) + i * 3) * (34 + 26 * depth) + Math.sin(tt / 900 + i) * 5,
			y: H * (0.14 + 0.78 * rnd(i, 3)) + Math.cos(tt / (2800 + 1400 * rnd(i, 4)) + i) * (26 + 18 * depth) - 14 * Math.sin(tt / 9000 + i),
			depth: depth
		};
	}
	EFFECTS.fireflies = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, n = count(E, 16), i, k;
		var hz = ctx.createLinearGradient(0, H, 0, H * 0.55);
		hz.addColorStop(0, light ? "rgba(120,150,30,0.22)" : "rgba(110,190,60,0.16)"); hz.addColorStop(1, "rgba(110,190,60,0)");
		ctx.save();
		ctx.globalCompositeOperation = light ? "multiply" : "screen";
		ctx.fillStyle = hz; ctx.fillRect(0, H * 0.55, W, H * 0.45);
		ctx.restore();
		for (i = 0; i < n; i++) {
			var cyc = 2400 + 2200 * rnd(i, 5), ph = ((t + rnd(i, 6) * cyc) % cyc) / cyc;
			var a = ph < 0.4 ? Math.pow(Math.sin(ph / 0.4 * Math.PI), 1.4) : 0.05;
			var p = fireflyAt(i, t, W, H), near = p.depth > 0.78, r = near ? 26 : 10 + 9 * p.depth;
			ctx.save();
			if (!light) ctx.globalCompositeOperation = "lighter";
			if (a > 0.25) for (k = 1; k <= 3; k++) {
				var q = fireflyAt(i, t - k * 130, W, H), ta = a * (0.28 - 0.07 * k);
				ctx.fillStyle = light ? "rgba(235,190,20," + ta + ")" : "rgba(210,255,110," + ta + ")";
				ctx.beginPath(); ctx.arc(q.x, q.y, 2.4 - 0.4 * k, 0, 6.2832); ctx.fill();
			}
			var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
			g.addColorStop(0, light ? "rgba(250,200,30," + 0.85 * a + ")" : "rgba(225,255,120," + 0.8 * a + ")");
			g.addColorStop(0.35, light ? "rgba(235,170,20," + 0.35 * a + ")" : "rgba(170,240,70," + 0.3 * a + ")");
			g.addColorStop(1, "rgba(170,240,70,0)");
			ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
			ctx.restore();
			if (!near) {
				ctx.fillStyle = light ? "rgba(90,70,0," + (0.35 + 0.65 * a) + ")" : "rgba(255,255,225," + (0.25 + 0.75 * a) + ")";
				ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, 2, 2);
			}
		}
	};
	// Snowfall: the snow of the Hyoton technique cards, in three depths (small bright flakes, bigger ones, a few big soft blurs close to the glass), real six-armed crystals that turn as they fall, a wind that leans all of it, and a frost on the card edges.
	var snowSprites = {};
	function snowSprite(light) {
		var key = light ? "l" : "d";
		if (snowSprites[key]) return snowSprites[key];
		var c = document.createElement("canvas"), g, s;
		c.width = c.height = 32;
		s = c.getContext("2d");
		g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
		if (light) { g.addColorStop(0, "rgba(60,100,160,0.95)"); g.addColorStop(0.4, "rgba(90,130,185,0.55)"); g.addColorStop(1, "rgba(120,160,210,0)"); }
		else { g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(240,248,255,0.7)"); g.addColorStop(1, "rgba(220,238,255,0)"); }
		s.fillStyle = g;
		s.fillRect(0, 0, 32, 32);
		snowSprites[key] = c;
		return c;
	}
	EFFECTS.snow = function (ctx, t, E) {
		var sec = t / 1000, sprite = snowSprite(E.light), W = E.W, H = E.H, k = Math.min(1.2, (W * H) / (290 * 378));
		var wind = Math.sin(sec / 4.5) * 14;
		var layers = [
			{ n: Math.round(26 * k), size: [1.8, 3.8], speed: [20, 32], alpha: 0.85, sway: 9, id: 100 },
			{ n: Math.round(14 * k), size: [3.4, 6.2], speed: [34, 50], alpha: 0.9, sway: 15, id: 200 },
			{ n: Math.round(4 * k), size: [9, 14], speed: [58, 80], alpha: 0.28, sway: 24, id: 300 }
		];
		ctx.save();
		ctx.globalCompositeOperation = E.light ? "source-over" : "screen";
		layers.forEach(function (L) {
			for (var i = 0; i < L.n; i++) {
				var kk = L.id + i, sp = L.speed[0] + rnd(kk, 1) * (L.speed[1] - L.speed[0]), sz = L.size[0] + rnd(kk, 2) * (L.size[1] - L.size[0]);
				var y = (sec * sp + rnd(kk, 3) * (H + 60)) % (H + 60) - 30;
				var x = rnd(kk, 4) * (W + 40) - 20 + Math.sin(sec * (0.5 + rnd(kk, 5) * 0.6) + kk) * L.sway + wind * (y / H);
				ctx.globalAlpha = L.alpha * (0.55 + 0.45 * rnd(kk, 6)) * (0.8 + 0.2 * Math.sin(sec * 3 + kk));
				ctx.drawImage(sprite, x - sz, y - sz, sz * 2, sz * 2);
			}
		});
		ctx.restore();
		ctx.save();
		ctx.strokeStyle = E.light ? "rgb(70,110,170)" : "rgb(232,246,255)";
		ctx.lineCap = "round";
		var crystals = Math.max(4, Math.round(8 * k));
		for (var q = 0; q < crystals; q++) {
			var kq = 400 + q, size = 7 + rnd(kq, 1) * 8, spq = 24 + rnd(kq, 2) * 20;
			var cy = (sec * spq + rnd(kq, 3) * (H + 60)) % (H + 60) - 30, cx = rnd(kq, 4) * W + Math.sin(sec * 0.7 + q) * 14 + wind * (cy / H);
			ctx.save();
			ctx.translate(cx, cy);
			ctx.rotate(sec * (0.25 + rnd(kq, 5) * 0.3) * (q % 2 ? 1 : -1) + q);
			ctx.globalAlpha = 0.85;
			ctx.lineWidth = size > 9 ? 1.4 : 1;
			ctx.beginPath();
			for (var a = 0; a < 6; a++) {
				ctx.save();
				ctx.rotate(a * Math.PI / 3);
				ctx.moveTo(0, 0); ctx.lineTo(size, 0);
				ctx.moveTo(size * 0.5, 0); ctx.lineTo(size * 0.78, -size * 0.3);
				ctx.moveTo(size * 0.5, 0); ctx.lineTo(size * 0.78, size * 0.3);
				ctx.moveTo(size * 0.78, 0); ctx.lineTo(size * 0.95, -size * 0.14);
				ctx.moveTo(size * 0.78, 0); ctx.lineTo(size * 0.95, size * 0.14);
				ctx.restore();
			}
			ctx.stroke();
			var gl = Math.pow(Math.max(0, Math.sin(sec * 1.7 + kq)), 12);
			if (gl > 0.05) { ctx.globalAlpha = gl; ctx.fillStyle = E.light ? "#3a6aa8" : "#ffffff"; ctx.fillRect(-1, -1, 2, 2); }
			ctx.restore();
		}
		ctx.restore();
		var pulse = 0.85 + 0.15 * Math.sin(sec / 1.3);
		ctx.save();
		ctx.globalCompositeOperation = E.light ? "multiply" : "screen";
		[[0, 1], [W, -1]].forEach(function (e) {
			var g = ctx.createLinearGradient(e[0], 0, e[0] + e[1] * 34, 0);
			g.addColorStop(0, E.light ? "rgba(150,190,230," + 0.5 * pulse + ")" : "rgba(214,236,255," + 0.24 * pulse + ")");
			g.addColorStop(1, E.light ? "rgba(150,190,230,0)" : "rgba(214,236,255,0)");
			ctx.fillStyle = g;
			ctx.fillRect(e[1] > 0 ? 0 : W - 34, 0, 34, H);
		});
		var top = ctx.createLinearGradient(0, 0, 0, 40);
		top.addColorStop(0, E.light ? "rgba(150,190,230," + 0.45 * pulse + ")" : "rgba(214,236,255," + 0.2 * pulse + ")");
		top.addColorStop(1, "rgba(214,236,255,0)");
		ctx.fillStyle = top;
		ctx.fillRect(0, 0, W, 40);
		ctx.restore();
	};
	EFFECTS.storm = function (ctx, t, E) {
		var n = count(E, 55);
		ctx.strokeStyle = E.light ? "rgba(50,70,110,0.75)" : "rgba(190,210,235,0.5)";
		ctx.lineWidth = 1;
		for (var i = 0; i < n; i++) {
			var ph = ((t * 0.0014 + rnd(i, 1) * 3) % 1), x = rnd(i, 2) * (E.W + 60) - 30 - ph * 30, y = -10 + ph * (E.H + 20);
			ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 12); ctx.stroke();
		}
		var cycle = 5200, lt = t % cycle, a = 0;
		if (lt < 90) a = 0.4 * (1 - lt / 90); else if (lt > 160 && lt < 240) a = 0.28 * (1 - (lt - 160) / 80);
		if (a > 0) {
			ctx.save();
			ctx.globalCompositeOperation = E.light ? "source-over" : "screen";
			ctx.fillStyle = "rgba(225,238,255," + (E.light ? a * 1.4 : a) + ")";
			ctx.fillRect(0, 0, E.W, E.H);
			ctx.restore();
		}
		if (lt < 170) {
			var bolt = Math.floor(t / cycle), x0 = E.W * (0.2 + 0.6 * rnd(bolt, 1)), y0 = 0, pts = [[x0, 0]];
			for (var s = 1; s <= 9; s++) { x0 += (rnd(bolt * 9 + s, 2) - 0.5) * 30; y0 += E.H * 0.05; pts.push([x0, y0]); }
			[[E.light ? "rgba(90,120,200,0.5)" : "rgba(150,190,255,0.5)", 4], ["rgba(255,255,255,0.95)", 1.4]].forEach(function (st) {
				ctx.strokeStyle = st[0]; ctx.lineWidth = st[1]; ctx.lineJoin = "round";
				ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
			});
		}
	};
	// Ink wash: a sumi-e painting. Three ridges of mountains in the mist at the bottom, drifting bands of mist in front of them, and on top a brush that paints an enso, a circle in one stroke with the bristles showing, lifts, and fades. On a dark card the ink is white ink and on a light card it is black. The stroke runs again, somewhere else, every few seconds.
	function inkRidge(ctx, W, by, fn) {
		ctx.beginPath();
		ctx.moveTo(0, by - fn(0));
		for (var px = 6; px <= W; px += 6) ctx.lineTo(px, by - fn(px));
		ctx.lineTo(W, by + 400);
		ctx.lineTo(0, by + 400);
		ctx.closePath();
	}
	EFFECTS.ink = function (ctx, t, E) {
		var W = E.W, H = E.H, ink = E.light ? "14,11,10" : "238,238,246", sec = t / 1000, i, j;
		var ridges = [
			{ y: 0.70, amp: 0.09, a: E.light ? 0.10 : 0.07, f: [0.021, 0.047, 0.11], p: [1.3, 4.1, 2.2] },
			{ y: 0.79, amp: 0.11, a: E.light ? 0.16 : 0.11, f: [0.017, 0.053, 0.09], p: [0.4, 2.8, 5.0] },
			{ y: 0.89, amp: 0.10, a: E.light ? 0.26 : 0.17, f: [0.024, 0.041, 0.13], p: [3.7, 1.1, 0.2] }
		];
		ridges.forEach(function (R, n) {
			var by = H * R.y, amp = H * R.amp;
			var g = ctx.createLinearGradient(0, by - amp, 0, H);
			g.addColorStop(0, rgba(ink, R.a)); g.addColorStop(0.5, rgba(ink, R.a * 0.7)); g.addColorStop(1, rgba(ink, R.a * 0.25));
			ctx.fillStyle = g;
			inkRidge(ctx, W, by, function (px) { return amp * (0.5 * Math.sin(px * R.f[0] + R.p[0]) + 0.32 * Math.sin(px * R.f[1] + R.p[1]) + 0.18 * Math.sin(px * R.f[2] + R.p[2]) + 0.4); });
			ctx.fill();
			var mx = ((sec * (5 + 3 * n) + 90 * n) % (W + 240)) - 120, my = by + amp * 0.35, mg = ctx.createRadialGradient(mx, my, 0, mx, my, 120);
			mg.addColorStop(0, rgba(ink, E.light ? 0.10 : 0.075)); mg.addColorStop(1, rgba(ink, 0));
			ctx.save(); ctx.translate(0, my); ctx.scale(1, 0.22); ctx.translate(0, -my); ctx.fillStyle = mg; ctx.fillRect(mx - 120, my - 120, 240, 240); ctx.restore();
		});
		// The time is shifted so that the still picture of a reduced-motion page shows a finished circle.
		var tt = t + 3000, cyc = 8400, c = Math.floor(tt / cyc), lt = tt % cyc, drawT = 2600, hold = 2800, fadeT = 1700;
		var prog = Math.min(1, lt / drawT); prog = 1 - Math.pow(1 - prog, 1.8);
		var alpha = lt < drawT + hold ? 1 : Math.max(0, 1 - (lt - drawT - hold) / fadeT);
		if (alpha <= 0) return;
		var cx = W * (0.30 + 0.40 * rnd(c, 1)), cy = H * (0.28 + 0.2 * rnd(c, 2)), R = Math.min(W, H) * (0.19 + 0.07 * rnd(c, 3));
		var a0 = rnd(c, 4) * 6.2832, dir = rnd(c, 5) < 0.5 ? 1 : -1, sweep = 1.82 * Math.PI, wmax = R * 0.30, N = 64, B = 9;
		var steps = Math.max(2, Math.ceil(N * prog));
		var bx = cx + Math.cos(a0) * R, by0 = cy + Math.sin(a0) * R, bl = ctx.createRadialGradient(bx, by0, 0, bx, by0, wmax * 1.9);
		bl.addColorStop(0, rgba(ink, 0.2 * alpha)); bl.addColorStop(1, rgba(ink, 0));
		ctx.fillStyle = bl; ctx.fillRect(bx - wmax * 2, by0 - wmax * 2, wmax * 4, wmax * 4);
		ctx.lineCap = "round"; ctx.lineJoin = "round";
		for (j = 0; j < B; j++) {
			var off = (j / (B - 1)) * 2 - 1, drawing = false;
			ctx.strokeStyle = rgba(ink, (0.38 + 0.3 * rnd(c * 31 + j, 7)) * alpha);
			ctx.lineWidth = Math.max(1.2, wmax / B * 1.7);
			for (i = 0; i <= steps; i++) {
				var s = i / N, w = wmax * (0.28 + 0.72 * Math.sin(Math.PI * Math.pow(Math.min(1, s * 0.98 + 0.02), 0.75)));
				var ang = a0 + dir * sweep * s, rr = R + off * w * 0.5 + 2.2 * Math.sin(s * 9 + j);
				if (s > 0.55 && rnd(c * 97 + j * 13 + i, 9) < (s - 0.55) * 1.7 * (0.4 + 0.6 * Math.abs(off))) {
					if (drawing) { ctx.stroke(); drawing = false; }
					continue;
				}
				var px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
				if (!drawing) { ctx.beginPath(); ctx.moveTo(px, py); drawing = true; } else ctx.lineTo(px, py);
			}
			if (drawing) ctx.stroke();
		}
		if (lt > drawT * 0.95) {
			var tipA = a0 + dir * sweep, tx = cx + Math.cos(tipA) * R, ty = cy + Math.sin(tipA) * R, since = Math.min(1, (lt - drawT * 0.95) / 700);
			for (i = 0; i < 7; i++) {
				var da = tipA + dir * (0.25 + 0.5 * rnd(c * 7 + i, 1)) + (rnd(c * 7 + i, 2) - 0.5) * 0.9, dd = since * (10 + 36 * rnd(c * 7 + i, 3));
				ctx.fillStyle = rgba(ink, 0.55 * alpha * (1 - since * 0.4));
				ctx.beginPath(); ctx.arc(tx + Math.cos(da) * dd, ty + Math.sin(da) * dd, 0.8 + 2 * rnd(c * 7 + i, 4), 0, 6.2832); ctx.fill();
			}
		}
	};
	function sparkle(ctx, x, y, s) {
		ctx.fillRect(Math.round(x - s), Math.round(y), s * 2 + 1, 1);
		ctx.fillRect(Math.round(x), Math.round(y - s), 1, s * 2 + 1);
	}
	// Gold dust: the dust that falls and twinkles (as before), now with depth: a warm light on the lower part of the card, big soft gold bokeh circles that rise slowly behind the dust, sparkles with a turning four-point flare, and now and then a glint that streaks across.
	EFFECTS.golddust = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, n = count(E, 44), i;
		ctx.save();
		if (!light) ctx.globalCompositeOperation = "lighter";
		var warm = ctx.createLinearGradient(0, H, 0, H * 0.6);
		warm.addColorStop(0, light ? "rgba(205,150,30,0.2)" : "rgba(255,200,90,0.16)"); warm.addColorStop(1, "rgba(255,200,90,0)");
		ctx.fillStyle = warm; ctx.fillRect(0, H * 0.6, W, H * 0.4);
		for (i = 0; i < 7; i++) {
			var r = 9 + 12 * rnd(i, 11), bx = rnd(i, 12) * W + Math.sin(t / (4000 + 2000 * rnd(i, 13)) + i) * 14, by = H - ((t * (0.006 + 0.006 * rnd(i, 14)) + rnd(i, 15) * H * 1.4) % (H * 1.3)) + 20;
			var life = Math.max(0, Math.min(1, by / H, (H - by) / (H * 0.3))), ba = (0.17 + 0.13 * rnd(i, 16)) * life;
			var bg = ctx.createRadialGradient(bx, by, r * 0.2, bx, by, r);
			bg.addColorStop(0, light ? "rgba(205,150,30," + ba * 0.6 + ")" : "rgba(255,215,120," + ba * 0.6 + ")"); bg.addColorStop(0.85, light ? "rgba(205,150,30," + ba + ")" : "rgba(255,215,120," + ba + ")"); bg.addColorStop(1, "rgba(255,215,120,0)");
			ctx.fillStyle = bg; ctx.fillRect(bx - r, by - r, r * 2, r * 2);
		}
		for (i = 0; i < n; i++) {
			var x = ((rnd(i, 1) * W + t * 0.004 * (rnd(i, 2) - 0.3)) % W + W) % W, y = ((rnd(i, 3) * H + t * 0.006 * (0.3 + rnd(i, 4))) % H);
			var a = Math.pow(Math.max(0, Math.sin(t / (500 + 500 * rnd(i, 5)) + rnd(i, 6) * 6.28)), 2);
			ctx.fillStyle = (light ? "rgba(194,138,26," : "rgba(255,217,120,") + (0.25 + 0.75 * a) + ")";
			ctx.fillRect(Math.round(x), Math.round(y), 1.6, 1.6);
			if (a > 0.45 && rnd(i, 7) < 0.55) {
				var sz = 3 + 5 * a, rot = t / 1800 + i, gl = ctx.createRadialGradient(x, y, 0, x, y, sz * 1.6);
				gl.addColorStop(0, light ? "rgba(200,140,20," + 0.5 * a + ")" : "rgba(255,230,150," + 0.5 * a + ")"); gl.addColorStop(1, "rgba(255,230,150,0)");
				ctx.fillStyle = gl; ctx.fillRect(x - sz * 1.6, y - sz * 1.6, sz * 3.2, sz * 3.2);
				ctx.strokeStyle = (light ? "rgba(170,115,10," : "rgba(255,244,200,") + a + ")"; ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x - Math.cos(rot) * sz, y - Math.sin(rot) * sz); ctx.lineTo(x + Math.cos(rot) * sz, y + Math.sin(rot) * sz);
				ctx.moveTo(x - Math.cos(rot + 1.5708) * sz * 0.6, y - Math.sin(rot + 1.5708) * sz * 0.6); ctx.lineTo(x + Math.cos(rot + 1.5708) * sz * 0.6, y + Math.sin(rot + 1.5708) * sz * 0.6);
				ctx.stroke();
			}
		}
		var sc = (t + 1500) % 6500;
		if (sc < 700) {
			var sp = sc / 700, seed = Math.floor((t + 1500) / 6500), sx = W * (0.1 + 0.4 * rnd(seed, 21)) + sp * W * 0.45, sy = H * (0.12 + 0.3 * rnd(seed, 22)) + sp * H * 0.3, sa = Math.sin(sp * Math.PI);
			var sg = ctx.createLinearGradient(sx - 46, sy - 30, sx, sy);
			sg.addColorStop(0, "rgba(255,224,140,0)"); sg.addColorStop(1, light ? "rgba(200,140,20," + 0.8 * sa + ")" : "rgba(255,240,190," + 0.9 * sa + ")");
			ctx.strokeStyle = sg; ctx.lineWidth = 1.6; ctx.lineCap = "round";
			ctx.beginPath(); ctx.moveTo(sx - 46, sy - 30); ctx.lineTo(sx, sy); ctx.stroke();
		}
		ctx.restore();
	};
	// Blood moon: a red sky. A big moon with a lit rim and dark seas hangs in the top corner, a halo of red light spills from it over the card, the whole card is tinted red and darker at the edges, thin clouds cross the moon, and now and then a crow flies over it.
	EFFECTS.bloodmoon = function (ctx, t, E) {
		var W = E.W, H = E.H, light = E.light, pulse = 0.5 + 0.5 * Math.sin(t / 2200), i;
		var r = Math.min(W, H) * 0.2, mx = W * 0.72, my = H * 0.21;
		ctx.save();
		ctx.globalCompositeOperation = light ? "multiply" : "screen";
		var v = ctx.createRadialGradient(W * 0.5, H * 0.45, Math.min(W, H) * 0.18, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
		v.addColorStop(0, light ? "rgba(255,205,195,0.35)" : "rgba(130,12,12,0.22)");
		v.addColorStop(1, light ? "rgba(185,45,40," + (0.5 + 0.08 * pulse) + ")" : "rgba(200,22,22," + (0.46 + 0.1 * pulse) + ")");
		ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
		var h = ctx.createRadialGradient(mx, my, r * 0.8, mx, my, r * 5.2);
		h.addColorStop(0, light ? "rgba(225,70,55,0.55)" : "rgba(255,60,50," + (0.52 + 0.12 * pulse) + ")");
		h.addColorStop(0.4, light ? "rgba(225,70,55,0.22)" : "rgba(235,40,40,0.2)");
		h.addColorStop(1, "rgba(220,40,40,0)");
		ctx.fillStyle = h; ctx.fillRect(mx - r * 5.2, my - r * 5.2, r * 10.4, r * 10.4);
		ctx.restore();
		ctx.save();
		ctx.beginPath(); ctx.arc(mx, my, r, 0, 6.2832); ctx.clip();
		var d = ctx.createRadialGradient(mx - r * 0.35, my - r * 0.35, r * 0.1, mx, my, r * 1.05);
		d.addColorStop(0, "#ff8f78"); d.addColorStop(0.55, "#d9382c"); d.addColorStop(1, "#6e0c10");
		ctx.globalAlpha = light ? 0.8 : 0.82; ctx.fillStyle = d; ctx.fillRect(mx - r, my - r, r * 2, r * 2);
		ctx.globalAlpha = 1;
		for (i = 0; i < 7; i++) {
			ctx.fillStyle = "rgba(70,4,8," + (0.2 + 0.18 * rnd(i, 3)) + ")";
			ctx.beginPath(); ctx.ellipse(mx + (rnd(i, 1) - 0.5) * r * 1.2, my + (rnd(i, 2) - 0.5) * r * 1.2, r * (0.1 + 0.16 * rnd(i, 4)), r * (0.07 + 0.12 * rnd(i, 5)), rnd(i, 6) * 3, 0, 6.2832); ctx.fill();
		}
		ctx.restore();
		ctx.strokeStyle = "rgba(255,175,150," + (0.55 + 0.2 * pulse) + ")"; ctx.lineWidth = 1.4;
		ctx.beginPath(); ctx.arc(mx, my, r, 0, 6.2832); ctx.stroke();
		for (i = 0; i < 3; i++) {
			var cp = ((t / (14000 + 5000 * i) + i * 0.37) % 1), cxx = -80 + cp * (W + 160), cyy = my + (rnd(i, 7) - 0.5) * r * 1.6, ww = 70 + 50 * rnd(i, 8);
			var cg = ctx.createRadialGradient(cxx, cyy, 0, cxx, cyy, ww);
			cg.addColorStop(0, "rgba(38,0,6," + (0.5 * Math.sin(cp * Math.PI)) + ")"); cg.addColorStop(1, "rgba(38,0,6,0)");
			ctx.save(); ctx.translate(cxx, cyy); ctx.scale(1, 0.16); ctx.translate(-cxx, -cyy); ctx.fillStyle = cg; ctx.fillRect(cxx - ww, cyy - ww, ww * 2, ww * 2); ctx.restore();
		}
		var cl = (t + 2000) % 11000;
		if (cl < 4600) {
			var cpp = cl / 4600, bx = -24 + cpp * (W + 48), by = my + r * 0.2 + Math.sin(cpp * 5) * 7 - cpp * 14, flap = Math.sin(t / 85), wing = 11 + 2 * flap;
			ctx.save(); ctx.translate(bx, by);
			ctx.strokeStyle = "rgba(16,0,2,0.95)"; ctx.fillStyle = "rgba(16,0,2,0.95)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
			ctx.beginPath(); ctx.moveTo(-wing, -4 * flap - 2); ctx.quadraticCurveTo(-wing * 0.45, -5 * flap - 4, 0, 0); ctx.quadraticCurveTo(wing * 0.45, -5 * flap - 4, wing, -4 * flap - 2); ctx.stroke();
			ctx.beginPath(); ctx.ellipse(0, 1, 3.2, 1.8, 0, 0, 6.2832); ctx.fill();
			ctx.restore();
		}
	};
	// Chains: a sealed card. Two heavy chains hang from iron plates at the top corners and swing on a pendulum (the lower links move more), links turn face-on and side-on in turn with a lit edge, a glint runs down each chain every few seconds, and each chain ends in a small padlock.
	function chainLink(ctx, x, y, face, steel, light, edge, glint) {
		if (face) {
			ctx.lineWidth = 3.6; ctx.strokeStyle = edge;
			ctx.beginPath(); ctx.ellipse(x, y + 4, 3.9, 5, 0, 0, 6.2832); ctx.stroke();
			ctx.lineWidth = 2; ctx.strokeStyle = steel;
			ctx.beginPath(); ctx.ellipse(x, y + 4, 3.9, 5, 0, 0, 6.2832); ctx.stroke();
			ctx.lineWidth = 0.9; ctx.strokeStyle = light;
			ctx.beginPath(); ctx.arc(x, y + 4, 4, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
		} else {
			ctx.fillStyle = edge; ctx.fillRect(Math.round(x - 2), Math.round(y), 4, 8);
			ctx.fillStyle = steel; ctx.fillRect(Math.round(x - 1), Math.round(y + 1), 2, 6);
			ctx.fillStyle = light; ctx.fillRect(Math.round(x - 1), Math.round(y + 1), 1, 6);
		}
		if (glint > 0.05) { ctx.fillStyle = "rgba(255,255,255," + Math.min(1, glint) + ")"; ctx.fillRect(Math.round(x) - 1, Math.round(y + 3), 3, 3); }
	}
	EFFECTS.chains = function (ctx, t, E) {
		var W = E.W, H = E.H, len = H * 0.52;
		var steel = E.light ? "#5b616b" : "#aab1bd", hi = E.light ? "#9aa2ae" : "#f0f4fa", edge = E.light ? "#16181c" : "#07080a", plate = E.light ? "#3a3d44" : "#5d636e";
		ctx.save();
		ctx.lineCap = "round";
		[[11, 0], [W - 11, 1]].forEach(function (c) {
			var x0 = c[0], side = c[1], glintAt = ((t / 2800 + side * 0.45) % 1.7) - 0.1;
			for (var y = 6, k = 0; y < len; y += 7, k++) {
				var u = y / len, swing = Math.sin(t / 1300 + side * 1.9) * Math.pow(u, 1.5) * 6 + Math.sin(t / 470 + y / 26 + side) * 0.7 * u;
				chainLink(ctx, x0 + swing * (side ? -1 : 1), y, k % 2 === 0, steel, hi, edge, 1 - Math.abs(u - glintAt) / 0.07);
			}
			var uu = 1, sw = Math.sin(t / 1300 + side * 1.9) * 6 * (side ? -1 : 1), lx = x0 + sw, ly = len + 4, tilt = Math.sin(t / 1300 + side * 1.9) * 0.12 * (side ? -1 : 1);
			ctx.save(); ctx.translate(lx, ly); ctx.rotate(tilt);
			ctx.strokeStyle = edge; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, 4, 5, Math.PI, 0); ctx.stroke();
			ctx.strokeStyle = steel; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, 4, 5, Math.PI, 0); ctx.stroke();
			ctx.fillStyle = edge; ctx.fillRect(-7, 4, 14, 11);
			ctx.fillStyle = E.light ? "#8a6a2a" : "#c9a24c"; ctx.fillRect(-6, 5, 12, 9);
			ctx.fillStyle = hi; ctx.fillRect(-6, 5, 12, 2);
			ctx.fillStyle = edge; ctx.fillRect(-1, 8, 2, 4);
			ctx.restore();
		});
		// the plates the chains hang from
		[[2, 0], [W - 20, 1]].forEach(function (c) {
			ctx.fillStyle = edge; ctx.fillRect(c[0] - 1, 0, 20, 12);
			ctx.fillStyle = plate; ctx.fillRect(c[0], 0, 18, 10);
			ctx.fillStyle = hi; ctx.fillRect(c[0], 0, 18, 1);
			ctx.fillStyle = edge; ctx.fillRect(c[0] + 2, 3, 2, 2); ctx.fillRect(c[0] + 14, 3, 2, 2);
		});
		ctx.restore();
	};
	// ---- frame animations ----
	// The corner marks of the seal frame, drawn for all four corners
	function cornerMarks(ctx, W, H, ox, oy) {
		ctx.fillRect(ox, oy, 18, 2); ctx.fillRect(ox, oy + 2, 2, 16);
		ctx.fillRect(W - ox - 18, oy, 18, 2); ctx.fillRect(W - ox - 2, oy + 2, 2, 16);
		ctx.fillRect(ox, H - oy - 2, 18, 2); ctx.fillRect(ox, H - oy - 18, 2, 16);
		ctx.fillRect(W - ox - 18, H - oy - 2, 18, 2); ctx.fillRect(W - ox - 2, H - oy - 18, 2, 16);
	}
	FRAME_EFFECTS.seals = function (ctx, t, E) {
		// the scroll has its rods at the top and the bottom, so its marks sit on the paper under them
		var ox = E.st.frame === "scroll" ? 10 : 0, oy = E.st.frame === "scroll" ? 18 : 0;
		var corners = [[7 + ox, 7 + oy], [E.W - 7 - ox, 7 + oy], [7 + ox, E.H - 7 - oy], [E.W - 7 - ox, E.H - 7 - oy]];
		corners.forEach(function (c, k) {
			var a = 0.5 + 0.5 * Math.sin(t / 650 + k * 1.57);
			var g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 20);
			g.addColorStop(0, CS.alpha(E.edge, (E.light ? 0.85 : 0.55) * a)); g.addColorStop(1, CS.alpha(E.edge, 0));
			ctx.save();
			if (!E.light) ctx.globalCompositeOperation = "lighter";
			ctx.fillStyle = g;
			ctx.fillRect(c[0] - 20, c[1] - 20, 40, 40);
			ctx.restore();
		});
		var b = 0.5 + 0.5 * Math.sin(t / 650);
		ctx.fillStyle = CS.alpha(CS.mix(E.edge, E.light ? "#000000" : "#ffffff", 0.35), 0.55 + 0.4 * b);
		cornerMarks(ctx, E.W, E.H, ox, oy);
	};
	FRAME_EFFECTS.pulse = function (ctx, t, E) {
		var cx = E.W - (E.st.frame === "scroll" ? 20 : 8), cy = E.H - (E.st.frame === "scroll" ? 26 : 8), ph = (t % 2000) / 2000, glow = 0.5 + 0.5 * Math.sin(t / 320);
		ctx.save();
		if (!E.light) ctx.globalCompositeOperation = "lighter";
		var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18);
		g.addColorStop(0, CS.alpha(E.edge, 0.5 * glow + 0.2)); g.addColorStop(1, CS.alpha(E.edge, 0));
		ctx.fillStyle = g; ctx.fillRect(cx - 18, cy - 18, 36, 36);
		ctx.strokeStyle = CS.alpha(E.edge, (1 - ph) * 0.8);
		ctx.lineWidth = 1.5;
		ctx.beginPath(); ctx.arc(cx, cy, 6 + 14 * ph, 0, 6.2832); ctx.stroke();
		ctx.restore();
		ctx.fillStyle = E.accent;
		ctx.beginPath(); ctx.moveTo(cx, cy - 7); ctx.lineTo(cx + 7, cy); ctx.lineTo(cx, cy + 7); ctx.lineTo(cx - 7, cy); ctx.closePath(); ctx.fill();
		ctx.fillStyle = CS.mix(E.edge, "#ffffff", 0.3 + 0.4 * glow);
		ctx.beginPath(); ctx.moveTo(cx, cy - 3.5); ctx.lineTo(cx + 3.5, cy); ctx.lineTo(cx, cy + 3.5); ctx.lineTo(cx - 3.5, cy); ctx.closePath(); ctx.fill();
	};
	// A point on the rectangle inset from the card edge, d pixels along its way round
	function onRect(d, W, H, m) {
		var w = W - 2 * m, h = H - 2 * m, per = 2 * (w + h);
		d = ((d % per) + per) % per;
		if (d < w) return [m + d, m];
		d -= w;
		if (d < h) return [W - m, m + d];
		d -= h;
		if (d < w) return [W - m - d, H - m];
		d -= w;
		return [m, H - m - d];
	}
	FRAME_EFFECTS.shimmer = function (ctx, t, E) {
		if (E.st.frame === "scroll") {
			var u = (t % 3400) / 3400, x = -50 + u * (E.W + 100);
			[0, E.H - 16].forEach(function (y) {
				var g = ctx.createLinearGradient(x - 40, 0, x + 40, 0);
				g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,0.7)"); g.addColorStop(1, "rgba(255,255,255,0)");
				ctx.fillStyle = g;
				ctx.fillRect(6, y, E.W - 12, 16);
			});
			return;
		}
		var per = 2 * (E.W + E.H - 20), head = (t / 3200 % 1) * per, steps = 56;
		ctx.save();
		if (!E.light) ctx.globalCompositeOperation = "lighter";
		ctx.lineCap = "round";
		for (var i = 0; i < steps; i++) {
			var a = onRect(head - i * 3, E.W, E.H, 5), b = onRect(head - (i + 1) * 3.5, E.W, E.H, 5), f = 1 - i / steps;
			ctx.strokeStyle = E.light ? CS.alpha(E.accent, 0.7 * f * f) : CS.alpha(CS.mix(E.edge, "#ffffff", 0.5), 0.8 * f * f);
			ctx.lineWidth = 1.5 + 3.5 * f;
			ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
		}
		ctx.restore();
	};
	FRAME_EFFECTS.burn = function (ctx, t, E) {
		var m = 6, per = 2 * (E.W + E.H - 2 * m), n = Math.min(110, Math.round(per / 7)), step = per / n;
		ctx.save();
		if (!E.light) ctx.globalCompositeOperation = "lighter";
		for (var i = 0; i < n; i++) {
			var d = i * step, p = onRect(d, E.W, E.H, m), q = onRect(d + 2, E.W, E.H, m);
			var dx = q[0] - p[0], dy = q[1] - p[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
			var nx = -dy / l, ny = dx / l;
			var cxm = E.W / 2 - p[0], cym = E.H / 2 - p[1];
			if (nx * cxm + ny * cym < 0) { nx = -nx; ny = -ny; }
			var f = 0.5 + 0.5 * Math.sin(t / 130 + i * 1.7 + rnd(i, 1) * 6), h = 6 + 12 * f * (0.4 + rnd(i, 2)), w = 5;
			var tx = p[0] + nx * h + (dx / l) * Math.sin(t / 140 + i) * 2, ty = p[1] + ny * h + (dy / l) * Math.sin(t / 140 + i) * 2;
			[[w, 1, E.light ? "rgba(225,70,15,0.55)" : "rgba(255,90,20,0.5)"], [w * 0.55, 0.62, E.light ? "rgba(255,185,50,0.7)" : "rgba(255,200,80,0.55)"]].forEach(function (L) {
				ctx.fillStyle = L[2];
				ctx.beginPath();
				ctx.moveTo(p[0] - (dx / l) * L[0], p[1] - (dy / l) * L[0]);
				ctx.quadraticCurveTo(p[0] + nx * h * 0.4 * L[1], p[1] + ny * h * 0.4 * L[1], p[0] + (tx - p[0]) * L[1], p[1] + (ty - p[1]) * L[1]);
				ctx.quadraticCurveTo(p[0] + nx * h * 0.4 * L[1], p[1] + ny * h * 0.4 * L[1], p[0] + (dx / l) * L[0], p[1] + (dy / l) * L[0]);
				ctx.closePath();
				ctx.fill();
			});
		}
		ctx.restore();
	};

	// ---- the layer: what is drawn over one card ----
	// o: W, H (the card), scale (device pixels per card pixel), st (a clean style), d (the card data), T (the colours), aura {x, y, w, h, fade} and sprite(ctx) that draws the portrait sprite in card coordinates (for the aura mask)
	function makeLayer(o) {
		var fx = EFFECTS[o.st.fx], ff = FRAME_EFFECTS[o.st.fxFrame];
		if (!fx && !ff) return null;
		var E = { W: o.W, H: o.H, light: o.T.light, accent: o.T.accent, edge: o.T.edge, st: o.st, d: o.d, pointer: { x: 0.5, y: 0.4 } };
		var layer = { tilt: o.st.fx === "holo" || o.st.fx === "foil", dead: false };
		var ac = null, actx = null, mask = null;
		if (fx && fx.aura && o.aura) {
			var a = o.aura;
			ac = document.createElement("canvas");
			ac.width = Math.max(1, Math.round(a.w * o.scale));
			ac.height = Math.max(1, Math.round(a.h * o.scale));
			actx = ac.getContext("2d");
			mask = document.createElement("canvas");
			mask.width = ac.width; mask.height = ac.height;
			var mctx = mask.getContext("2d");
			mctx.scale(o.scale, o.scale);
			mctx.translate(-a.x, -a.y);
			mctx.imageSmoothingEnabled = false;
			if (o.sprite) o.sprite(mctx);
		}
		layer.paint = function (ctx, t, pointer) {
			if (layer.dead) return;
			E.pointer = pointer;
			ctx.save();
			try {
				CS.clipShape(ctx, o.st, o.W, o.H);
				if (fx && fx.aura) {
					if (ac) {
						var a = o.aura, ev = { W: o.W, H: o.H, w: a.w, h: a.h, light: E.light };
						actx.setTransform(1, 0, 0, 1, 0, 0);
						actx.clearRect(0, 0, ac.width, ac.height);
						actx.scale(o.scale, o.scale);
						actx.save();
						fx(actx, t, ev);
						actx.restore();
						actx.setTransform(1, 0, 0, 1, 0, 0);
						actx.globalCompositeOperation = "destination-out";
						actx.drawImage(mask, 0, 0);
						if (a.fade) {
							var fg = actx.createLinearGradient(0, ac.height - a.fade * o.scale, 0, ac.height);
							fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(1, "rgba(0,0,0,1)");
							actx.fillStyle = fg;
							actx.fillRect(0, ac.height - a.fade * o.scale, ac.width, a.fade * o.scale);
						}
						actx.globalCompositeOperation = "source-over";
						ctx.save();
						ctx.globalCompositeOperation = E.light ? "source-over" : "lighter";
						ctx.drawImage(ac, a.x, a.y, a.w, a.h);
						ctx.restore();
					}
				} else if (fx) {
					ctx.save();
					fx(ctx, t, E);
					ctx.restore();
				}
				if (ff) {
					ctx.save();
					ff(ctx, t, E);
					ctx.restore();
				}
			} catch (e) { // a fault in one effect must not take the card down with it
				layer.dead = true;
				if (window.console) console.error("Card effect failed:", e);
			}
			ctx.restore();
		};
		return layer;
	}

	// ---- the loop ----
	var jobs = [], raf = 0;
	var reduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
	function wantsStill() { return !!(reduced && reduced.matches); }
	function live(j) { return !j.stopped && j.visible(); }
	function ensure() {
		if (!raf && !document.hidden && jobs.some(live)) raf = requestAnimationFrame(tick);
	}
	function tick(now) {
		raf = 0;
		if (document.hidden) return;
		var any = false;
		jobs.forEach(function (j) {
			if (!live(j)) return;
			any = true;
			if (j.gap && now - j.last < j.gap) return;
			j.last = now;
			try { j.paint(now); } catch (e) { j.stopped = true; if (window.console) console.error("Card animation failed:", e); }
		});
		jobs = jobs.filter(function (j) { return !j.stopped; });
		if (any) raf = requestAnimationFrame(tick);
	}
	document.addEventListener("visibilitychange", ensure);

	// The pointer of a canvas (read in the card's own untilted coordinates) and the tilt of a holo or foil card
	function pointerFor(canvas) {
		var s = canvas.__cardfx;
		if (s) return s;
		s = canvas.__cardfx = { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, over: false, tilt: false, tiltDeg: TILT_DEGREES, last: -1 };
		canvas.addEventListener("mousemove", function (e) {
			s.over = true;
			s.tx = Math.min(1, Math.max(0, e.offsetX / canvas.offsetWidth));
			s.ty = Math.min(1, Math.max(0, e.offsetY / canvas.offsetHeight));
			if (s.tilt) {
				canvas.style.imageRendering = "auto"; // the page asks for "pixelated", which turns a tilted edge into stairs
				canvas.style.transform = "perspective(900px) rotateX(" + ((0.5 - s.ty) * 2 * s.tiltDeg).toFixed(2) + "deg) rotateY(" + ((s.tx - 0.5) * 2 * s.tiltDeg).toFixed(2) + "deg)";
			}
		});
		canvas.addEventListener("mouseleave", function () {
			s.over = false;
			if (s.tilt) { canvas.style.imageRendering = ""; canvas.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)"; }
		});
		return s;
	}

	// Shows a card on a canvas and animates it.
	// o: canvas, ctx (the canvas context with its scale set), W, H (the size of the canvas in card pixels), scale (device pixels per card pixel), drawStatic(ctx) (draws the card, ctx scaled), layer (from makeLayer, or null, or a function that returns it: it is called after drawStatic), tiltDeg, fps (a lower rate for small pictures), visible() (false while it is out of view)
	// It returns {stop()}. Without a layer, or when the system asks for reduced motion, the card is drawn once.
	function animate(o) {
		var staticCanvas = document.createElement("canvas");
		staticCanvas.width = o.canvas.width;
		staticCanvas.height = o.canvas.height;
		var sctx = staticCanvas.getContext("2d");
		sctx.scale(o.scale, o.scale);
		sctx.imageSmoothingEnabled = false;
		o.drawStatic(sctx);
		var layer = typeof o.layer === "function" ? o.layer() : o.layer, ps = pointerFor(o.canvas);
		var still = !layer || wantsStill();
		ps.tilt = !!(layer && layer.tilt && !still);
		ps.tiltDeg = o.tiltDeg || TILT_DEGREES;
		o.canvas.style.transition = ps.tilt ? "transform 0.1s ease-out" : "";
		if (!ps.tilt) { o.canvas.style.transform = ""; o.canvas.style.imageRendering = ""; }

		function paint(now) {
			var ctx = o.ctx;
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, o.canvas.width, o.canvas.height);
			ctx.drawImage(staticCanvas, 0, 0);
			ctx.restore();
			if (!layer) return;
			if (now !== ps.last) {
				ps.last = now;
				if (!ps.over) { ps.tx = 0.5 + 0.34 * Math.sin(now / 2100); ps.ty = 0.5 + 0.3 * Math.sin(now / 1700 + 1); }
				ps.x += (ps.tx - ps.x) * 0.14;
				ps.y += (ps.ty - ps.y) * 0.14;
			}
			layer.paint(ctx, now, ps);
		}
		var job = { stopped: false, last: 0, gap: o.fps ? 1000 / o.fps : 0, visible: o.visible || function () { return true; }, paint: paint };
		if (still) {
			paint(STILL_T);
		} else {
			paint(STILL_T);
			jobs.push(job);
			ensure();
		}
		return {
			stop: function () { job.stopped = true; },
			wake: ensure
		};
	}

	return { animate: animate, makeLayer: makeLayer, wantsStill: wantsStill, ensure: ensure, EFFECTS: EFFECTS, FRAME_EFFECTS: FRAME_EFFECTS };
})();
