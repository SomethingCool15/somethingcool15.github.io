// The look of a Shinobi card that the player chose (UI/CardBuilder.dm keeps it, UI/CharacterCard.js draws it, UI/CardBuilder.js edits it).
// This file holds the choices, the colour scheme, the textures, the frames and the emblems. It needs UI/CanvasCard.js loaded first.
// The server checks every choice again (card_style_clean in UI/CardBuilder.dm). If a list of choices changes here, change it there too.
window.CardStyle = (function () {
	var CC = window.CanvasCard;

	// key, name, card width, card height (in card pixels; UI/CardBuilder.dm has the same sizes for the first size of the window)
	var LAYOUTS = [
		["classic", "Classic", 290, 378],
		["banner", "Wide banner", 440, 246],
		["poster", "Poster", 290, 410],
		["minimal", "Minimal", 290, 376],
		["ledger", "Ledger", 290, 424],
		["bingo", "Bingo book", 290, 424]
	];
	var FRAMES = [["seal", "Seal tag"], ["plain", "Plain"], ["double", "Double rule"], ["torn", "Torn paper"], ["scroll", "Scroll"]];
	var TEXTURES = [["none", "None"], ["paper", "Paper"], ["steel", "Steel"], ["wood", "Wood"], ["cloth", "Cloth"]];
	var STATS = [["radar", "Radar"], ["bars", "Bars"], ["numbers", "Numbers"], ["none", "None"]];
	var CROPS = [["face", "Face"], ["bust", "Bust"], ["full", "Full"]];
	var PSIZES = [["s", "Small"], ["m", "Medium"], ["l", "Large"]];
	var EMBLEMS = [["none", "None"], ["village", "Village symbol"], ["clan", "Clan symbol"], ["leaf", "Leaf"], ["sand", "Sand"], ["mist", "Mist"], ["leaving", "Leaving"], ["sound", "Sound"], ["shinobi", "Shinobi"]];
	// Which glyph of UI/Kanji.png each emblem is (UI/Kanji.dm lists them)
	var KANJI_INDEX = { leaf: 0, sand: 1, mist: 2, leaving: 3, sound: 4, shinobi: 5 };
	var SHOWS = [["clan", "Clan"], ["village", "Village"], ["age", "Age"], ["class", "Class"], ["rank", "Grade"], ["moniker", "Moniker"], ["techniques", "Techniques"], ["missions", "Missions"]];
	var MOTTO_MAX = 40;
	// Animated effects (UI/CardEffects.js draws them). key, name, need: a grade tier (1 = C, 2 = B, 3 = A, 4 = S) or "reward" (an admin gives it).
	// The server has the same table (card_fx_tiers, card_fx_rewards in UI/CardBuilder.dm) and decides what a player may use.
	var FX = [
		["none", "None", 0],
		["glint", "Sheen", 2],
		["foil", "Metal foil", 3],
		["leaves", "Leaves (Konoha)", 3], ["sand", "Drifting sand (Suna)", 3], ["mist", "Mist (Kiri)", 3], ["stamp", "Bounty stamp (Missing-nin)", 3],
		["holo", "Holo sheen", 4],
		["aura_fire", "Fire aura", 4], ["aura_water", "Water aura", 4], ["aura_wind", "Wind aura", 4], ["aura_earth", "Earth aura", 4], ["aura_lightning", "Lightning aura", 4],
		["sakura", "Cherry blossoms", "reward"], ["fireflies", "Fireflies", "reward"], ["snow", "Snowfall", "reward"], ["storm", "Thunderstorm", "reward"],
		["ink", "Ink wash", "reward"], ["golddust", "Gold dust", "reward"], ["bloodmoon", "Blood moon", "reward"], ["chains", "Chains", "reward"]
	];
	// The big faint kanji behind everything on the card. key, name, the character code. "village" is the kanji of the village on the card (see markGlyph); there are no characters typed by a player, only these.
	var MARKS = [
		["none", "None", 0], ["village", "Your village", 0],
		["shinobi", "Shinobi", 0x5fcd], ["fire", "Fire", 0x706b], ["water", "Water", 0x6c34], ["wind", "Wind", 0x98a8], ["lightning", "Lightning", 0x96f7], ["earth", "Earth", 0x571f],
		["ice", "Ice", 0x6c37], ["snow", "Snow", 0x96ea], ["storm", "Storm", 0x5d50], ["sky", "Sky", 0x7a7a], ["moon", "Moon", 0x6708], ["sun", "Sun", 0x65e5],
		["shadow", "Shadow", 0x5f71], ["darkness", "Darkness", 0x95c7], ["light", "Light", 0x5149], ["void", "Nothing", 0x7121],
		["dragon", "Dragon", 0x9f8d], ["tiger", "Tiger", 0x864e], ["wolf", "Wolf", 0x72fc], ["demon", "Demon", 0x9b3c], ["blade", "Blade", 0x5263], ["blood", "Blood", 0x8840],
		["blossom", "Blossom", 0x685c], ["dream", "Dream", 0x5922], ["soul", "Soul", 0x9b42], ["will", "Will", 0x5fd7], ["bond", "Bond", 0x7d46], ["friend", "Friend", 0x53cb], ["power", "Power", 0x529b], ["life", "Life", 0x751f]
	];
	// The character to draw for a style on a card: the village kanji, one of the list, or "" for none.
	function markGlyph(st, d) {
		var k = st && st.mark;
		if (!k || k === "none") return "";
		if (k === "village") {
			var v = String((d && d.village) || "");
			return String.fromCharCode(/^Konoha/.test(v) ? 0x8449 : /^Suna/.test(v) ? 0x7802 : /^Kiri/.test(v) ? 0x9727 : /^Oto/.test(v) ? 0x97f3 : 0x5fcd);
		}
		for (var i = 0; i < MARKS.length; i++) if (MARKS[i][0] === k) return MARKS[i][2] ? String.fromCharCode(MARKS[i][2]) : "";
		return "";
	}
	var FXFRAMES = [["none", "None", 0], ["seals", "Glowing seals", 2], ["pulse", "Pulsing stamp", 3], ["shimmer", "Shimmering edge", 3], ["burn", "Burning edge", 4]];
	var TIER_GRADE = { 1: "C", 2: "B", 3: "A", 4: "S" };
	// What a locked effect says it needs
	function fxNeed(item) { return item[2] === "reward" ? "Reward from an admin" : "Needs grade " + TIER_GRADE[item[2]]; }

	function defaults() {
		var show = {};
		SHOWS.forEach(function (s) { show[s[0]] = 1; });
		return { layout: "classic", frame: "seal", accent: "", ground: "", dark: 1, texture: "none", show: show, stats: "radar", crop: "bust", psize: "m", motto: "", emblem: "none", mark: "none", fx: "none", fxFrame: "none" };
	}

	function okHex(h) { return typeof h === "string" && /^#[0-9a-fA-F]{6}$/.test(h); }
	function pick(list, v, def) {
		for (var i = 0; i < list.length; i++) if (list[i][0] === v) return v;
		return def;
	}
	function cleanMotto(t) {
		t = String(t == null ? "" : t).replace(/<[^>]*>/g, "").replace(/[<>]/g, "").replace(/[^\x20-\x7e]/g, " ").replace(/ {2,}/g, " ").trim();
		return t.slice(0, MOTTO_MAX).trim();
	}
	function clean(raw) {
		var d = defaults();
		if (!raw || typeof raw !== "object") return d;
		var out = defaults();
		out.layout = pick(LAYOUTS, raw.layout, d.layout);
		out.frame = pick(FRAMES, raw.frame, d.frame);
		out.accent = okHex(raw.accent) ? raw.accent.toLowerCase() : "";
		out.ground = okHex(raw.ground) ? raw.ground.toLowerCase() : "";
		out.dark = raw.dark === 0 || raw.dark === "0" || raw.dark === false ? 0 : 1;
		out.texture = pick(TEXTURES, raw.texture, d.texture);
		var show = raw.show && typeof raw.show === "object" ? raw.show : {};
		SHOWS.forEach(function (s) {
			var v = show[s[0]];
			out.show[s[0]] = v === 0 || v === "0" || v === false ? 0 : 1;
		});
		out.stats = pick(STATS, raw.stats, d.stats);
		out.crop = pick(CROPS, raw.crop, d.crop);
		out.psize = pick(PSIZES, raw.psize, d.psize);
		out.motto = cleanMotto(raw.motto);
		out.emblem = pick(EMBLEMS, raw.emblem, d.emblem);
		out.mark = pick(MARKS, raw.mark, d.mark);
		out.fx = pick(FX, raw.fx, d.fx);
		out.fxFrame = pick(FXFRAMES, raw.fxFrame, d.fxFrame);
		return out;
	}
	function layoutInfo(key) {
		for (var i = 0; i < LAYOUTS.length; i++) if (LAYOUTS[i][0] === key) return { key: key, name: LAYOUTS[i][1], w: LAYOUTS[i][2], h: LAYOUTS[i][3] };
		return { key: "classic", name: "Classic", w: 290, h: 378 };
	}

	// ---- colours ----
	function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
	function hex(r, g, b) { function c(v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); } return "#" + c(r) + c(g) + c(b); }
	function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
	function lum(h) { var x = rgb(h); return 0.299 * x[0] + 0.587 * x[1] + 0.114 * x[2]; }
	function alpha(h, a) { var x = rgb(h); return "rgba(" + x[0] + "," + x[1] + "," + x[2] + "," + a + ")"; }

	var VILLAGE_PALETTES = {
		"Konohagakure": { accent: "#9a3a30", edge: "#c05a4c" },
		"Sunagakure": { accent: "#a35d2c", edge: "#c98a4a" },
		"Kirigakure": { accent: "#31667a", edge: "#4d94a8" },
		"default": { accent: "#5c5c5c", edge: "#7a7a7a" },
		"redacted": { accent: "#2b2b2b", edge: "#464646" }
	};

	// The dark card is the colour scheme the card always had. The light card is parchment and ink.
	var DARK = { ground: "#111113", slot: "#0c0c0e", line: "#3a3a40", label: "#8d8a80", value: "#e9e4d4", rule: "#d8cdb0", slip: "#17171a", tagBg: "#e6dcc0", tagInk: "#1a1612", light: false };
	var LIGHT = { ground: "#ece3cb", slot: "#ddd2b4", line: "#b8aa86", label: "#74664c", value: "#201a12", rule: "#4a3b26", slip: "#e3d9be", tagBg: "#2b241b", tagInk: "#f1e8d0", light: true };

	// A ground the player chose: the text and the lines are worked out from how light it is.
	function fromGround(g) {
		var light = lum(g) > 150, text = light ? "#201a12" : "#e9e4d4";
		return {
			ground: g, light: light, value: text,
			slot: mix(g, "#000000", light ? 0.1 : 0.3),
			line: mix(g, text, 0.22), label: mix(g, text, 0.55), rule: mix(g, text, 0.8),
			slip: mix(g, light ? "#000000" : "#ffffff", 0.05),
			tagBg: light ? "#2b241b" : "#e6dcc0", tagInk: light ? "#f1e8d0" : "#1a1612"
		};
	}

	// The colours and the text drawing a card uses. d is the card data (the village and the redacted flag decide the default accent).
	function theme(st, d) {
		var base = okHex(st.ground) ? fromGround(st.ground) : (st.dark ? DARK : LIGHT);
		var T = {};
		for (var k in base) T[k] = base[k];
		var pal = d.redacted ? VILLAGE_PALETTES.redacted : (VILLAGE_PALETTES[d.village] || VILLAGE_PALETTES["default"]);
		if (okHex(st.accent)) { T.accent = st.accent; T.edge = mix(st.accent, "#ffffff", 0.25); }
		else { T.accent = pal.accent; T.edge = pal.edge; }
		if (T.light && !okHex(st.accent)) T.edge = pal.accent;
		T.onAccent = lum(T.accent) > 150 ? "#1a1612" : "#f6ecd2";
		T.outline = !T.light;
		T.mix = mix;
		T.alpha = alpha;
		// y is the "legacy" y of UI/CanvasCard.js (the text sits 0.825 sizes above it); cy is the middle of the ink
		T.t = function (ctx, text, x, y, align, size, color) {
			if (T.outline) { CC.outlinedText(ctx, text, x, y, align, size, color); return; }
			if (size < 11) size = 11;
			ctx.font = size + "px PixelUI, sans-serif";
			ctx.textAlign = align || "left";
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = color || T.value;
			ctx.fillText(text, x, y - 0.825 * size);
		};
		T.tc = function (ctx, text, x, cy, align, size, color) { T.t(ctx, text, x, cy + 1.05 * size, align, size, color); };
		// Text on a field of the accent colour: pale text keeps the outline of the dark card, dark text has none (an outline would blur it)
		T.ta = function (ctx, text, x, cy, align, size) {
			if (T.outline && T.onAccent !== "#1a1612") { T.tc(ctx, text, x, cy, align, size, T.onAccent); return; }
			if (size < 11) size = 11;
			ctx.font = size + "px PixelUI, sans-serif";
			ctx.textAlign = align || "left";
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = T.onAccent;
			ctx.fillText(text, x, cy + 0.225 * size);
		};
		return T;
	}

	// ---- textures (drawn once for a size, then copied) ----
	var seedValue = 1;
	function seed(n) { seedValue = n; }
	function rand() { seedValue = (seedValue * 9301 + 49297) % 233280; return seedValue / 233280; }
	var cache = {}, cacheCount = 0;

	function buildTexture(kind, W, H, T, g) {
		// strong is the colour that shows on this ground (pale on a dark card, dark on a light card), weak is the other one
		var strong = T.light ? "0,0,0" : "255,255,255", weak = T.light ? "255,255,255" : "0,0,0", i, n;
		seed(11 + W + H);
		if (kind === "paper") {
			n = Math.min(6000, Math.round(W * H * 0.04));
			for (i = 0; i < n; i++) {
				g.fillStyle = "rgba(" + (rand() < 0.65 ? strong : weak) + "," + (0.04 + rand() * 0.12) + ")";
				g.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), rand() < 0.15 ? 2 : 1, 1);
			}
			g.lineWidth = 1;
			for (i = 0; i < 140; i++) {
				var fx = rand() * W, fy = rand() * H, fl = 3 + rand() * 9, fa = (rand() - 0.5) * 1.4;
				g.strokeStyle = "rgba(" + (rand() < 0.7 ? strong : weak) + "," + (0.06 + rand() * 0.1) + ")";
				g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl); g.stroke();
			}
			var v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
			v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(90,55,15," + (T.light ? 0.22 : 0.3) + ")");
			g.fillStyle = v; g.fillRect(0, 0, W, H);
		} else if (kind === "steel") {
			g.fillStyle = "rgba(120,145,170," + (T.light ? 0.14 : 0.1) + ")"; g.fillRect(0, 0, W, H);
			for (i = 0; i < 330; i++) {
				g.fillStyle = "rgba(" + (rand() < 0.82 ? strong : weak) + "," + (0.03 + rand() * 0.1) + ")";
				g.fillRect(Math.floor(rand() * W) - 30, Math.floor(rand() * H), 30 + rand() * 190, 1);
			}
			g.fillStyle = "rgba(" + strong + ",0.025)";
			for (var ly = 0; ly < H; ly += 2) g.fillRect(0, ly, W, 1);
			var sh = g.createLinearGradient(0, 0, W, H * 0.55);
			sh.addColorStop(0, "rgba(255,255,255,0)"); sh.addColorStop(0.22, "rgba(255,255,255," + (T.light ? 0.4 : 0.15) + ")");
			sh.addColorStop(0.45, "rgba(255,255,255,0)"); sh.addColorStop(0.72, "rgba(255,255,255," + (T.light ? 0.28 : 0.1) + ")"); sh.addColorStop(1, "rgba(255,255,255,0)");
			g.fillStyle = sh; g.fillRect(0, 0, W, H);
		} else if (kind === "wood") {
			g.fillStyle = "rgba(135,78,30," + (T.light ? 0.2 : 0.3) + ")"; g.fillRect(0, 0, W, H);
			var bend = rand() * 6;
			for (var y = -6; y < H + 6; y += 3 + Math.floor(rand() * 4)) {
				var amp = 1 + rand() * 2.5, fr = 0.012 + rand() * 0.02, ph = rand() * 6.28;
				g.strokeStyle = "rgba(35,16,4," + (0.14 + rand() * 0.2) + ")";
				g.lineWidth = rand() < 0.25 ? 2 : 1;
				g.beginPath();
				for (var x = 0; x <= W + 6; x += 6) {
					var py = y + Math.sin(x * fr + ph) * amp + Math.sin(x * 0.004 + y * 0.012 + bend) * 7;
					if (x === 0) g.moveTo(x, py); else g.lineTo(x, py);
				}
				g.stroke();
				if (rand() < 0.55) {
					g.strokeStyle = "rgba(255,215,160," + (T.light ? 0.2 : 0.1) + ")";
					g.lineWidth = 1;
					g.beginPath();
					for (x = 0; x <= W + 6; x += 6) { py = y + 2 + Math.sin(x * fr + ph) * amp + Math.sin(x * 0.004 + y * 0.012 + bend) * 7; if (x === 0) g.moveTo(x, py); else g.lineTo(x, py); }
					g.stroke();
				}
			}
			for (i = 0; i < 2; i++) {
				var kx = 30 + rand() * (W - 60), ky = 30 + rand() * (H - 60);
				for (var r = 3; r <= 15; r += 3) {
					g.strokeStyle = "rgba(35,16,4," + (0.34 - r * 0.016) + ")";
					g.lineWidth = 1;
					g.beginPath(); g.ellipse(kx, ky, r * 1.8, r * 0.8, 0, 0, 6.2832); g.stroke();
				}
			}
		} else if (kind === "cloth") {
			g.fillStyle = "rgba(" + weak + "," + (T.light ? 0.08 : 0.2) + ")";
			for (var cy = 0; cy < H; cy += 2) g.fillRect(0, cy, W, 1);
			g.fillStyle = "rgba(" + strong + "," + (T.light ? 0.1 : 0.07) + ")";
			for (var cx = 0; cx < W; cx += 2) g.fillRect(cx, 0, 1, H);
			g.fillStyle = "rgba(" + strong + ",0.04)";
			for (cy = 0; cy < H; cy += 4) for (cx = (cy % 8 === 0 ? 0 : 2); cx < W; cx += 4) g.fillRect(cx, cy, 2, 2);
			for (i = 0; i < 220; i++) {
				g.fillStyle = "rgba(" + (rand() < 0.7 ? strong : weak) + "," + (0.07 + rand() * 0.1) + ")";
				if (rand() < 0.5) g.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 4 + rand() * 9, 1);
				else g.fillRect(Math.floor(rand() * W), Math.floor(rand() * H), 1, 4 + rand() * 9);
			}
		}
	}

	// Draws the texture over the whole W by H card. A clip set by the caller keeps it inside a frame's shape.
	function drawTexture(ctx, kind, W, H, T) {
		if (!kind || kind === "none") return;
		var s = ctx.getTransform ? ctx.getTransform().a : 1;
		var key = [kind, W, H, Math.round(s * 100), T.light ? 1 : 0].join("|");
		var off = cache[key];
		if (!off) {
			if (cacheCount > 40) { cache = {}; cacheCount = 0; }
			off = document.createElement("canvas");
			off.width = Math.max(1, Math.ceil(W * s));
			off.height = Math.max(1, Math.ceil(H * s));
			var g = off.getContext("2d");
			g.scale(s, s);
			buildTexture(kind, W, H, T, g);
			cache[key] = off;
			cacheCount++;
		}
		ctx.save();
		ctx.imageSmoothingEnabled = false;
		ctx.drawImage(off, 0, 0, W, H);
		ctx.restore();
	}

	// ---- frames ----
	// The space a frame keeps free round the content
	var PADS = {
		seal: { l: 12, t: 12, r: 12, b: 12 },
		plain: { l: 12, t: 12, r: 12, b: 12 },
		double: { l: 16, t: 16, r: 16, b: 16 },
		torn: { l: 16, t: 16, r: 16, b: 16 },
		scroll: { l: 20, t: 28, r: 20, b: 28 }
	};

	function tornPoints(W, H) {
		var pts = [], m = 3, x, y;
		seed(5 + W * 3 + H);
		function bite() { return rand() < 0.12 ? 4 + rand() * 3 : rand() * 3.2; }
		for (x = m; x < W - m; x += 4 + rand() * 5) pts.push([x, m + bite()]);
		for (y = m; y < H - m; y += 4 + rand() * 5) pts.push([W - m - bite(), y]);
		for (x = W - m; x > m; x -= 4 + rand() * 5) pts.push([x, H - m - bite()]);
		for (y = H - m; y > m; y -= 4 + rand() * 5) pts.push([m + bite(), y]);
		return pts;
	}
	function pathPoints(ctx, pts, W, H, shrink) {
		var sx = shrink ? (W - shrink * 2) / W : 1, sy = shrink ? (H - shrink * 2) / H : 1;
		ctx.beginPath();
		for (var i = 0; i < pts.length; i++) {
			var x = W / 2 + (pts[i][0] - W / 2) * sx, y = H / 2 + (pts[i][1] - H / 2) * sy;
			if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
		}
		ctx.closePath();
	}

	// A rod of the scroll, drawn in bands: dark edge, light, body, shade, dark edge
	function drawRod(ctx, T, W, y) {
		var base = T.accent;
		var bands = [[0, 2, "#000000", 0.5], [2, 3, "#ffffff", 0.28], [5, 6, null, 0], [11, 3, "#000000", 0.25], [14, 2, "#000000", 0.5]];
		for (var i = 0; i < bands.length; i++) {
			var b = bands[i];
			ctx.fillStyle = b[2] ? mix(base, b[2], b[3]) : base;
			ctx.fillRect(6, y + b[0], W - 12, b[1]);
		}
		var knob = mix(base, "#000000", 0.35), knobHi = mix(base, "#ffffff", 0.2);
		[[0, 8], [W - 8, 8]].forEach(function (k) {
			ctx.fillStyle = "#000000"; ctx.fillRect(k[0], y - 1, 8, 18);
			ctx.fillStyle = knob; ctx.fillRect(k[0] + 1, y, 6, 16);
			ctx.fillStyle = knobHi; ctx.fillRect(k[0] + 2, y + 2, 2, 12);
		});
	}

	// The ground, the texture and the parts of the frame that go under the content
	function paintBackground(ctx, st, T, W, H) {
		var f = st.frame;
		if (f === "torn") {
			var pts = tornPoints(W, H);
			pathPoints(ctx, pts, W, H, 0);
			ctx.fillStyle = T.light ? T.mix(T.ground, "#ffffff", 0.6) : T.mix(T.ground, T.value, 0.5);
			ctx.fill();
			pathPoints(ctx, pts, W, H, 2.5);
			ctx.fillStyle = T.ground;
			ctx.fill();
			ctx.save();
			pathPoints(ctx, pts, W, H, 2.5);
			ctx.clip();
			drawTexture(ctx, st.texture, W, H, T);
			ctx.restore();
		} else if (f === "scroll") {
			ctx.fillStyle = T.ground;
			ctx.fillRect(9, 10, W - 18, H - 20);
			ctx.save();
			ctx.beginPath(); ctx.rect(9, 10, W - 18, H - 20); ctx.clip();
			drawTexture(ctx, st.texture, W, H, T);
			var top = ctx.createLinearGradient(0, 14, 0, 24);
			top.addColorStop(0, "rgba(0,0,0,0.3)"); top.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = top; ctx.fillRect(9, 14, W - 18, 10);
			var bot = ctx.createLinearGradient(0, H - 14, 0, H - 24);
			bot.addColorStop(0, "rgba(0,0,0,0.3)"); bot.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = bot; ctx.fillRect(9, H - 24, W - 18, 10);
			ctx.restore();
			ctx.fillStyle = T.mix(T.ground, "#000000", 0.45);
			ctx.fillRect(9, 10, 1, H - 20); ctx.fillRect(W - 10, 10, 1, H - 20);
			drawRod(ctx, T, W, 0);
			drawRod(ctx, T, W, H - 16);
		} else {
			ctx.fillStyle = T.ground;
			ctx.fillRect(0, 0, W, H);
			drawTexture(ctx, st.texture, W, H, T);
		}
	}

	// Sets the clip to the shape of the card, so an effect does not draw outside a torn edge
	function clipShape(ctx, st, W, H) {
		if (st.frame === "torn") pathPoints(ctx, tornPoints(W, H), W, H, 2.5);
		else { ctx.beginPath(); ctx.rect(0, 0, W, H); }
		ctx.clip();
	}

	// The parts of the frame that go over the content
	function paintFrame(ctx, st, T, W, H) {
		var f = st.frame, i;
		if (f === "seal") {
			var rows = [[T.rule, 2], [null, 2], [T.rule, 1], [null, 2]], o = 0;
			for (i = 0; i < rows.length; i++) {
				var t = rows[i][1];
				if (rows[i][0]) {
					ctx.fillStyle = rows[i][0];
					ctx.fillRect(o, o, W - 2 * o, t);
					ctx.fillRect(o, H - o - t, W - 2 * o, t);
					ctx.fillRect(o, o + t, t, H - 2 * o - 2 * t);
					ctx.fillRect(W - o - t, o + t, t, H - 2 * o - 2 * t);
				}
				o += t;
			}
			ctx.fillStyle = T.accent;
			ctx.fillRect(0, 0, 18, 2); ctx.fillRect(0, 2, 2, 16);
			ctx.fillRect(W - 18, H - 2, 18, 2); ctx.fillRect(W - 2, H - 18, 2, 16);
		} else if (f === "plain") {
			ctx.strokeStyle = T.rule; ctx.lineWidth = 1;
			ctx.strokeRect(5.5, 5.5, W - 11, H - 11);
		} else if (f === "double") {
			ctx.strokeStyle = T.accent; ctx.lineWidth = 2;
			ctx.strokeRect(5, 5, W - 10, H - 10);
			ctx.strokeStyle = T.rule; ctx.lineWidth = 1;
			ctx.strokeRect(9.5, 9.5, W - 19, H - 19);
			ctx.fillStyle = T.accent;
			[[8, 8], [W - 12, 8], [8, H - 12], [W - 12, H - 12]].forEach(function (p) { ctx.fillRect(p[0], p[1], 4, 4); });
		}
	}

	// ---- emblems ----
	var tinted = {};
	// A glyph of the kanji sheet in one colour (the sheet is white on clear)
	function kanjiImage(sheet, index, color) {
		var key = index + color;
		if (tinted[key]) return tinted[key];
		var cv = document.createElement("canvas");
		cv.width = 16; cv.height = 16;
		var g = cv.getContext("2d");
		g.drawImage(sheet, index * 16, 0, 16, 16, 0, 0, 16, 16);
		g.globalCompositeOperation = "source-in";
		g.fillStyle = color;
		g.fillRect(0, 0, 16, 16);
		tinted[key] = cv;
		return cv;
	}
	// The picture of the chosen emblem, or null (no emblem, or the village or clan has no symbol)
	function emblemSource(st, imgs, color) {
		var e = st.emblem;
		if (e === "village") return imgs.village || null;
		if (e === "clan") return imgs.clan || null;
		if (KANJI_INDEX[e] != null && imgs.kanji) return kanjiImage(imgs.kanji, KANJI_INDEX[e], color);
		return null;
	}

	return {
		LAYOUTS: LAYOUTS, FRAMES: FRAMES, TEXTURES: TEXTURES, STATS: STATS, CROPS: CROPS, PSIZES: PSIZES, EMBLEMS: EMBLEMS, MARKS: MARKS, markGlyph: markGlyph, SHOWS: SHOWS, MOTTO_MAX: MOTTO_MAX, FX: FX, FXFRAMES: FXFRAMES, TIER_GRADE: TIER_GRADE, fxNeed: fxNeed,
		defaults: defaults, clean: clean, cleanMotto: cleanMotto, okHex: okHex, layoutInfo: layoutInfo,
		theme: theme, mix: mix, lum: lum, alpha: alpha,
		drawTexture: drawTexture, clipShape: clipShape, paintBackground: paintBackground, paintFrame: paintFrame, PADS: PADS,
		emblemSource: emblemSource, rand: rand, seed: seed
	};
})();
