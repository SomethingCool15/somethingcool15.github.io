window.TechniqueEffects = (function () {
	function rnd(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
	function rgba(hex, a) {
		var n = parseInt(hex.slice(1), 16);
		return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
	}

	var effects = {
		spin: {
			blend: "screen",
			draw: function (ctx, w, h, t, c) {
				var g;
				if (ctx.createConicGradient) {
					g = ctx.createConicGradient(t / 1700, w / 2, h / 2);
					g.addColorStop(0, rgba(c, 0));
					g.addColorStop(0.06, rgba(c, 0.5));
					g.addColorStop(0.14, rgba(c, 1));
					g.addColorStop(0.19, "rgba(255,255,255,1)");
					g.addColorStop(0.3, rgba(c, 0));
					g.addColorStop(0.56, rgba(c, 0));
					g.addColorStop(0.66, rgba(c, 0.7));
					g.addColorStop(0.74, rgba(c, 0));
					g.addColorStop(1, rgba(c, 0));
				} else {
					g = rgba(c, 0.55 + 0.35 * Math.sin(t / 500)); // a browser without conic gradients gets a border that pulses instead of one that circles
				}
				ctx.shadowColor = c;
				ctx.shadowBlur = 16 + 8 * Math.sin(t / 420);
				ctx.strokeStyle = g;
				ctx.lineWidth = 4;
				ctx.strokeRect(2, 2, w - 4, h - 4);
				ctx.strokeRect(2, 2, w - 4, h - 4);
			}
		},

		glitch: {
			blend: "normal", over: true, // drawn over the text, so the text tears too
			draw: function (ctx, w, h, t, c, p, card) {
				var period = 2800, into = t % period, burst = Math.floor(t / period);
				if (into > 260) return;
				var k = card.width / w, bands = 5 + Math.floor(rnd(burst, 9) * 4);
				for (var i = 0; i < bands; i++) {
					if (rnd(burst * 7 + i, 5) < 0.2 + (into % 90 > 45 ? 0.3 : 0)) continue;
					var y = rnd(burst * 11 + i, 1) * h, bh = 5 + rnd(burst * 11 + i, 2) * 30, dx = (rnd(burst * 11 + i, 3) - 0.5) * 46;
					ctx.globalCompositeOperation = "source-over";
					ctx.filter = "none";
					ctx.drawImage(card, 0, y * k, card.width, bh * k, dx, y, w, bh);
					ctx.globalCompositeOperation = "screen";
					ctx.globalAlpha = 0.55;
					ctx.filter = "sepia(1) hue-rotate(-60deg) saturate(6)";
					ctx.drawImage(card, 0, y * k, card.width, bh * k, dx - 5, y, w, bh);
					ctx.filter = "sepia(1) hue-rotate(150deg) saturate(6)";
					ctx.drawImage(card, 0, y * k, card.width, bh * k, dx + 5, y, w, bh);
					ctx.globalAlpha = 1;
					ctx.filter = "none";
				}
			}
		},

		scan: {
			blend: "normal",
			draw: function (ctx, w, h, t, c) {
				ctx.globalCompositeOperation = "screen";
				ctx.fillStyle = rgba(c, 0.13);
				for (var y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
				var by = ((t / 3600) % 1) * (h + 140) - 70;
				var g = ctx.createLinearGradient(0, by - 70, 0, by + 70);
				g.addColorStop(0, rgba(c, 0));
				g.addColorStop(0.5, rgba(c, 0.24));
				g.addColorStop(0.52, "rgba(255,255,255,0.14)");
				g.addColorStop(1, rgba(c, 0));
				ctx.fillStyle = g;
				ctx.fillRect(0, by - 70, w, 140);
				ctx.fillStyle = "rgba(255,255,255," + (0.01 + 0.04 * rnd(Math.floor(t / 70), 4)) + ")";
				ctx.fillRect(0, 0, w, h);
			}
		},

		haze: {
			blend: "normal",
			draw: function (ctx, w, h, t, c, p, card) {
				var k = card.width / w, y0 = h * 0.3, step = 2;
				ctx.globalCompositeOperation = "screen";
				ctx.globalAlpha = 0.22;
				for (var y = y0; y < h; y += step) {
					var ramp = (y - y0) / (h - y0);
					var dx = Math.sin(t / 240 + y / 8) * 5 * ramp + Math.sin(t / 530 + y / 21) * 2.5 * ramp;
					ctx.drawImage(card, 0, y * k, card.width, step * k, dx, y - 2 * ramp, w, step);
				}
				ctx.globalAlpha = 1;
				var g = ctx.createLinearGradient(0, h * 0.6, 0, h);
				g.addColorStop(0, rgba(c, 0));
				g.addColorStop(1, rgba(c, 0.2));
				ctx.globalCompositeOperation = "screen";
				ctx.fillStyle = g;
				ctx.fillRect(0, h * 0.6, w, h * 0.4);
			}
		},

		unseal: {
			blend: "normal", once: true,
			draw: function (ctx, w, h, t, c) {
				var dur = 3000, ph = Math.min(1, t / dur), open = Math.min(1, Math.max(0, (ph - 0.16) / 0.62)), e = 1 - Math.pow(1 - open, 3);
				var cx = w - 40, cy = 42, R = Math.sqrt(w * w + h * h) * e;
				if (open < 1) {
					ctx.fillStyle = "rgb(8,10,14)";
					ctx.fillRect(0, 0, w, h);
					ctx.globalCompositeOperation = "destination-out";
					ctx.beginPath();
					ctx.arc(cx, cy, R, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalCompositeOperation = "source-over";
				}
				var flare = Math.max(0, 1 - Math.abs(open - 0.55) / 0.35);
				var sa = Math.min(1, 0.42 + 0.5 * (1 - open) + 0.35 * flare), fx0 = w * 0.42, fy0 = h * 0.56, R0 = Math.min(h * 0.42, 150);
				ctx.save(); ctx.translate(fx0, fy0);
				ctx.shadowColor = c; ctx.shadowBlur = 5 + 5 * (1 - open) + 6 * flare;
				[1, 0.78, 0.5].forEach(function (rk, ri) {
					ctx.save(); ctx.rotate(t / 3000 * (ri % 2 ? -1 : 1));
					ctx.strokeStyle = rgba(c, 0.8 * sa); ctx.lineWidth = ri === 0 ? 1.8 : 1.2;
					ctx.beginPath(); ctx.arc(0, 0, R0 * rk, 0, Math.PI * 2); ctx.stroke();
					for (var tk = 0; tk < 36; tk++) { ctx.rotate(Math.PI * 2 / 36); ctx.beginPath(); ctx.moveTo(R0 * rk - (tk % 3 ? 4 : 9), 0); ctx.lineTo(R0 * rk, 0); ctx.stroke(); }
					ctx.restore();
				});
				ctx.shadowBlur = 0;
				ctx.rotate(-t / 2200);
				ctx.strokeStyle = rgba(c, 0.7 * sa); ctx.lineWidth = 1.2;
				for (var sq = 0; sq < 2; sq++) { ctx.rotate(Math.PI / 4); ctx.strokeRect(-R0 * 0.36, -R0 * 0.36, R0 * 0.72, R0 * 0.72); }
				ctx.beginPath(); ctx.moveTo(-R0 * 0.5, 0); ctx.lineTo(R0 * 0.5, 0); ctx.moveTo(0, -R0 * 0.5); ctx.lineTo(0, R0 * 0.5); ctx.stroke();
				ctx.restore();
				ctx.globalCompositeOperation = "screen";
				if (open > 0 && open < 1) {
					ctx.shadowColor = c;
					ctx.shadowBlur = 18;
					ctx.strokeStyle = rgba(c, 1 - open * 0.6);
					ctx.lineWidth = 5 * (1 - open) + 1;
					ctx.beginPath();
					ctx.arc(cx, cy, R, 0, Math.PI * 2);
					ctx.stroke();
				}
				if (open === 0) {
					ctx.shadowColor = c;
					ctx.shadowBlur = 16;
					ctx.strokeStyle = rgba(c, 0.5 + 0.4 * Math.sin(t / 200));
					ctx.lineWidth = 2;
					ctx.beginPath();
					ctx.arc(cx, cy, 24, 0, Math.PI * 2);
					ctx.stroke();
				}
				ctx.globalCompositeOperation = "source-over";
			}
		},

		foil: {
			blend: "normal", tilt: true,
			draw: function (ctx, w, h, t, c, p) {
				var px = p.x * w, py = p.y * h;
				ctx.globalCompositeOperation = "color-dodge";
				ctx.globalAlpha = 0.16;
				var slide = (Math.sin(t / 2600) * 0.5 + 0.5) * w * 1.2 + (p.x - 0.5) * w;
				var band = ctx.createLinearGradient(-w * 0.4 + slide, 0, w * 1.6 + slide, h * 1.15);
				var stops = ["#ff0080", "#ff8c00", "#40e0d0", "#7b68ee", "#ff0080", "#ff8c00", "#40e0d0", "#7b68ee", "#ff0080"];
				for (var i = 0; i < stops.length; i++) band.addColorStop(i / (stops.length - 1), stops[i]);
				ctx.fillStyle = band;
				ctx.fillRect(0, 0, w, h);
				ctx.globalCompositeOperation = "screen";
				ctx.globalAlpha = 0.07;
				ctx.strokeStyle = "#ffffff";
				ctx.beginPath();
				for (var gx = 0; gx < w; gx += 4) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); }
				for (var gy = 0; gy < h; gy += 4) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); }
				ctx.stroke();
				ctx.globalAlpha = 0.34;
				var glare = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.5);
				glare.addColorStop(0, "rgba(255,255,255,0.9)");
				glare.addColorStop(1, "rgba(255,255,255,0)");
				ctx.fillStyle = glare;
				ctx.fillRect(0, 0, w, h);
				for (var k = 0; k < 40; k++) {
					var sx = rnd(k, 1) * w, sy = rnd(k, 2) * h, near = Math.max(0, 1 - Math.hypot(sx - px, sy - py) / (Math.max(w, h) * 0.6));
					var glint = Math.pow(Math.max(0, Math.sin(t / 420 + rnd(k, 3) * 6.28)), 6) * (0.2 + 0.8 * near);
					if (glint < 0.05) continue;
					ctx.globalAlpha = Math.min(1, glint);
					ctx.fillStyle = "#ffffff";
					var s = 2 + rnd(k, 4) * 3;
					ctx.fillRect(sx - s, sy - 0.5, s * 2, 1);
					ctx.fillRect(sx - 0.5, sy - s, 1, s * 2);
				}
				ctx.globalAlpha = 1;
			}
		}
	};



	var snowSprite = null;
	function flakeSprite() {
		if (snowSprite) return snowSprite;
		snowSprite = document.createElement("canvas");
		snowSprite.width = snowSprite.height = 32;
		var s = snowSprite.getContext("2d"), g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
		g.addColorStop(0, "rgba(255,255,255,1)");
		g.addColorStop(0.35, "rgba(240,248,255,0.7)");
		g.addColorStop(1, "rgba(220,238,255,0)");
		s.fillStyle = g;
		s.fillRect(0, 0, 32, 32);
		return snowSprite;
	}

	effects.snow = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var sprite = flakeSprite(), sec = t / 1000;
			var layers = [
				{ n: 46, size: [1.6, 3.4], speed: [20, 32], alpha: 0.6, sway: 9, id: 100 },
				{ n: 26, size: [3.2, 5.8], speed: [34, 50], alpha: 0.75, sway: 15, id: 200 },
				{ n: 9, size: [8, 13], speed: [58, 80], alpha: 0.32, sway: 24, id: 300 }
			];
			var wind = Math.sin(sec / 4.5) * 14;
			layers.forEach(function (L) {
				for (var i = 0; i < L.n; i++) {
					var k = L.id + i, sp = L.speed[0] + rnd(k, 1) * (L.speed[1] - L.speed[0]), s = L.size[0] + rnd(k, 2) * (L.size[1] - L.size[0]);
					var y = (sec * sp + rnd(k, 3) * (h + 60)) % (h + 60) - 30;
					var x = rnd(k, 4) * (w + 40) - 20 + Math.sin(sec * (0.5 + rnd(k, 5) * 0.6) + k) * L.sway + wind * (y / h);
					ctx.globalAlpha = L.alpha * (0.55 + 0.45 * rnd(k, 6));
					ctx.drawImage(sprite, x - s, y - s, s * 2, s * 2);
				}
			});
			ctx.strokeStyle = "rgb(226,243,255)";
			ctx.lineCap = "round";
			for (var q = 0; q < 7; q++) {
				var kq = 400 + q, size = 7 + rnd(kq, 1) * 7, spq = 24 + rnd(kq, 2) * 20;
				var cy = (sec * spq + rnd(kq, 3) * (h + 60)) % (h + 60) - 30;
				var cx = rnd(kq, 4) * w + Math.sin(sec * 0.7 + q) * 14 + wind * (cy / h);
				ctx.save();
				ctx.translate(cx, cy);
				ctx.rotate(sec * (0.25 + rnd(kq, 5) * 0.3) * (q % 2 ? 1 : -1) + q);
				ctx.globalAlpha = 0.7;
				ctx.lineWidth = 1;
				ctx.beginPath();
				for (var a = 0; a < 6; a++) {
					ctx.save();
					ctx.rotate(a * Math.PI / 3);
					ctx.moveTo(0, 0); ctx.lineTo(size, 0);
					ctx.moveTo(size * 0.55, 0); ctx.lineTo(size * 0.8, -size * 0.28);
					ctx.moveTo(size * 0.55, 0); ctx.lineTo(size * 0.8, size * 0.28);
					ctx.restore();
				}
				ctx.stroke();
				ctx.restore();
			}
			ctx.globalAlpha = 1;
			var pulse = 0.85 + 0.15 * Math.sin(sec / 1.3);
			var edges = [[0, 0, 30, 0, 0, 0, 30, h], [w, 0, w - 30, 0, w - 30, 0, 30, h]];
			edges.forEach(function (e) {
				var g = ctx.createLinearGradient(e[0], 0, e[2], 0);
				g.addColorStop(0, "rgba(214,236,255," + 0.2 * pulse + ")");
				g.addColorStop(1, "rgba(214,236,255,0)");
				ctx.fillStyle = g;
				ctx.fillRect(e[4], e[5], e[6], e[7]);
			});
			var floor = ctx.createLinearGradient(0, h, 0, h - 46);
			floor.addColorStop(0, "rgba(240,248,255," + 0.34 * pulse + ")");
			floor.addColorStop(1, "rgba(240,248,255,0)");
			ctx.fillStyle = floor;
			ctx.fillRect(0, h - 46, w, 46);
			for (var gl = 0; gl < 10; gl++) {
				var tw = Math.pow(Math.max(0, Math.sin(sec * 1.6 + rnd(gl, 7) * 6.28)), 8);
				if (tw < 0.1) continue;
				ctx.globalAlpha = tw;
				ctx.fillStyle = "#ffffff";
				var gx = rnd(gl, 8) * w, gy = h - 4 - rnd(gl, 9) * 20;
				ctx.fillRect(gx - 2, gy - 0.5, 4, 1);
				ctx.fillRect(gx - 0.5, gy - 2, 1, 4);
			}
			ctx.globalAlpha = 1;
		}
	};

	effects.water = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var sec = t / 1000, i, side, y;
			function widthAt(sd, yy) {
				var v = 9.5 + 3.4 * Math.sin(yy * 0.013 + sec * 0.9 + sd * 1.7) + 2.2 * Math.sin(yy * 0.047 - sec * 1.6 + sd * 0.6) + 0.9 * Math.sin(yy * 0.11 + sec * 2.3);
				return Math.max(5, Math.min(15, v));
			}
			var patches = Math.min(16, Math.max(4, Math.round(h / 130)));
			for (i = 0; i < patches; i++) {
				var px = w * (0.12 + 0.76 * rnd(i, 1)) + Math.sin(sec * 0.22 + i * 2.1) * 36;
				var py = ((rnd(i, 2) * (h + 160) + sec * (6 + 8 * rnd(i, 3))) % (h + 160)) - 80;
				var pr = 70 + 70 * rnd(i, 4);
				var sg = ctx.createRadialGradient(px, py, 0, px, py, pr);
				sg.addColorStop(0, rgba(c, 0.045));
				sg.addColorStop(1, rgba(c, 0));
				ctx.fillStyle = sg;
				ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
			}
			for (side = 0; side < 2; side++) {
				var dir = side ? -1 : 1, edge = side ? w - 1 : 1;
				var body = ctx.createLinearGradient(side ? w : 0, 0, side ? w - 16 : 16, 0);
				body.addColorStop(0, rgba(c, 0.46));
				body.addColorStop(1, rgba(c, 0.04));
				ctx.beginPath();
				ctx.moveTo(edge, -6);
				ctx.lineTo(edge, h + 6);
				for (y = h + 6; y >= -6; y -= 6) ctx.lineTo(edge + dir * widthAt(side, y), y);
				ctx.closePath();
				ctx.fillStyle = body;
				ctx.fill();
				ctx.beginPath();
				for (y = -6; y <= h + 6; y += 6) { if (y === -6) ctx.moveTo(edge + dir * widthAt(side, y), y); else ctx.lineTo(edge + dir * widthAt(side, y), y); }
				ctx.strokeStyle = "rgba(225,246,255,0.2)";
				ctx.lineWidth = 1;
				ctx.stroke();
				var bands = Math.max(6, Math.round(h / 70));
				for (i = 0; i < bands; i++) {
					var seed = i + side * 97, span = h + 140;
					var by = ((rnd(seed, 1) * span + sec * (40 + 70 * rnd(seed, 2))) % span) - 70;
					var bl = 14 + 26 * rnd(seed, 3), bw = 1.2 + 2 * rnd(seed, 4);
					var bx = edge + dir * widthAt(side, by) * (0.12 + 0.62 * rnd(seed, 5));
					ctx.fillStyle = "rgba(235,250,255," + (0.1 + 0.14 * rnd(seed, 6)) + ")";
					ctx.beginPath(); ctx.ellipse(bx, by, bw * 1.5, bl, 0, 0, Math.PI * 2); ctx.fill();
					ctx.fillStyle = "rgba(240,252,255," + (0.22 + 0.2 * rnd(seed, 6)) + ")";
					ctx.beginPath(); ctx.ellipse(bx, by, bw * 0.7, bl * 0.55, 0, 0, Math.PI * 2); ctx.fill();
				}
				var flecks = Math.max(8, Math.round(h / 40));
				for (i = 0; i < flecks; i++) {
					var fs = i + side * 131, fspan = h + 60;
					var fy = ((rnd(fs, 7) * fspan + sec * (26 + 50 * rnd(fs, 8))) % fspan) - 30;
					var fx = edge + dir * (widthAt(side, fy) - 1.5 - rnd(fs, 9) * 2);
					ctx.fillStyle = "rgba(245,252,255," + (0.35 + 0.35 * Math.sin(sec * 3 + i * 1.9)) + ")";
					ctx.beginPath(); ctx.arc(fx, fy, 0.7 + rnd(fs, 10) * 1.1, 0, Math.PI * 2); ctx.fill();
				}
			}
			var drops = Math.min(64, Math.max(8, Math.round(h / 90) * 2));
			for (i = 0; i < drops; i++) {
				side = i % 2;
				var ddir = side ? -1 : 1, dedge = side ? w - 1 : 1;
				var life = (sec / (1.4 + 1.3 * rnd(i, 5)) + rnd(i, 6)) % 1;
				var y0 = rnd(i, 7) * h, fall = life * life * (90 + 120 * rnd(i, 8)) + life * 20;
				var dy = y0 + fall, dr = 1.3 + rnd(i, 9) * 1.3, stretch = 1 + life * 2.4;
				var dx = dedge + ddir * (widthAt(side, y0) + 1.5 + life * 4);
				ctx.fillStyle = "rgba(222,245,255," + (0.85 * (1 - life * 0.75)) + ")";
				ctx.beginPath(); ctx.ellipse(dx, dy, dr, dr * stretch, 0, 0, Math.PI * 2); ctx.fill();
				ctx.fillStyle = "rgba(255,255,255," + (0.8 * (1 - life)) + ")";
				ctx.beginPath(); ctx.arc(dx - dr * 0.35, dy - dr * stretch * 0.35, dr * 0.35, 0, Math.PI * 2); ctx.fill();
			}
			ctx.lineWidth = 1;
			for (side = 0; side < 2; side++) {
				var rx0 = side ? w - 9 : 9;
				for (var r = 0; r < 3; r++) {
					var rl = ((sec / 1.8) + r / 3 + rnd(side, 11)) % 1, rad = 3 + rl * 18;
					ctx.strokeStyle = rgba(c, 0.55 * (1 - rl));
					ctx.beginPath();
					ctx.ellipse(rx0, h - 6, rad, rad * 0.35, 0, 0, Math.PI * 2);
					ctx.stroke();
				}
			}
		}
	};

	function jagged(x0, y0, x1, y1, disp, depth, seed) {
		var pts = [[x0, y0], [x1, y1]];
		for (var d = 0; d < depth; d++) {
			var next = [];
			for (var i = 0; i < pts.length - 1; i++) {
				var a = pts[i], b = pts[i + 1], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
				var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1;
				var off = (rnd(seed + d * 31 + i, 1) - 0.5) * disp;
				next.push(a, [mx - dy / len * off, my + dx / len * off]);
			}
			next.push(pts[pts.length - 1]);
			pts = next;
			disp /= 2.15;
		}
		return pts;
	}
	function strokePts(ctx, pts) {
		ctx.beginPath();
		pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
		ctx.stroke();
	}
	function strike(ctx, w, h, seed, a, c, withFlash) {
		var x0 = w * (0.18 + 0.64 * rnd(seed, 7)), x1 = x0 + (rnd(seed, 8) - 0.5) * 120, y1 = h * (0.5 + 0.42 * rnd(seed, 9));
		var main = jagged(x0, -6, x1, y1, 84, 6, seed * 17);
		var branches = [];
		for (var i = 6; i < main.length - 8; i += 5) {
			if (rnd(seed + i, 11) > 0.42) continue;
			var ang = (rnd(seed + i, 12) > 0.5 ? 1 : -1) * (0.45 + rnd(seed + i, 13) * 0.7), len = 38 + rnd(seed + i, 14) * 80, p = main[i];
			branches.push(jagged(p[0], p[1], p[0] + Math.sin(ang) * len, p[1] + Math.cos(ang) * len * 0.9, 28, 4, seed * 29 + i));
		}
		if (withFlash) {
			ctx.fillStyle = "rgba(255,244,170," + (0.16 * a) + ")";
			ctx.fillRect(0, 0, w, h);
			var bloom = ctx.createRadialGradient(x1, y1, 0, x1, y1, 80);
			bloom.addColorStop(0, "rgba(255,250,200," + 0.6 * a + ")");
			bloom.addColorStop(1, "rgba(255,230,120,0)");
			ctx.fillStyle = bloom;
			ctx.fillRect(x1 - 80, y1 - 80, 160, 160);
		}
		ctx.lineJoin = "round"; ctx.lineCap = "round";
		var all = [main].concat(branches);
		[[10, 0.22, c], [4, 0.6, c], [1.5, 1, "#ffffff"]].forEach(function (pass) {
			all.forEach(function (pts, idx) {
				ctx.shadowColor = c; ctx.shadowBlur = pass[0] > 3 ? 14 : 0;
				ctx.strokeStyle = pass[2] === "#ffffff" ? "rgba(255,255,255," + a + ")" : rgba(pass[2], pass[1] * a);
				ctx.lineWidth = pass[0] * (idx === 0 ? 1 : 0.55);
				strokePts(ctx, pts);
			});
		});
		ctx.shadowBlur = 0;
	}
	effects.storm = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var period = 2700, cyc = Math.floor(t / period), ph = t % period;
			var pat = [1, 0.15, 0.95, 0.3, 0.75, 0.2, 0.5];
			function alphaAt(ms) { if (ms < 0) return 0; if (ms < 420) return pat[Math.floor(ms / 60)] || 0; return Math.max(0, 0.2 * (1 - (ms - 420) / 260)); }
			var a1 = alphaAt(ph);
			if (a1 > 0) strike(ctx, w, h, cyc * 3 + 1, a1, c, true);
			if (rnd(cyc, 3) > 0.5) { var a2 = alphaAt(ph - 150); if (a2 > 0) strike(ctx, w, h, cyc * 3 + 2, a2, c, false); }
			ctx.lineJoin = "round"; ctx.lineCap = "round";
			for (var j = 0; j < 4; j++) {
				var slot = Math.floor(t / 170) + j * 13, vis = rnd(slot, 21);
				if (vis > 0.62) continue;
				var side = Math.floor(rnd(slot, 22) * 4), pos = rnd(slot, 23), x, y, ix, iy;
				if (side === 0) { x = pos * w; y = 0; ix = 0; iy = 1; } else if (side === 1) { x = pos * w; y = h; ix = 0; iy = -1; }
				else if (side === 2) { x = 0; y = pos * h; ix = 1; iy = 0; } else { x = w; y = pos * h; ix = -1; iy = 0; }
				var arc = jagged(x, y, x + ix * (22 + rnd(slot, 24) * 26) + (rnd(slot, 25) - 0.5) * 24, y + iy * (22 + rnd(slot, 24) * 26) + (rnd(slot, 26) - 0.5) * 24, 16, 3, slot * 7);
				ctx.shadowColor = c; ctx.shadowBlur = 8;
				ctx.strokeStyle = rgba(c, 0.75); ctx.lineWidth = 2.2; strokePts(ctx, arc);
				ctx.shadowBlur = 0;
				ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 0.9; strokePts(ctx, arc);
			}
			ctx.fillStyle = "rgba(255,244,170," + (0.01 + 0.03 * rnd(Math.floor(t / 90), 5)) + ")";
			ctx.fillRect(0, 0, w, h);
		}
	};



	var TAU = Math.PI * 2;
	function ease(x) { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); }
	function mixWhite(hex, k) {
		var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
		function hx(v) { var s = Math.round(v).toString(16); return s.length < 2 ? "0" + s : s; }
		return "#" + hx(r + (255 - r) * k) + hx(g + (255 - g) * k) + hx(b + (255 - b) * k);
	}
	function partial(pts, f) {
		var n = Math.max(2, Math.floor(pts.length * f));
		return pts.slice(0, n);
	}
	function soft(ctx, x, y, r, rgb, a) {
		var g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
		g.addColorStop(1, "rgba(" + rgb + ",0)");
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}

	effects.suns = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			var cx = w / 2, cy = h * 0.46, rx = w * 0.38, ry = Math.min(h * 0.32, 175), suns = [];
			for (var i = 0; i < 3; i++) {
				var base = t / 5200 * TAU + i * TAU / 3;
				suns.push({ x: cx + Math.cos(base) * rx, y: cy + Math.sin(base) * ry * (0.92 + 0.08 * Math.sin(base * 2)), a: base, r: 22 * (0.88 + 0.12 * Math.sin(t / 300 + i * 2)) });
			}
			ctx.fillStyle = "rgba(10,4,0,0.42)";
			ctx.fillRect(0, 0, w, h);
			ctx.globalCompositeOperation = "destination-out";
			suns.forEach(function (s) {
				var g = ctx.createRadialGradient(s.x, s.y, 8, s.x, s.y, 200);
				g.addColorStop(0, "rgba(0,0,0,1)");
				g.addColorStop(0.45, "rgba(0,0,0,0.7)");
				g.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = g;
				ctx.fillRect(s.x - 200, s.y - 200, 400, 400);
			});
			ctx.globalCompositeOperation = "source-over";
			suns.forEach(function (s, i) {
				soft(ctx, s.x, s.y, 175, "255,170,70", 0.3);
				for (var k = 9; k >= 1; k--) {
					var a = s.a - k * 0.05;
					var tx = cx + Math.cos(a) * rx, ty = cy + Math.sin(a) * ry * (0.92 + 0.08 * Math.sin(a * 2));
					ctx.fillStyle = rgba(c, 0.3 * (1 - k / 10));
					ctx.beginPath(); ctx.arc(tx, ty, Math.max(1.5, 8 - k * 0.7), 0, TAU); ctx.fill();
				}
				ctx.save();
				ctx.translate(s.x, s.y);
				ctx.rotate(t / 1600 * (i % 2 ? 1 : -1));
				ctx.fillStyle = "rgba(255,225,150,0.26)";
				for (var r = 0; r < 10; r++) {
					ctx.rotate(TAU / 10);
					ctx.beginPath(); ctx.moveTo(-2.5, s.r * 0.7); ctx.lineTo(0, s.r * (2.1 + 0.4 * Math.sin(t / 220 + r))); ctx.lineTo(2.5, s.r * 0.7); ctx.fill();
				}
				ctx.restore();
				var core = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 1.6);
				core.addColorStop(0, "rgba(255,250,225,1)");
				core.addColorStop(0.3, "rgba(255,200,110,0.95)");
				core.addColorStop(1, rgba(c, 0));
				ctx.fillStyle = core;
				ctx.fillRect(s.x - s.r * 1.6, s.y - s.r * 1.6, s.r * 3.2, s.r * 3.2);
				ctx.strokeStyle = "rgba(255,210,130," + (0.35 + 0.2 * Math.sin(t / 240 + i)) + ")";
				ctx.lineWidth = 1;
				ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1.8 + 0.25 * Math.sin(t / 400 + i * 2)), 0, TAU); ctx.stroke();
				for (var sp = 0; sp < 6; sp++) {
					var life = (t / 900 + rnd(i * 10 + sp, 3)) % 1, ang = rnd(i * 10 + sp, 4) * TAU;
					ctx.fillStyle = "rgba(255,210,130," + 0.8 * (1 - life) + ")";
					ctx.fillRect(s.x + Math.cos(ang) * (s.r + life * 34), s.y + Math.sin(ang) * (s.r + life * 34), 2, 2);
				}
			});
		}
	};

	effects.lava = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			var base = h - 36;
			function surface(x) { return base + Math.sin(x / 38 + t / 700) * 5 + Math.sin(x / 17 - t / 430) * 2.5 + Math.sin(x / 95 + t / 1500) * 4; }
			var glow = ctx.createLinearGradient(0, h, 0, h - 150);
			glow.addColorStop(0, rgba(c, 0.45)); glow.addColorStop(1, rgba(c, 0));
			ctx.fillStyle = glow; ctx.fillRect(0, h - 150, w, 150);
			var period = 5200;
			for (var i = 0; i < 4; i++) {
				var local = t + i * 1300, seed = Math.floor(local / period) * 7 + i, p = (local % period) / period;
				var grow = ease(p / 0.3), fade = p < 0.72 ? 1 : Math.max(0, 1 - (p - 0.72) / 0.28);
				var a = fade * (0.7 + 0.3 * Math.sin(t / 240 + i * 1.7));
				if (a < 0.03) continue;
				var x0 = w * (0.08 + 0.84 * rnd(seed, 70)), main = partial(jagged(x0, base, x0 + (rnd(seed, 71) - 0.5) * 100, h * (0.22 + 0.3 * rnd(seed, 72)), 52, 5, seed * 19), grow);
				ctx.lineJoin = "round"; ctx.lineCap = "round";
				ctx.shadowColor = "rgb(255,120,30)"; ctx.shadowBlur = 10;
				ctx.strokeStyle = "rgba(255,110,30," + 0.5 * a + ")"; ctx.lineWidth = 6; strokePts(ctx, main);
				ctx.shadowBlur = 0;
				ctx.strokeStyle = "rgba(255,225,150," + a + ")"; ctx.lineWidth = 1.6; strokePts(ctx, main);
				if (main.length > 14) {
					var bp = main[Math.floor(main.length * 0.45)], br = partial(jagged(bp[0], bp[1], bp[0] + (rnd(seed, 73) > 0.5 ? 1 : -1) * (40 + rnd(seed, 74) * 40), bp[1] - 30 - rnd(seed, 75) * 40, 24, 4, seed * 7), grow);
					ctx.strokeStyle = "rgba(255,180,90," + 0.8 * a + ")"; ctx.lineWidth = 1.1; strokePts(ctx, br);
				}
			}
			ctx.beginPath(); ctx.moveTo(0, h);
			for (var x = 0; x <= w; x += 5) ctx.lineTo(x, surface(x));
			ctx.lineTo(w, h); ctx.closePath();
			var pool = ctx.createLinearGradient(0, base - 12, 0, h);
			pool.addColorStop(0, "rgba(255,230,140,0.95)"); pool.addColorStop(0.35, "rgba(255,130,35,0.95)"); pool.addColorStop(1, "rgba(150,28,18,0.97)");
			ctx.fillStyle = pool; ctx.fill();
			ctx.strokeStyle = "rgba(255,245,200,0.85)"; ctx.lineWidth = 1.4;
			ctx.beginPath(); for (var xs = 0; xs <= w; xs += 5) { if (xs === 0) ctx.moveTo(xs, surface(xs)); else ctx.lineTo(xs, surface(xs)); } ctx.stroke();
			for (var cp = 0; cp < 7; cp++) {
				var px = ((rnd(cp, 5) * w + t / (60 + rnd(cp, 6) * 50)) % (w + 80)) - 40, py = surface(px) + 6 + rnd(cp, 7) * 12, pw = 22 + rnd(cp, 8) * 26;
				ctx.fillStyle = "rgba(48,12,8,0.78)";
				ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + pw * 0.3, py - 4); ctx.lineTo(px + pw, py - 1); ctx.lineTo(px + pw * 0.85, py + 5); ctx.lineTo(px + pw * 0.2, py + 6); ctx.closePath(); ctx.fill();
				ctx.strokeStyle = "rgba(255,120,40,0.6)"; ctx.lineWidth = 0.8; ctx.stroke();
			}
			for (var b = 0; b < 7; b++) {
				var life = (t / (1700 + rnd(b, 11) * 900) + rnd(b, 12)) % 1, bx = w * (0.06 + 0.88 * rnd(b, 13)), by = surface(bx) + 3;
				if (life < 0.7) {
					var r = 2 + 7 * (life / 0.7);
					ctx.strokeStyle = "rgba(255,200,110," + 0.9 * (life / 0.7) + ")"; ctx.lineWidth = 1.2;
					ctx.beginPath(); ctx.arc(bx, by - r * 0.4, r, 0, TAU); ctx.stroke();
				} else {
					var q = (life - 0.7) / 0.3;
					for (var k = 0; k < 7; k++) {
						var ang = -Math.PI * (0.15 + 0.7 * rnd(b * 9 + k, 14)), d = q * (16 + rnd(b * 9 + k, 15) * 24);
						ctx.fillStyle = "rgba(255,200,100," + (1 - q) + ")";
						ctx.fillRect(bx + Math.cos(ang) * d, by + Math.sin(ang) * d + q * q * 18, 2, 2);
					}
				}
			}
			for (var e = 0; e < 30; e++) {
				var ep = (t / (3000 + rnd(e, 21) * 2000) + rnd(e, 22)) % 1, ex = w * rnd(e, 23) + Math.sin(t / 600 + e) * 12 * ep, ey = base - ep * h * 0.7;
				ctx.fillStyle = "rgba(255," + Math.round(150 + 90 * rnd(e, 24)) + ",80," + Math.sin(ep * Math.PI) * 0.9 + ")";
				ctx.fillRect(ex, ey, 1.5 + rnd(e, 25) * 1.5, 1.5 + rnd(e, 25) * 1.5);
			}
		}
	};

	effects.wind = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var pale = mixWhite(c, 0.6);
			ctx.lineCap = "round";
			for (var i = 0; i < 16; i++) {
				var p = (t / (1300 + rnd(i, 2) * 1000) + rnd(i, 1)) % 1, len = 90 + rnd(i, 4) * 150, y0 = h * rnd(i, 3), head = -len + p * (w + len * 2), segs = 22;
				for (var s = 0; s < segs; s++) {
					var u0 = s / segs, u1 = (s + 1) / segs, xa = head - len * (1 - u0), xb = head - len * (1 - u1);
					var ya = y0 + Math.sin(xa / 46 + t / 520 + i) * 11, yb = y0 + Math.sin(xb / 46 + t / 520 + i) * 11;
					ctx.strokeStyle = rgba(c, u1 * 0.5 * Math.sin(p * Math.PI));
					ctx.lineWidth = 0.6 + u1 * 1.6;
					ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
				}
			}
			for (var b = 0; b < 3; b++) {
				var cyc = 2500, local = t + b * 830, seed = Math.floor(local / cyc) * 5 + b, p2 = (local % cyc) / cyc;
				var ya0 = h * (0.15 + 0.5 * rnd(seed, 31)), slope = (rnd(seed, 32) - 0.3) * 0.5, dir = slope * 1.0;
				for (var tr = 6; tr >= 0; tr--) {
					var pp = p2 - tr * 0.018; if (pp < 0 || pp > 1) continue;
					var bx = -50 + pp * (w + 100), by = ya0 + (bx - w / 2) * slope + Math.sin(pp * 9) * 8, ang = Math.atan(slope);
					var a = Math.sin(pp * Math.PI) * (tr === 0 ? 0.95 : 0.4 * (1 - tr / 7));
					ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
					ctx.beginPath(); ctx.arc(0, 0, 24, -Math.PI * 0.62, Math.PI * 0.62); ctx.arc(-9, 0, 20, Math.PI * 0.55, -Math.PI * 0.55, true); ctx.closePath();
					ctx.fillStyle = tr === 0 ? "rgba(235,255,240," + a + ")" : rgba(c, a * 0.6); ctx.fill();
					ctx.restore();
				}
			}
			for (var l = 0; l < 34; l++) {
				var lp = (t / (2600 + rnd(l, 41) * 2000) + rnd(l, 42)) % 1, lx = -20 + lp * (w + 40), ly = h * rnd(l, 43) + Math.sin(lp * 9 + l) * 16;
				ctx.save(); ctx.translate(lx, ly); ctx.rotate(t / 380 + l);
				ctx.fillStyle = l % 3 === 0 ? "rgba(140,230,150,0.75)" : "rgba(225,250,230,0.55)";
				ctx.beginPath(); ctx.ellipse(0, 0, 2 + rnd(l, 44) * 2.5, 1.1, 0, 0, TAU); ctx.fill(); ctx.restore();
			}
			var ex = w * 0.2, ey = h * 0.76;
			ctx.strokeStyle = rgba(pale, 0.4);
			for (var ring = 0; ring < 3; ring++) {
				ctx.lineWidth = 1.4;
				ctx.beginPath(); ctx.arc(ex, ey, 8 + ring * 8, t / 400 + ring * 2, t / 400 + ring * 2 + 3.4); ctx.stroke();
			}
		}
	};

	effects.earth = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			var hi = "#d9a869", mid = "#8f5f30", lo = "#4a2d14";
			var dust = ctx.createLinearGradient(0, h, 0, h - 90);
			dust.addColorStop(0, "rgba(160,110,60,0.4)"); dust.addColorStop(1, "rgba(160,110,60,0)");
			ctx.fillStyle = dust; ctx.fillRect(0, h - 90, w, 90);
			for (var k = 0; k < 5; k++) {
				var period = 4600, local = t + k * 980, seed = Math.floor(local / period) * 9 + k, p = (local % period) / period;
				var rise = p < 0.12 ? ease(p / 0.12) : p < 0.62 ? 1 : 1 - ease((p - 0.62) / 0.3);
				if (rise <= 0.01) continue;
				var x = w * (0.08 + 0.84 * rnd(seed, 51)), wd = 14 + rnd(seed, 52) * 16, ht = (46 + rnd(seed, 53) * 88) * rise;
				var jx = rnd(seed, 54) * 6 - 3;
				ctx.beginPath();
				ctx.moveTo(x - wd, h); ctx.lineTo(x - wd * 0.85, h - ht * 0.6); ctx.lineTo(x - wd * 0.4 + jx, h - ht * 0.92); ctx.lineTo(x + jx, h - ht);
				ctx.lineTo(x + wd * 0.5, h - ht * 0.86); ctx.lineTo(x + wd * 0.9, h - ht * 0.5); ctx.lineTo(x + wd, h); ctx.closePath();
				var g = ctx.createLinearGradient(x - wd, 0, x + wd, 0);
				g.addColorStop(0, hi); g.addColorStop(0.45, mid); g.addColorStop(1, lo);
				ctx.fillStyle = g; ctx.fill();
				ctx.strokeStyle = "rgba(240,205,150,0.8)"; ctx.lineWidth = 1; ctx.stroke();
				ctx.strokeStyle = "rgba(40,22,8,0.55)"; ctx.lineWidth = 1;
				ctx.beginPath(); ctx.moveTo(x - wd * 0.2, h - ht * 0.3); ctx.lineTo(x + wd * 0.1, h - ht * 0.5); ctx.lineTo(x - wd * 0.15, h - ht * 0.72); ctx.stroke();
				if (p < 0.5) for (var d = 0; d < 4; d++) {
					var dp = (p / 0.5 + d * 0.25) % 1; soft(ctx, x + (d - 1.5) * wd * 0.9, h - 6 - dp * 22, 14 + dp * 22, "180,135,85", 0.28 * (1 - dp));
				}
			}
			for (var r = 0; r < 16; r++) {
				var rp = (t / (3200 + rnd(r, 61) * 1800) + rnd(r, 62)) % 1, rx = w * rnd(r, 63) + Math.sin(t / 700 + r) * 6, ry = h - 10 - Math.sin(rp * Math.PI) * (50 + rnd(r, 64) * 110), rr = 3 + rnd(r, 65) * 6;
				ctx.save(); ctx.translate(rx, ry); ctx.rotate(t / 900 * (r % 2 ? 1 : -1) + r);
				ctx.beginPath();
				for (var v = 0; v < 6; v++) { var an = v / 6 * TAU, rad = rr * (0.7 + 0.5 * rnd(r * 7 + v, 66)); if (v === 0) ctx.moveTo(Math.cos(an) * rad, Math.sin(an) * rad); else ctx.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); }
				ctx.closePath(); ctx.fillStyle = mid; ctx.fill(); ctx.strokeStyle = hi; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
			}
			for (var g2 = 0; g2 < 30; g2++) {
				var gp = (t / (1400 + rnd(g2, 71) * 900) + rnd(g2, 72)) % 1;
				ctx.fillStyle = "rgba(200,150,95," + 0.7 * Math.sin(gp * Math.PI) + ")";
				ctx.fillRect(w * rnd(g2, 73), h * 0.3 + gp * h * 0.7, 1.5, 1.5);
			}
		}
	};

	effects.boil = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var heat = ctx.createLinearGradient(0, h, 0, h - 90);
			heat.addColorStop(0, rgba(c, 0.32 + 0.08 * Math.sin(t / 500))); heat.addColorStop(1, rgba(c, 0));
			ctx.fillStyle = heat; ctx.fillRect(0, h - 90, w, 90);
			for (var s = 0; s < 14; s++) {
				var p = (t / (3600 + rnd(s, 2) * 2000) + rnd(s, 1)) % 1, x = w * (0.04 + 0.92 * rnd(s, 3)) + Math.sin(t / 800 + s) * 16 * p, y = h + 10 - p * h * 0.95, r = 16 + p * 40;
				soft(ctx, x, y, r, "255,236,240", 0.2 * Math.sin(p * Math.PI));
			}
			for (var i = 0; i < 18; i++) {
				var life = (t / (3400 + rnd(i, 4) * 2000) + rnd(i, 5)) % 1, burst = 0.84;
				var x2 = w * (0.05 + 0.9 * rnd(i, 6)) + Math.sin(t / 300 + i * 2) * 4 * life, y2 = h + 8 - life * h * (0.25 + 0.55 * rnd(i, 7)), r2 = (4 + rnd(i, 8) * 9) * (0.55 + 0.45 * life);
				if (life < burst) {
					var a = Math.min(1, life * 6) * 0.85;
					ctx.lineWidth = 1.3;
					ctx.strokeStyle = "rgba(255,150,185," + a + ")"; ctx.beginPath(); ctx.arc(x2 - 0.7, y2, r2, 0, TAU); ctx.stroke();
					ctx.strokeStyle = "rgba(140,230,255," + a * 0.8 + ")"; ctx.beginPath(); ctx.arc(x2 + 0.7, y2, r2, 0, TAU); ctx.stroke();
					ctx.strokeStyle = "rgba(255,255,255," + a + ")"; ctx.lineWidth = 1.6;
					ctx.beginPath(); ctx.arc(x2, y2, r2 * 0.72, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
				} else {
					var q = (life - burst) / (1 - burst);
					ctx.strokeStyle = "rgba(255,225,235," + 0.8 * (1 - q) + ")"; ctx.lineWidth = 1.4;
					ctx.beginPath(); ctx.arc(x2, y2, r2 * (1 + q * 1.8), 0, TAU); ctx.stroke();
					for (var d = 0; d < 8; d++) {
						var ang = d / 8 * TAU + rnd(i, 9), dist = r2 * (1.1 + q * 2.6);
						ctx.fillStyle = "rgba(255,225,235," + (1 - q) + ")"; ctx.fillRect(x2 + Math.cos(ang) * dist, y2 + Math.sin(ang) * dist + q * q * 10, 2, 2);
					}
					soft(ctx, x2, y2, r2 * 2.4, "255,230,240", 0.25 * (1 - q));
				}
			}
		}
	};

	effects.blackfire = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			function tongue(x, hgt, wd, sway, a, rim) {
				ctx.beginPath(); ctx.moveTo(x - wd, h + 2);
				ctx.quadraticCurveTo(x - wd * 0.9, h - hgt * 0.5, x + sway, h - hgt);
				ctx.quadraticCurveTo(x + wd * 0.9, h - hgt * 0.45, x + wd, h + 2);
				ctx.closePath();
				ctx.fillStyle = "rgba(6,0,0," + a + ")"; ctx.fill();
				if (rim) { ctx.shadowColor = "rgb(255,40,30)"; ctx.shadowBlur = 9; ctx.strokeStyle = "rgba(235,40,40," + rim + ")"; ctx.lineWidth = 1.5; ctx.stroke(); ctx.shadowBlur = 0; }
			}
			var N = 14;
			for (var i = 0; i < N; i++) {
				var x = w * (i + 0.5) / N, f = Math.max(0, Math.sin(t / 560 + i * 1.9)) ;
				tongue(x + Math.sin(t / 900 + i) * 5, 58 + 46 * f + 20 * rnd(i, 3), 24, Math.sin(t / 640 + i * 2.3) * 12, 0.55, 0.3);
			}
			for (var j = 0; j < N + 2; j++) {
				var x2 = w * (j + 0.3) / (N + 1), f2 = Math.max(0, Math.sin(t / 380 + j * 2.4));
				tongue(x2, 30 + 34 * f2 + 14 * rnd(j, 4), 17, Math.sin(t / 470 + j * 3.1) * 9, 0.9, 0.85);
			}
			var rimGlow = ctx.createLinearGradient(0, h, 0, h - 40);
			rimGlow.addColorStop(0, "rgba(160,10,16,0.45)"); rimGlow.addColorStop(1, "rgba(160,10,16,0)");
			ctx.fillStyle = rimGlow; ctx.fillRect(0, h - 40, w, 40);
			for (var a = 0; a < 26; a++) {
				var p = (t / (3600 + rnd(a, 11) * 2400) + rnd(a, 12)) % 1, ax = w * rnd(a, 13) + Math.sin(t / 700 + a) * 12 * p, ay = h - 20 - p * h * 0.8;
				ctx.fillStyle = "rgba(60,30,30," + 0.85 * Math.sin(p * Math.PI) + ")";
				ctx.save(); ctx.translate(ax, ay); ctx.rotate(t / 500 + a); ctx.fillRect(-1.5, -1, 3, 2); ctx.restore();
				if (rnd(a, 14) > 0.7) { ctx.fillStyle = "rgba(255,60,40," + 0.6 * Math.sin(p * Math.PI) + ")"; ctx.fillRect(ax, ay, 1.2, 1.2); }
			}
			var ox = w - 40, oy = 42, morph = 0.5 + 0.5 * Math.sin(t / 2200);
			ctx.beginPath();
			for (var q = 0; q <= 72; q++) {
				var an = q / 72 * TAU, wave = Math.max(0, Math.sin(an * 7 + t / 500)), r = 20 + (wave * 18 * (1 - morph) + Math.pow(wave, 6) * 52 * morph) * (1 + 0.12 * Math.sin(an * 3 - t / 230));
				var px = ox + Math.cos(an + t / 4000) * r, py = oy + Math.sin(an + t / 4000) * r;
				if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
			}
			ctx.closePath();
			var fg = ctx.createRadialGradient(ox, oy, 18, ox, oy, 85);
			fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(0.03, "rgba(8,0,0,0.9)"); fg.addColorStop(1, "rgba(20,0,0,0.5)");
			ctx.fillStyle = fg; ctx.fill();
			ctx.shadowColor = "rgb(255,40,30)"; ctx.shadowBlur = 8; ctx.strokeStyle = "rgba(230,40,45," + (0.55 + 0.25 * Math.sin(t / 300)) + ")"; ctx.lineWidth = 1.3; ctx.stroke(); ctx.shadowBlur = 0;
		}
	};

	effects.magnet = {
		blend: "screen",
		draw: function (ctx, w, h, t, c, p) {
			var A = [w - 40, 42], B = [38, h - 36], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.sqrt(dx * dx + dy * dy), nx = -dy / L, ny = dx / L;
			var lines = [];
			for (var k = -5; k <= 5; k++) {
				var off = k * 30 + (k === 0 ? 0.01 : 0), cx = mx + nx * off * 1.6, cy = my + ny * off * 1.6;
				lines.push({ cx: cx, cy: cy });
			}
			ctx.lineWidth = 1;
			lines.forEach(function (ln, idx) {
				ctx.strokeStyle = rgba(mixWhite(c, 0.45), 0.4);
				ctx.setLineDash([5, 9]); ctx.lineDashOffset = -t / 40 * (idx % 2 ? 1 : -1);
				ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(ln.cx, ln.cy, B[0], B[1]); ctx.stroke();
			});
			ctx.setLineDash([]);
			for (var g = 0; g < 120; g++) {
				var li = g % lines.length, ln = lines[li], u = ((t / (4200 + rnd(g, 3) * 2400) + rnd(g, 4)) % 1), mt = 1 - u;
				var x = mt * mt * A[0] + 2 * mt * u * ln.cx + u * u * B[0], y = mt * mt * A[1] + 2 * mt * u * ln.cy + u * u * B[1];
				var jit = (rnd(g, 5) - 0.5) * 6;
				ctx.fillStyle = rgba(mixWhite(c, 0.5), 0.45 + 0.5 * Math.sin(u * Math.PI));
				ctx.fillRect(x + jit, y + jit * 0.6, 2, 2);
				if (rnd(g, 6) > 0.93 && Math.sin(t / 150 + g) > 0.8) { ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fillRect(x + jit, y, 2, 2); }
			}
			var px = p.x * w, py = p.y * h;
			soft(ctx, px, py, 60, "190,120,230", 0.22);
			ctx.fillStyle = rgba(mixWhite(c, 0.3), 0.85);
			for (var s = 0; s < 22; s++) {
				var ang = s / 22 * TAU + t / 3000, len = 10 + 26 * Math.abs(Math.sin(t / 260 + s * 2.1)) * (0.5 + 0.5 * rnd(s, 8));
				ctx.beginPath(); ctx.moveTo(px + Math.cos(ang - 0.08) * 8, py + Math.sin(ang - 0.08) * 8); ctx.lineTo(px + Math.cos(ang) * (8 + len), py + Math.sin(ang) * (8 + len)); ctx.lineTo(px + Math.cos(ang + 0.08) * 8, py + Math.sin(ang + 0.08) * 8); ctx.fill();
			}
			[A, B].forEach(function (pole, i) { soft(ctx, pole[0], pole[1], 46, i ? "120,150,255" : "230,120,150", 0.32); });
		}
	};

	effects.typhoon = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var cx = w * 0.5, cy = h * 0.52, reach = Math.max(w, h) * 0.62;
			ctx.lineCap = "round";
			[[26, 0.05], [13, 0.09], [5, 0.2]].forEach(function (pass) {
				for (var arm = 0; arm < 3; arm++) {
					ctx.beginPath();
					for (var s = 0; s <= 60; s++) {
						var u = s / 60, r = 14 + u * reach, ang = arm * TAU / 3 + u * 5.4 - t / 1700, x = cx + Math.cos(ang) * r, y = cy + Math.sin(ang) * r * 0.78;
						if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
					}
					ctx.strokeStyle = rgba(c, pass[1]); ctx.lineWidth = pass[0]; ctx.stroke();
				}
			});
			for (var i = 0; i < 70; i++) {
				var p = (t / (520 + rnd(i, 2) * 380) + rnd(i, 1)) % 1, x2 = w * rnd(i, 3) + 60 - p * 120, y2 = -10 + p * (h + 20), len = 9 + rnd(i, 4) * 10;
				ctx.strokeStyle = "rgba(190,240,236," + 0.4 * Math.sin(p * Math.PI) + ")"; ctx.lineWidth = 1;
				ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - len * 0.5, y2 + len); ctx.stroke();
			}
			var eye = ctx.createRadialGradient(cx, cy, 6, cx, cy, 38);
			eye.addColorStop(0, "rgba(255,255,255,0.18)"); eye.addColorStop(0.55, "rgba(255,255,255,0)"); eye.addColorStop(0.8, rgba(c, 0.32)); eye.addColorStop(1, rgba(c, 0));
			ctx.fillStyle = eye; ctx.fillRect(cx - 40, cy - 40, 80, 80);
			var cyc = Math.floor(t / 1900), ph = t % 1900;
			if (ph < 240 && rnd(cyc, 5) > 0.3) {
				var ang0 = rnd(cyc, 6) * TAU, r0 = 50 + rnd(cyc, 7) * 120, sx = cx + Math.cos(ang0) * r0, sy = cy + Math.sin(ang0) * r0 * 0.78;
				var bolt = jagged(sx, sy, sx + (rnd(cyc, 8) - 0.5) * 70, sy + 50 + rnd(cyc, 9) * 40, 26, 4, cyc * 13), a = ph < 120 ? 1 : 0.4;
				ctx.lineJoin = "round"; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.strokeStyle = "rgba(210,255,250," + a + ")"; ctx.lineWidth = 1.6; strokePts(ctx, bolt); ctx.shadowBlur = 0;
				soft(ctx, sx, sy, 60, "190,255,245", 0.25 * a);
			}
		}
	};

	// Ranton (Laser Circus): four beams of light, all the pale cyan of Darui's beams in the anime, swerve across the card like homing lasers and bounce off its edges, each with a long fading trail and a head that glows. A beam's place at any time is a formula (a ball bouncing in a box, plus a slow swerve), so the trail is that formula at earlier times and nothing is kept between frames.
	function bounceAt(v, m) { var p = ((v % (2 * m)) + 2 * m) % (2 * m); return p <= m ? p : 2 * m - p; }

	effects.circus = {
		blend: "screen",
		draw: function (ctx, w, h, t) {
			var glow = "120,225,255", unit = Math.min(w, h) / 260;
			var beams = [
				{ vx: 0.17, vy: 0.23, x0: 0.12, y0: 0.76, sw: 38, sf: 0.0031, k: 1 },
				{ vx: -0.21, vy: 0.15, x0: 0.77, y0: 0.12, sw: 30, sf: 0.0043, k: 0.9 },
				{ vx: 0.12, vy: -0.19, x0: 0.46, y0: 0.44, sw: 44, sf: 0.0027, k: 1 },
				{ vx: -0.15, vy: -0.13, x0: 0.85, y0: 0.88, sw: 26, sf: 0.0051, k: 0.85 }
			];
			ctx.lineCap = "round"; ctx.lineJoin = "round";
			beams.forEach(function (bm) {
				function pos(tt) {
					var bx = bm.x0 * w + bm.vx * tt * unit, by = bm.y0 * h + bm.vy * tt * unit;
					var sx = Math.sin(tt * bm.sf) * bm.sw * unit, sy = Math.cos(tt * bm.sf * 1.3) * bm.sw * unit;
					return [bounceAt(bx + sx, w), bounceAt(by + sy, h)];
				}
				var N = 46, step = 11, pts = [], i;
				for (i = 0; i < N; i++) pts.push(pos(t - i * step));
				for (i = 0; i < N - 1; i++) {
					var f = 1 - i / N, p0 = pts[i], p1 = pts[i + 1];
					if (Math.abs(p0[0] - p1[0]) > 40 * unit || Math.abs(p0[1] - p1[1]) > 40 * unit) continue; // the beam turned at an edge between these two samples
					ctx.strokeStyle = "rgba(" + glow + "," + (0.4 * f * f * bm.k) + ")"; ctx.lineWidth = 5 * f + 1;
					ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
					ctx.strokeStyle = "rgba(255,255,255," + (0.9 * f * f * bm.k) + ")"; ctx.lineWidth = 1.5 * f + 0.4;
					ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
				}
				var hx = pts[0][0], hy = pts[0][1], edge = Math.min(hx, w - hx, hy, h - hy);
				soft(ctx, hx, hy, 16, glow, 0.9 * bm.k);
				soft(ctx, hx, hy, 5, "255,255,255", 1);
				if (edge < 9) { ctx.strokeStyle = "rgba(" + glow + "," + (0.8 * (1 - edge / 9)) + ")"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(hx, hy, 4 + (9 - edge) * 2.4, 0, TAU); ctx.stroke(); }
			});
		}
	};

	// Bukijutsu (thrown weapons): in each band of the card a kunai arcs in from a side and sticks, quivering, with a burst of sparks, while two shuriken spin across on straight lines with ghost copies behind them. The metal is the card's colour, lightened, with a white edge and a glint that runs along the blade.
	function drawKunai(ctx, x, y, ang, s, metal, glintAt) {
		ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
		ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(5, -4.6); ctx.lineTo(-6, -1.5); ctx.lineTo(-6, 1.5); ctx.lineTo(5, 4.6); ctx.closePath();
		ctx.fillStyle = metal; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 1 / s; ctx.stroke();
		ctx.beginPath(); ctx.moveTo(-6, -1.4); ctx.lineTo(-15, -1.4); ctx.lineTo(-15, 1.4); ctx.lineTo(-6, 1.4); ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fill();
		ctx.beginPath(); ctx.arc(-19, 0, 3.6, 0, TAU); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 1.3 / s; ctx.stroke();
		if (glintAt >= 0 && glintAt <= 1) { var gx = 14 - glintAt * 18; ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.fillRect(gx - 0.8, -3.2, 1.6, 6.4); }
		ctx.restore();
	}
	function drawShuriken(ctx, x, y, rot, r, metal) {
		ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
		ctx.beginPath();
		for (var i = 0; i < 4; i++) {
			var a = i * Math.PI / 2;
			ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
			ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.3, Math.sin(a + Math.PI / 4) * r * 0.3);
		}
		ctx.closePath(); ctx.fillStyle = metal; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.lineWidth = 1; ctx.stroke();
		ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, TAU); ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fill();
		ctx.restore();
	}

	effects.weapons = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var PERIOD = 2700, metal = rgba(mixWhite(c, 0.45), 0.7), bands = Math.min(4, Math.max(1, Math.round(h / 300))), g, i;
			ctx.lineCap = "round";
			for (g = 0; g < bands; g++) {
				var tt = t + rnd(g, 90) * PERIOD, cycle = Math.floor(tt / PERIOD), lt = tt - cycle * PERIOD, seed = cycle * 11 + g * 53;
				var y0 = h / bands * g, bh = h / bands;
				// three kunai, each a little later and with its own throw
				for (var kk = 0; kk < 3; kk++) {
				var lk = lt - kk * 360, sk = seed + kk * 97, leftK = rnd(sk, 1) < 0.5, dirK = leftK ? 1 : -1;
				var sx = leftK ? -20 : w + 20, sy = y0 + bh * (0.1 + 0.25 * rnd(sk, 2)), tx = w * (0.15 + 0.7 * rnd(sk, 3)), ty = y0 + bh * (0.5 + 0.4 * rnd(sk, 4));
				var FLY = 460, STICK = FLY, END = 1750;
				if (lk >= 0 && lk < END) {
					var fade = lk < 1250 ? 1 : (END - lk) / (END - 1250), px, py, ang;
					if (lk < FLY) {
						var p = lk / FLY, e = p * p * (3 - 2 * p) * 0.5 + p * 0.5;
						px = sx + (tx - sx) * e; py = sy + (ty - sy) * e - 34 * Math.sin(Math.PI * e);
						var p2 = Math.min(1, e + 0.02), qx = sx + (tx - sx) * p2, qy = sy + (ty - sy) * p2 - 34 * Math.sin(Math.PI * p2);
						ang = Math.atan2(qy - py, qx - px);
						var trail = ctx.createLinearGradient(px, py, px - Math.cos(ang) * 70, py - Math.sin(ang) * 70);
						trail.addColorStop(0, rgba(c, 0.5)); trail.addColorStop(1, rgba(c, 0));
						ctx.strokeStyle = trail; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - Math.cos(ang) * 70, py - Math.sin(ang) * 70); ctx.stroke();
					} else {
						var s0 = lk - STICK, exitAng = Math.atan2(ty - (sy + (ty - sy) * 0.96 - 34 * Math.sin(Math.PI * 0.96)), tx - (sx + (tx - sx) * 0.96));
						px = tx; py = ty; ang = exitAng + 0.16 * Math.exp(-s0 / 220) * Math.sin(s0 / 26) * dirK;
						if (s0 < 260) {
							var sp = s0 / 260;
							ctx.strokeStyle = "rgba(255,240,200," + (0.9 * (1 - sp)) + ")"; ctx.lineWidth = 1.2;
							for (i = 0; i < 9; i++) { var a2 = exitAng + Math.PI + (rnd(sk * 3 + i, 5) - 0.5) * 2.4, r1 = 6 + sp * 22, r2 = r1 + 8 + 10 * rnd(sk * 3 + i, 6); ctx.beginPath(); ctx.moveTo(tx + Math.cos(a2) * r1, ty + Math.sin(a2) * r1); ctx.lineTo(tx + Math.cos(a2) * r2, ty + Math.sin(a2) * r2); ctx.stroke(); }
							ctx.strokeStyle = rgba(c, 0.7 * (1 - sp)); ctx.beginPath(); ctx.arc(tx, ty, 4 + sp * 20, 0, TAU); ctx.stroke();
							soft(ctx, tx, ty, 26, "255,235,200", 0.5 * (1 - sp));
						}
					}
					ctx.globalAlpha = fade;
					drawKunai(ctx, px, py, ang, 1.5, metal, lk > FLY ? ((lk - FLY - 120) / 420) : -1);
					ctx.globalAlpha = 1;
				}
				}
				// three shuriken
				for (i = 0; i < 3; i++) {
					var delay = 100 + i * 290, SF = 900, age = lt - delay; if (age < 0 || age > SF) continue;
					var q = age / SF, ls = seed * 2 + i, fromLeft = rnd(ls, 7) < 0.5, ax = fromLeft ? -20 : w + 20, bx = fromLeft ? w + 20 : -20, ay = y0 + bh * (0.15 + 0.7 * rnd(ls, 8)), by = y0 + bh * (0.15 + 0.7 * rnd(ls, 9));
					for (var gh = 3; gh >= 0; gh--) {
						var qq = Math.max(0, q - gh * 0.035), gx = ax + (bx - ax) * qq, gy = ay + (by - ay) * qq + 10 * Math.sin(qq * 7);
						ctx.globalAlpha = gh === 0 ? 1 : 0.22 / gh;
						drawShuriken(ctx, gx, gy, age * 0.03 - gh * 0.3, 11, metal);
					}
					ctx.globalAlpha = 1;
				}
			}
		}
	};

	// Kenjutsu (the sword): one clean cut after another, each a tapered line of light drawn across the card in a blink, which then stays as a thin cut that opens, glows from inside and closes; sparks fly off the edge of the blade, and now and then a second cut crosses the first. A glint runs diagonally across the whole card between cuts, like light on a blade being turned.
	function slashPoint(x0, y0, x1, y1, cx, cy, u) { var v = 1 - u; return [v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1]; }
	function drawCut(ctx, c, x0, y0, x1, y1, cx, cy, age, seed) {
		if (age < 0 || age > 1500) return;
		var head = Math.min(1, age / 170), N = 26, i, e = 1 - Math.pow(1 - head, 3);
		var settle = age < 170 ? 0 : Math.min(1, (age - 170) / 1330);
		var open = Math.sin(Math.PI * Math.min(1, settle * 1.1)) * 6, fade = 1 - settle;
		var nx = -(y1 - y0), ny = x1 - x0, nl = Math.sqrt(nx * nx + ny * ny) || 1; nx /= nl; ny /= nl;
		var pts = [], k;
		for (k = 0; k <= N; k++) { var u = e * k / N; pts.push(slashPoint(x0, y0, x1, y1, cx, cy, u)); }
		// the glow from inside the opened cut
		if (open > 0.5) {
			ctx.strokeStyle = rgba(c, 0.22 * fade); ctx.lineWidth = open * 2; ctx.beginPath(); pts.forEach(function (q, j) { if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke();
			[-1, 1].forEach(function (sd) {
				ctx.strokeStyle = "rgba(255,255,255," + (0.55 * fade) + ")"; ctx.lineWidth = 1; ctx.beginPath();
				pts.forEach(function (q, j) { var px = q[0] + nx * open * sd, py = q[1] + ny * open * sd; if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); }); ctx.stroke();
			});
		}
		// the bright stroke: wide at the middle, thin at the ends; it is brightest while the head is still running
		var heat = age < 170 ? 1 : Math.max(0, 1 - (age - 170) / 380);
		if (heat > 0) {
			for (k = 1; k < pts.length; k++) {
				var m = k / N / Math.max(e, 0.001), wdt = (0.4 + 3.4 * Math.sin(Math.PI * Math.min(1, m))) * heat;
				ctx.strokeStyle = rgba(c, 0.45 * heat); ctx.lineWidth = wdt * 3.2; ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
				ctx.strokeStyle = "rgba(255,255,255," + (0.95 * heat) + ")"; ctx.lineWidth = wdt; ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
			}
		}
		if (head < 1) soft(ctx, pts[pts.length - 1][0], pts[pts.length - 1][1], 22, "255,255,255", 0.8);
		// sparks off the edge
		if (age < 520) {
			var sp = age / 520;
			for (i = 0; i < 16; i++) {
				var at = slashPoint(x0, y0, x1, y1, cx, cy, 0.1 + 0.8 * rnd(seed + i, 12)), da = (rnd(seed + i, 13) < 0.5 ? -1 : 1) * (0.6 + rnd(seed + i, 14)), dist = sp * (14 + 40 * rnd(seed + i, 15));
				ctx.fillStyle = "rgba(255,245,225," + (0.9 * (1 - sp)) + ")"; ctx.fillRect(at[0] + nx * dist * da - 1, at[1] + ny * dist * da - 1 + sp * sp * 14, 2, 2);
			}
		}
	}

	effects.slash = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var PERIOD = 3200, bands = Math.min(3, Math.max(1, Math.round(h / 520))), g;
			ctx.lineCap = "round"; ctx.lineJoin = "round";
			for (g = 0; g < bands; g++) {
				var tt = t + rnd(g, 70) * PERIOD, cycle = Math.floor(tt / PERIOD), lt = tt - cycle * PERIOD, seed = cycle * 17 + g * 61;
				var y0 = h / bands * g, bh = h / bands, flip = rnd(seed, 1) < 0.5;
				var ax = w * (flip ? 0.9 : 0.1), ay = y0 + bh * (0.08 + 0.2 * rnd(seed, 2)), bx = w * (flip ? 0.1 : 0.9), by = y0 + bh * (0.65 + 0.28 * rnd(seed, 3));
				var cx = (ax + bx) / 2 + (rnd(seed, 4) - 0.5) * 50, cy = (ay + by) / 2 + (rnd(seed, 5) - 0.5) * 40;
				if (lt < 90) { ctx.fillStyle = "rgba(255,255,255," + (0.07 * (1 - lt / 90)) + ")"; ctx.fillRect(0, y0, w, bh); }
				drawCut(ctx, c, ax, ay, bx, by, cx, cy, lt, seed);
				if (cycle % 3 === 0) drawCut(ctx, c, bx, ay + 8, ax, by - 8, cx + (rnd(seed, 6) - 0.5) * 40, cy, lt - 150, seed + 500);
			}
			// the glint on the blade
			var gp = (t % 4600) / 4600, gx = -60 + gp * (w + 120), fadeG = Math.sin(Math.PI * gp);
			var gl = ctx.createLinearGradient(gx - 28, 0, gx + 28, 0);
			gl.addColorStop(0, "rgba(255,255,255,0)"); gl.addColorStop(0.5, "rgba(255,255,255," + (0.14 * fadeG) + ")"); gl.addColorStop(1, "rgba(255,255,255,0)");
			ctx.save(); ctx.translate(w / 2, h / 2); ctx.rotate(0.35); ctx.translate(-w / 2, -h / 2); ctx.fillStyle = gl; ctx.fillRect(gx - 28, -h, 56, h * 3); ctx.restore();
		}
	};

	effects.dustcube = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var cx = w * 0.76, cy = h * 0.56, size = 46, cyc = 5400, ph = (t % cyc) / cyc;
			var dis = ph < 0.55 ? ease(ph / 0.55) : ph < 0.75 ? 1 : 1 - ease((ph - 0.75) / 0.25), seedC = Math.floor(t / cyc);
			var ay = t / 1500, ax = t / 2300, verts = [];
			for (var i = 0; i < 8; i++) {
				var x = (i & 1 ? 1 : -1), y = (i & 2 ? 1 : -1), z = (i & 4 ? 1 : -1);
				var x1 = x * Math.cos(ay) + z * Math.sin(ay), z1 = -x * Math.sin(ay) + z * Math.cos(ay), y1 = y * Math.cos(ax) - z1 * Math.sin(ax), z2 = y * Math.sin(ax) + z1 * Math.cos(ax);
				var f = 3.4 / (3.4 + z2 * 0.7);
				verts.push([cx + x1 * size * f, cy + y1 * size * f, z2]);
			}
			var edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
			soft(ctx, cx, cy, 90, "225,175,110", 0.22 * (1 - dis * 0.6));
			ctx.lineCap = "round";
			edges.forEach(function (e, idx) {
				var a = verts[e[0]], b = verts[e[1]], len = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1;
				ctx.setLineDash([len * (1 - dis * 0.8) + 0.01, len * dis * 0.8 + 0.01]);
				ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.strokeStyle = "rgba(255,230,190," + (0.9 - 0.4 * dis) + ")"; ctx.lineWidth = 1.6;
				ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.shadowBlur = 0;
			});
			ctx.setLineDash([]);
			for (var g = 0; g < 80; g++) {
				var e2 = edges[g % 12], A = verts[e2[0]], B = verts[e2[1]], u = rnd(g, 3), gp = Math.min(1, dis * 1.2 + 0.001) , life = (t / 1700 + rnd(g, 4)) % 1;
				var sx = A[0] + (B[0] - A[0]) * u, sy = A[1] + (B[1] - A[1]) * u, ang = Math.atan2(sy - cy, sx - cx) + life * 2.2, dist = life * (30 + rnd(g, 5) * 90) * gp;
				var x3 = sx + Math.cos(ang) * dist, y3 = sy + Math.sin(ang) * dist - life * 14;
				ctx.fillStyle = rgba(mixWhite(c, 0.4), (1 - life) * 0.9 * gp);
				ctx.save(); ctx.translate(x3, y3); ctx.rotate(life * 5 + g); ctx.fillRect(-1.5 - rnd(g, 6), -1.5 - rnd(g, 6), 3 + rnd(g, 6) * 2, 3 + rnd(g, 6) * 2); ctx.restore();
			}
			for (var d = 0; d < 46; d++) {
				var dp = (t / (3800 + rnd(d, 11) * 2600) + rnd(d, 12)) % 1, dx = -10 + dp * (w + 20), dy = h * rnd(d, 13) + Math.sin(dp * 7 + d) * 12;
				ctx.fillStyle = rgba(c, 0.5 * Math.sin(dp * Math.PI)); ctx.fillRect(dx, dy, 2, 2);
			}
		}
	};

	effects.crystals = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var clusters = [[w * 0.07, h, 0], [w * 0.5, h, 0], [w * 0.94, h, 0], [w * 0.98, 0, Math.PI], [w * 0.03, 0, Math.PI]];
			var period = 7000, pale = mixWhite(c, 0.65);
			clusters.forEach(function (cl, ci) {
				var local = (t + ci * 1300) % period, grow = ease(local / 1200), shimmer = local > 2600 && local < 4200 ? (local - 2600) / 1600 : -1;
				var fade = local < 5600 ? 1 : Math.max(0, 1 - (local - 5600) / 1400);
				if (grow <= 0 || fade <= 0) return;
				for (var s = 0; s < 4; s++) {
					var seed = ci * 10 + s, ang = (rnd(seed, 1) - 0.5) * 0.9, hg = (40 + rnd(seed, 2) * 80) * (s === 1 ? 1.25 : 1) * grow, bw = 7 + rnd(seed, 3) * 6;
					ctx.save(); ctx.translate(cl[0] + (rnd(seed, 4) - 0.5) * 30, cl[1]); ctx.rotate(cl[2] + ang);
					ctx.globalAlpha = fade;
					ctx.beginPath(); ctx.moveTo(-bw, 0); ctx.lineTo(-bw, -hg * 0.76); ctx.lineTo(0, -hg); ctx.lineTo(0, 0); ctx.closePath();
					ctx.fillStyle = rgba(pale, 0.5); ctx.fill();
					ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -hg); ctx.lineTo(bw, -hg * 0.76); ctx.lineTo(bw, 0); ctx.closePath();
					ctx.fillStyle = rgba(c, 0.5); ctx.fill();
					ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 1;
					ctx.beginPath(); ctx.moveTo(-bw, 0); ctx.lineTo(-bw, -hg * 0.76); ctx.lineTo(0, -hg); ctx.lineTo(bw, -hg * 0.76); ctx.lineTo(bw, 0); ctx.moveTo(0, -hg); ctx.lineTo(0, 0); ctx.stroke();
					if (shimmer >= 0) {
						var by = -hg * shimmer * 1.3 + hg * 0.15;
						var bg = ctx.createLinearGradient(0, by - 14, 0, by + 14);
						bg.addColorStop(0, "rgba(255,255,255,0)"); bg.addColorStop(0.5, "rgba(255,255,255,0.8)"); bg.addColorStop(1, "rgba(255,255,255,0)");
						ctx.beginPath(); ctx.moveTo(-bw, 0); ctx.lineTo(-bw, -hg * 0.76); ctx.lineTo(0, -hg); ctx.lineTo(bw, -hg * 0.76); ctx.lineTo(bw, 0); ctx.closePath();
						ctx.save(); ctx.clip(); ctx.fillStyle = bg; ctx.fillRect(-bw, by - 14, bw * 2, 28); ctx.restore();
					}
					ctx.strokeStyle = "rgba(120,220,255,0.45)"; ctx.beginPath(); ctx.moveTo(-bw * 0.4, -hg * 0.5); ctx.lineTo(0, -hg * 0.9); ctx.stroke();
					ctx.strokeStyle = "rgba(255,150,200,0.45)"; ctx.beginPath(); ctx.moveTo(bw * 0.4, -hg * 0.5); ctx.lineTo(0, -hg * 0.9); ctx.stroke();
					ctx.restore();
				}
			});
			for (var i = 0; i < 24; i++) {
				var a = Math.pow(Math.max(0, Math.sin(t / 420 + rnd(i, 1) * TAU)), 4); if (a < 0.05) continue;
				var x = w * rnd(i, 3), y = h * rnd(i, 4), s2 = 3 + rnd(i, 5) * 6 * a;
				ctx.strokeStyle = "rgba(255,255,255," + a + ")"; ctx.lineWidth = 1;
				ctx.beginPath(); ctx.moveTo(x - s2, y); ctx.lineTo(x + s2, y); ctx.moveTo(x, y - s2); ctx.lineTo(x, y + s2); ctx.stroke();
			}
		}
	};

	effects.blasts = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			var period = 3400, cycle = Math.floor(t / period), ph = (t % period) / period;
			for (var k = 0; k < 5; k++) {
				var q = (ph - k * 0.085) / 0.3, x = w * (0.12 + 0.76 * k / 4) + (rnd(cycle, 30 + k) - 0.5) * 36, y = h * (0.25 + 0.5 * rnd(cycle, 34 + k));
				if (q < 0) continue;
				if (q < 0.18) { ctx.fillStyle = "rgba(255,235,190," + 0.07 * (1 - q / 0.18) + ")"; ctx.fillRect(0, 0, w, h); }
				if (q < 1) {
					var r = 12 + 56 * q, g = ctx.createRadialGradient(x, y, 0, x, y, r);
					g.addColorStop(0, "rgba(255,250,235," + (1 - q) + ")"); g.addColorStop(0.4, rgba(c, 0.75 * (1 - q))); g.addColorStop(1, rgba(c, 0));
					ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
					ctx.strokeStyle = "rgba(255,245,220," + 0.7 * (1 - q) + ")"; ctx.lineWidth = 2 * (1 - q) + 0.5; ctx.beginPath(); ctx.arc(x, y, 10 + 82 * q, 0, TAU); ctx.stroke();
					for (var d = 0; d < 10; d++) {
						var ang = rnd(cycle * 5 + k, 50 + d) * TAU, dist = q * 80 * (0.5 + rnd(cycle * 5 + k, 60 + d));
						ctx.fillStyle = "rgba(255,200,110," + (1 - q) + ")"; ctx.fillRect(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist + q * q * 36, 2, 2);
					}
				}
				var sm = Math.max(0, q - 0.12);
				if (sm > 0 && sm < 1.4) for (var s = 0; s < 4; s++) { soft(ctx, x + (s - 1.5) * 10, y - sm * 46 - s * 5, 14 + sm * 26, "60,52,48", 0.34 * (1 - sm / 1.4)); }
			}
		}
	};

	// Kinjutsu, grade A: sealing tags pinned along both edges. They sway. One at a time flares red, burns from the foot, throws sparks, and the paper comes back. The number of tags follows the height of the card, so a long card gets more of them.
	function sealTag(ctx, x, y, rot, len, flare, seed) {
		var wd = 15, burn = flare * len * 0.3, L = len - burn, k;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(rot);
		ctx.beginPath();
		ctx.moveTo(-wd / 2, 0);
		ctx.lineTo(wd / 2, 0);
		for (k = 0; k <= 5; k++) ctx.lineTo(wd / 2 - (wd * k) / 5, L + (k % 2 ? 2.4 : -1.2) * (0.4 + flare) * (0.6 + rnd(seed, 90 + k)));
		ctx.closePath();
		ctx.fillStyle = "#e6d9bb";
		ctx.fill();
		if (flare > 0.02) {
			ctx.fillStyle = "rgba(255,60,40," + 0.55 * flare + ")";
			ctx.fill();
			ctx.strokeStyle = "rgba(255,170,60," + flare + ")";
			ctx.lineWidth = 1.6;
			ctx.stroke();
		}
		ctx.strokeStyle = "rgba(58,40,34,0.9)";
		ctx.lineWidth = 0.8;
		ctx.stroke();
		if (L > 14) {
			ctx.strokeStyle = "#a3141c";
			ctx.lineWidth = 1.7;
			ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, L - 4); ctx.stroke();
			ctx.lineWidth = 1.2;
			ctx.beginPath(); ctx.arc(0, 7, 2.6, 0, TAU); ctx.stroke();
			for (k = 1; k <= 3; k++) {
				var cy = 12 + (L - 20) * (k / 4);
				ctx.beginPath(); ctx.moveTo(-3.6, cy); ctx.lineTo(3.6, cy); ctx.stroke();
			}
		}
		ctx.fillStyle = "#3a1018";
		ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, TAU); ctx.fill();
		ctx.restore();
	}
	effects.tags = {
		blend: "normal",
		draw: function (ctx, w, h, t, c) {
			var edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.22, w / 2, h / 2, Math.max(w, h) * 0.75);
			edge.addColorStop(0, "rgba(40,0,8,0)"); edge.addColorStop(1, "rgba(70,0,14," + (0.34 + 0.06 * Math.sin(t / 700)) + ")");
			ctx.fillStyle = edge; ctx.fillRect(0, 0, w, h);
			var n = Math.max(2, Math.round(h / 58)), total = n * 2, slot = Math.floor(t / 1500), q = (t % 1500) / 1500;
			var hot = Math.floor(rnd(slot, 7) * total), env = Math.pow(Math.sin(Math.PI * q), 2);
			for (var s = 0; s < 2; s++) {
				for (var i = 0; i < n; i++) {
					var id = s * n + i, flare = id === hot ? env : 0;
					var x = s ? w - 9 : 9, y = 8 + (h - 56) * (i + 0.25 + 0.5 * s) / n;
					var rot = (rnd(id, 3) - 0.5) * 0.3 + 0.13 * Math.sin(t / (640 + rnd(id, 4) * 320) + rnd(id, 5) * TAU);
					var len = 30 + rnd(id, 6) * 10;
					if (flare > 0.05) soft(ctx, x, y + len * 0.6, 34, "255,40,50", 0.5 * flare);
					sealTag(ctx, x, y, rot, len, flare, id * 7 + slot);
					if (flare > 0.1) {
						for (var k = 0; k < 6; k++) {
							var life = q, dx = (rnd(id + slot, 20 + k) - 0.5) * 18, rise = life * (14 + 22 * rnd(id, 30 + k));
							ctx.fillStyle = "rgba(255," + Math.round(120 + 100 * rnd(k, 8)) + ",60," + flare + ")";
							ctx.fillRect(x + dx, y + len - rise, 2, 2);
						}
					}
				}
			}
		}
	};

	// The 60% dimming of the writing covers one box around the big hit, not the whole card: a fill the size of the card cost 1.5 ms a frame at 1,100 px.
	effects.taijutsu = {
		blend: "screen",
		draw: function (ctx, w, h, t, c) {
			var PERIOD = 3400, HITS = [[0, 0.4, 700], [300, 0.4, 700], [720, 1, 1200]];
			var sec = t / 1000, g, k, j, m, i, mask = null;
			var groups = Math.min(6, Math.max(1, Math.round(h / 700)));
			for (g = 0; g < groups; g++) {
				var tt = t + rnd(g, 20) * PERIOD, cycle = Math.floor(tt / PERIOD), lt = tt - cycle * PERIOD;
				if (lt > 2000) continue;
				var seed = cycle * 7 + g * 131;
				var side = rnd(seed, 1) < 0.5 ? 0 : 1, dirx = side ? -1 : 1;
				var bx = side ? w * (0.95 - 0.11 * rnd(seed, 2)) : w * (0.05 + 0.11 * rnd(seed, 2));
				var by = h / groups * (g + 0.2 + 0.3 * rnd(seed, 3));
				for (var ki = 0; ki < 3; ki++) {
					k = 2 - ki;
					var age = lt - HITS[k][0], life = HITS[k][2];
					if (age < 0 || age > life) continue;
					var p = age / life, s = HITS[k][1], big = k === 2, s2 = seed * 3 + k;
					var hx = bx + dirx * 28 * k + (rnd(s2, 10) - 0.5) * 14, hy = by + 52 * k + (rnd(s2, 11) - 0.5) * 16;
					var ease = 1 - Math.pow(1 - Math.min(1, p * 1.3), 3), R = big ? 140 : 64;
					var gr = R * 0.9 * ease + 10;
					var glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, gr);
					glow.addColorStop(0, rgba(c, 0.42 * s * Math.pow(1 - p, 1.5)));
					glow.addColorStop(1, rgba(c, 0));
					ctx.fillStyle = glow;
					ctx.fillRect(hx - gr, hy - gr, gr * 2, gr * 2);
					if (p < 0.25) {
						var core = ctx.createRadialGradient(hx, hy, 0, hx, hy, 34);
						core.addColorStop(0, "rgba(245,255,230," + (0.7 * s * (1 - p / 0.25)) + ")");
						core.addColorStop(1, "rgba(245,255,230,0)");
						ctx.fillStyle = core;
						ctx.fillRect(hx - 34, hy - 34, 68, 68);
					}
					ctx.strokeStyle = rgba(c, 0.85 * s * (1 - p));
					ctx.lineWidth = 1 + 3.2 * s * (1 - p);
					ctx.beginPath(); ctx.arc(hx, hy, R * ease, 0, Math.PI * 2); ctx.stroke();
					var cracks = big ? 9 : 5, grow = 1 - Math.pow(1 - Math.min(1, p / 0.2), 3), fade = (p < 0.55 ? 1 : (1 - p) / 0.45) * (big ? 1 : 0.7);
					ctx.beginPath();
					for (j = 0; j < cracks; j++) {
						var ang = j / cracks * Math.PI * 2 + rnd(s2, 20 + j) * 0.6;
						var len = (big ? 120 : 56) * (0.55 + 0.45 * rnd(s2, 30 + j)) * grow, segs = 8;
						var ca = Math.cos(ang), sa = Math.sin(ang), mx = hx, my = hy;
						ctx.moveTo(hx, hy);
						for (m = 1; m <= segs; m++) {
							var d = len * m / segs, jit = (rnd(j * 17 + m, s2) - 0.5) * 8;
							var px = hx + ca * d - sa * jit, py = hy + sa * d + ca * jit;
							ctx.lineTo(px, py);
							if (m === 4) { mx = px; my = py; }
						}
						if (j % 2 === 0) {
							var ba = ang + (j % 4 === 0 ? 0.7 : -0.7), bl = len * 0.35;
							ctx.moveTo(mx, my);
							ctx.lineTo(mx + Math.cos(ba) * bl * 0.5 + Math.sin(ba) * 2, my + Math.sin(ba) * bl * 0.5 - Math.cos(ba) * 2);
							ctx.lineTo(mx + Math.cos(ba) * bl, my + Math.sin(ba) * bl);
						}
					}
					ctx.lineJoin = "round";
					ctx.strokeStyle = rgba(c, 0.3 * fade);
					ctx.lineWidth = 3.5;
					ctx.stroke();
					ctx.strokeStyle = "rgba(240,255,225," + (0.85 * fade) + ")";
					ctx.lineWidth = 1.1;
					ctx.stroke();
					var shards = big ? 14 : 6, sf = 1 - p, ts = age / 1000;
					for (var pass = 0; pass < 2; pass++) {
						ctx.fillStyle = pass ? rgba(c, 0.9 * sf) : "rgba(235,252,215," + (0.9 * sf) + ")";
						ctx.beginPath();
						for (j = pass; j < shards; j += 2) {
							var sg = rnd(s2, 50 + j) * Math.PI * 2, v = (big ? 170 : 110) * (0.5 + 0.7 * rnd(s2, 60 + j));
							var sx = hx + Math.cos(sg) * v * ts, sy = hy + Math.sin(sg) * v * ts + 120 * ts * ts;
							var sz = 2 + 3 * rnd(s2, 70 + j), rot = rnd(s2, 80 + j) * 6 + ts * 8 * (rnd(s2, 90 + j) - 0.5);
							ctx.moveTo(sx + Math.cos(rot) * sz, sy + Math.sin(rot) * sz);
							ctx.lineTo(sx + Math.cos(rot + 2.3) * sz * 0.6, sy + Math.sin(rot + 2.3) * sz * 0.6);
							ctx.lineTo(sx + Math.cos(rot + 4.1) * sz * 0.8, sy + Math.sin(rot + 4.1) * sz * 0.8);
							ctx.closePath();
						}
						ctx.fill();
					}
					if (!big) continue;
					if (p < 0.35) {
						var fl = 1 - p / 0.35, r1 = 20 + 40 * ease;
						ctx.strokeStyle = "rgba(240,255,225," + (0.6 * fl) + ")";
						ctx.lineWidth = 1.2;
						ctx.beginPath();
						for (j = 0; j < 14; j++) {
							var fa = j / 14 * Math.PI * 2 + rnd(s2, 100) * 0.5, r2 = r1 + 30 + 50 * rnd(s2, 110 + j);
							ctx.moveTo(hx + Math.cos(fa) * r1, hy + Math.sin(fa) * r1);
							ctx.lineTo(hx + Math.cos(fa) * r2, hy + Math.sin(fa) * r2);
						}
						ctx.stroke();
					}
					if (age < 450) {
						var fp = age / 450, fq = (1 - fp) * (1 - fp);
						var wash = ctx.createRadialGradient(hx, hy, 0, hx, hy, 190);
						wash.addColorStop(0, "rgba(240,255,225," + (0.4 * fq) + ")");
						wash.addColorStop(0.4, rgba(c, 0.16 * fq));
						wash.addColorStop(1, rgba(c, 0));
						ctx.fillStyle = wash;
						ctx.fillRect(hx - 190, hy - 190, 380, 380);
						var edge = ctx.createLinearGradient(0, hy - 220, 0, hy + 220);
						edge.addColorStop(0, "rgba(240,255,225,0)");
						edge.addColorStop(0.5, "rgba(240,255,225," + (0.9 * fq) + ")");
						edge.addColorStop(1, "rgba(240,255,225,0)");
						ctx.strokeStyle = edge;
						ctx.lineWidth = 3;
						ctx.beginPath(); ctx.moveTo(1.5, hy - 220); ctx.lineTo(1.5, hy + 220); ctx.moveTo(w - 1.5, hy - 220); ctx.lineTo(w - 1.5, hy + 220); ctx.stroke();
						var halo = ctx.createLinearGradient(0, hy - 220, 0, hy + 220);
						halo.addColorStop(0, rgba(c, 0));
						halo.addColorStop(0.5, rgba(c, 0.35 * fq));
						halo.addColorStop(1, rgba(c, 0));
						ctx.strokeStyle = halo;
						ctx.lineWidth = 12;
						ctx.beginPath(); ctx.moveTo(1, hy - 220); ctx.lineTo(1, hy + 220); ctx.moveTo(w - 1, hy - 220); ctx.lineTo(w - 1, hy + 220); ctx.stroke();
					}
					if (!mask) {
						var edgeStop = 20 / (w - 16);
						mask = ctx.createLinearGradient(8, 0, w - 8, 0);
						mask.addColorStop(0, "rgba(0,0,0,0)");
						mask.addColorStop(edgeStop, "rgba(0,0,0,0.6)");
						mask.addColorStop(1 - edgeStop, "rgba(0,0,0,0.6)");
						mask.addColorStop(1, "rgba(0,0,0,0)");
					}
					ctx.globalCompositeOperation = "destination-out";
					ctx.fillStyle = mask;
					ctx.fillRect(8, hy - 170, w - 16, 340);
					ctx.globalCompositeOperation = "source-over";
				}
			}
			var lines = Math.min(36, Math.max(6, Math.round(h / 55)));
			for (i = 0; i < lines; i++) {
				var travel = 420 + 380 * rnd(i, 3), speed = 1000 + 700 * rnd(i, 4), tv = travel / speed, cyc = tv + 0.5 + 2.1 * rnd(i, 5);
				var u = (sec + rnd(i, 6) * cyc) % cyc;
				if (u > tv) continue;
				var q = u / tv, ls = i + Math.floor((sec + rnd(i, 6) * cyc) / cyc) * 41;
				var onLeft = rnd(ls, 1) < 0.5;
				var x0 = onLeft ? 6 + 40 * rnd(ls, 7) : w - 6 - 40 * rnd(ls, 7), y0 = (h + 200) * rnd(ls, 9);
				var lean = (onLeft ? 1 : -1) * 0.12, dx = Math.sin(lean), dy = -Math.cos(lean);
				var slen = 50 + 130 * rnd(ls, 10), hd = travel * q;
				var hx2 = x0 + dx * hd, hy2 = y0 + dy * hd, tx = hx2 - dx * slen, ty = hy2 - dy * slen;
				var inner = Math.min(hx2, w - hx2), la = Math.sin(q * Math.PI) * Math.max(0, Math.min(1, 1 - (inner - 14) / 46));
				if (la <= 0.01) continue;
				var sl = ctx.createLinearGradient(tx, ty, hx2, hy2);
				sl.addColorStop(0, "rgba(235,255,220,0)");
				sl.addColorStop(1, "rgba(235,255,220," + (0.6 * la) + ")");
				ctx.strokeStyle = sl;
				ctx.lineWidth = 1 + 1.2 * rnd(ls, 11);
				ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx2, hy2); ctx.stroke();
			}
		}
	};

	var CATEGORY_EFFECT = {
		Katon: "haze", Suiton: "water", Raiton: "storm", Hyoton: "snow", Genjutsu: "glitch", Fuuinjutsu: "unseal", Doujutsu: "scan", Shakuton: "suns", Yoton: "lava",
		Fuuton: "wind", Doton: "earth", Futton: "boil", Enton: "blackfire", Jiton: "magnet", Taiton: "typhoon", Ranton: "circus", Jinton: "dustcube",
		Shoton: "crystals", Bakuton: "blasts", Kinjutsu: "tags", Taijutsu: "taijutsu", Bukijutsu: "weapons", Kenjutsu: "slash"
	};
	var TILT_DEGREES = 8;

	function tierOf(rank) {
		var r = String(rank || "").charAt(0).toUpperCase();
		return r === "S" ? "S" : r === "A" ? "A" : null;
	}
	function hasOwn(element) { return !!CATEGORY_EFFECT[element]; }

	var openedAt = null;

	function forCard(canvas, rank, element, accent, w, h, dpr, allowTilt) {
		var tier = tierOf(rank);
		if (!tier) return null;
		var names = tier === "S" ? ["foil"] : ["spin"].concat(CATEGORY_EFFECT[element] ? [CATEGORY_EFFECT[element]] : []);
		var state = canvas.__techniqueFx;
		if (!state) {
			state = canvas.__techniqueFx = { pointer: { x: 0.5, y: 0.4, tx: 0.5, ty: 0.4, over: false }, tilt: false, lastFrame: -1 };
			canvas.addEventListener("mousemove", function (e) {
				state.pointer.over = true;
				state.pointer.tx = Math.min(1, Math.max(0, e.offsetX / canvas.offsetWidth));
				state.pointer.ty = Math.min(1, Math.max(0, e.offsetY / canvas.offsetHeight));
				if (state.tilt) {
					canvas.style.imageRendering = "auto"; // the page asks for "pixelated", which turns a tilted edge into stairs
					canvas.style.transform = "perspective(1100px) rotateX(" + ((0.5 - state.pointer.ty) * 2 * TILT_DEGREES).toFixed(2) + "deg) rotateY(" + ((state.pointer.tx - 0.5) * 2 * TILT_DEGREES).toFixed(2) + "deg)";
				}
			});
			canvas.addEventListener("mouseleave", function () {
				state.pointer.over = false;
				if (state.tilt) { canvas.style.imageRendering = ""; canvas.style.transform = ""; }
			});
		}
		state.tilt = !!allowTilt && names.some(function (n) { return effects[n].tilt; });
		canvas.style.transition = state.tilt ? "transform 0.1s ease-out" : "";
		if (!state.tilt) { canvas.style.transform = ""; canvas.style.imageRendering = ""; }
		var pointer = state.pointer;
		var layers = names.map(function (n) {
			var c = document.createElement("canvas");
			c.width = Math.round(w * dpr);
			c.height = Math.round(h * dpr);
			return { fx: effects[n], c: c, x: c.getContext("2d"), dead: false };
		});
		return {
			tier: tier,
			draw: function (ctx, t, src, over) {
				if (openedAt === null) openedAt = t;
				if (t !== state.lastFrame) {
					state.lastFrame = t;
					if (!pointer.over) { pointer.tx = 0.5 + 0.38 * Math.sin(t / 2300); pointer.ty = 0.42 + 0.3 * Math.sin(t / 1900 + 1); }
					pointer.x += (pointer.tx - pointer.x) * 0.12;
					pointer.y += (pointer.ty - pointer.y) * 0.12;
				}
				layers.forEach(function (L) {
					if (L.dead || !!L.fx.over !== over) return;
					L.x.setTransform(1, 0, 0, 1, 0, 0);
					L.x.clearRect(0, 0, L.c.width, L.c.height);
					L.x.scale(dpr, dpr);
					L.x.save();
					try {
						L.fx.draw(L.x, w, h, L.fx.once ? t - openedAt : t, accent, pointer, src);
					} catch (e) { // a fault in one effect must not take the card down with it
						L.dead = true;
						if (window.console) console.error("Technique effect failed:", e);
					}
					L.x.restore();
					ctx.save();
					ctx.setTransform(1, 0, 0, 1, 0, 0);
					ctx.globalCompositeOperation = L.fx.blend === "screen" ? "screen" : "source-over";
					ctx.drawImage(L.c, 0, 0);
					ctx.restore();
				});
			}
		};
	}

	return { tierOf: tierOf, hasOwn: hasOwn, forCard: forCard, categoryEffect: CATEGORY_EFFECT };
})();
