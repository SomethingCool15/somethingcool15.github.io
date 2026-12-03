
// The Shinobi card page. drawCard() draws one card from the data the game built (get_character_card_payload in UI/CharacterCard.dm) and the style the player chose (UI/CardStyle.js).
// The builder window (UI/CardBuilder.js) calls the same drawCard() for its preview, so the preview and the real card cannot differ.
// y values in the text calls are the "legacy" y of UI/CanvasCard.js (T.t) or the middle of the text (T.tc).
(function () {
	var CC = window.CanvasCard;
	var CS = window.CardStyle;
	var PF = { s: 0.85, m: 1, l: 1.2 };
	// the square part of the portrait (192 by 192: the 32 pixel sprite, 6 times) that each crop shows
	var CROPS = { face: [54, 12, 78, 78], bust: [42, 0, 102, 102], full: [6, 6, 180, 180] };
	var RANKS = ["D", "C", "B", "A", "S"];
	var SHORT = { Strength: "STR", Endurance: "END", Agility: "AGI", Speed: "SPD", Stamina: "STA", Control: "CON" };
	var CURVE = 0.3;

	function clipText(ctx, text, size, maxW) {
		ctx.font = size + "px PixelUI, sans-serif";
		text = String(text);
		if (ctx.measureText(text).width <= maxW) return text;
		while (text.length > 1 && ctx.measureText(text + "...").width > maxW) text = text.slice(0, -1);
		return text + "...";
	}
	function textWidth(ctx, text, size) {
		ctx.font = size + "px PixelUI, sans-serif";
		return ctx.measureText(String(text)).width;
	}
	function curve(v, cap) { return Math.pow(Math.min((Number(v) || 0) / (cap || 1), 1), CURVE); }
	function shortName(n) { return SHORT[n] || String(n).slice(0, 3).toUpperCase(); }

	// ---- the data a layout draws ----
	function buildFacts(c) {
		var d = c.d, out = [];
		function add(key, label, short, value, icon) {
			if (c.show[key]) out.push({ key: key, label: label, short: short, value: String(value), icon: icon });
		}
		add("clan", "Clan", "Clan", d.clan, c.imgs.clan);
		add("village", "Village", "Village", d.village, c.imgs.village);
		add("age", "Age", "Age", d.age);
		add("class", "Class", "Class", d.classname);
		add("rank", "Grade", "Grade", d.grade);
		add("moniker", "Moniker", "Moniker", d.moniker);
		add("techniques", "Techniques Known", "Techniques", d.techniques);
		return out;
	}
	function factsWithout(c, key) { return c.facts.filter(function (f) { return f.key !== key; }); }

	// ---- pieces the layouts share ----
	// A heading on a tag with a swallowtail end; a faint line runs from the tag to lineTo. cy is the middle of the tag.
	function tag(c, text, x, cy, lineTo) {
		var ctx = c.ctx, T = c.T, size = 11;
		text = String(text).toUpperCase();
		var tw = Math.ceil(textWidth(ctx, text, size)) + 16, h = 16;
		ctx.fillStyle = T.tagBg;
		ctx.beginPath();
		ctx.moveTo(x, cy - h / 2);
		ctx.lineTo(x + tw, cy - h / 2);
		ctx.lineTo(x + tw - 4, cy);
		ctx.lineTo(x + tw, cy + h / 2);
		ctx.lineTo(x, cy + h / 2);
		ctx.closePath();
		ctx.fill();
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.fillStyle = T.tagInk;
		ctx.fillText(text, x + 8, Math.round(cy + 0.225 * size));
		if (lineTo) {
			ctx.fillStyle = T.line;
			ctx.fillRect(x + tw + 8, Math.round(cy), lineTo - (x + tw + 8), 1);
		}
		return tw;
	}

	function underline(c, x1, x2, y) {
		if (c.T.outline) { CC.outlinedLine(c.ctx, x1, y, x2, y); return; }
		c.ctx.fillStyle = c.T.value;
		c.ctx.fillRect(Math.round(x1), Math.round(y), Math.round(x2 - x1), 1);
	}

	// The picture of the character: the chosen part of the sprite, drawn as a square with its top left at x, y
	function portraitImage(c, x, y, side) {
		var img = c.imgs.portrait, ctx = c.ctx;
		c.portrait = { x: x, y: y, side: side };
		if (!img) return;
		var r = c.red ? [0, 0, img.width, img.height] : CROPS[c.st.crop].map(function (v) { return v * img.width / 192; });
		ctx.imageSmoothingEnabled = false;
		if (c.red) ctx.filter = "grayscale(1)";
		ctx.drawImage(img, r[0], r[1], r[2], r[3], x, y, side, side);
		ctx.filter = "none";
	}

	// The emblem the player chose, centred on cx, cy. It is not drawn on a redacted card.
	function emblem(c, cx, cy, size, alpha, color) {
		if (c.red) return false;
		var src = CS.emblemSource(c.st, c.imgs, color || c.T.value);
		if (!src) return false;
		var ctx = c.ctx;
		ctx.save();
		ctx.imageSmoothingEnabled = false;
		ctx.globalAlpha = alpha == null ? 1 : alpha;
		ctx.drawImage(src, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size);
		ctx.restore();
		return true;
	}

	// The title line: the text with a short rule and a diamond on each side
	function motto(c, cx, cy, maxW, color) {
		var m = c.st.motto;
		if (!m || c.red) return false;
		var ctx = c.ctx, T = c.T;
		var text = clipText(ctx, m, 11, maxW);
		var tw = textWidth(ctx, text, 11);
		T.tc(ctx, text, cx, cy, "center", 11, color || T.label);
		var room = (maxW - tw) / 2 - 12;
		if (room >= 8) {
			var len = Math.min(26, room);
			[-1, 1].forEach(function (s) {
				var edge = cx + s * (tw / 2 + 6);
				ctx.fillStyle = T.line;
				ctx.fillRect(Math.round(s > 0 ? edge + 6 : edge - 6 - len), Math.round(cy), Math.round(len), 1);
				ctx.fillStyle = T.edge;
				ctx.beginPath();
				ctx.moveTo(edge, cy - 3); ctx.lineTo(edge + 3 * s, cy); ctx.lineTo(edge, cy + 3); ctx.lineTo(edge - 3 * s, cy);
				ctx.closePath();
				ctx.fill();
			});
		}
		return true;
	}

	// A label in grey, then the value; a value that is too long is cut with dots. A redacted value sits on a black bar. y is the legacy y.
	function factRow(c, f, x, y, maxW, short) {
		var ctx = c.ctx, T = c.T, SIZE = 11;
		var prefix = (short ? f.short : f.label) + ": ";
		T.t(ctx, prefix, x, y, "left", SIZE, T.label);
		var pw = textWidth(ctx, prefix, SIZE);
		if (c.red && f.value === "REDACTED") {
			var barW = textWidth(ctx, f.value, SIZE) + 8;
			ctx.fillStyle = "#000000";
			ctx.fillRect(x + pw, y - 15, barW, 13);
			T.t(ctx, f.value, x + pw + 4, y, "left", SIZE, T.value);
		} else {
			T.t(ctx, clipText(ctx, f.value, SIZE, maxW - pw), x + pw, y, "left", SIZE, T.value);
		}
	}

	function missionsTable(c, x, y, w) {
		var ctx = c.ctx, T = c.T, m = c.d.missions, colW = w / 5, rowH = 15;
		for (var i = 0; i < RANKS.length; i++) {
			var cx0 = x + i * colW;
			ctx.fillStyle = T.accent;
			ctx.fillRect(cx0, y, colW, rowH);
			ctx.fillStyle = T.slip;
			ctx.fillRect(cx0, y + rowH, colW, rowH);
			ctx.strokeStyle = T.line;
			ctx.lineWidth = 1;
			ctx.strokeRect(cx0 + 0.5, y + 0.5, colW - 1, rowH * 2 - 1);
			T.ta(ctx, RANKS[i], cx0 + colW / 2, y + rowH / 2, "center", 11);
			T.tc(ctx, String(m[RANKS[i]]), cx0 + colW / 2, y + rowH + rowH / 2, "center", 11, T.value);
		}
		return rowH * 2;
	}

	// The five ranks as small chips in one row: the letter on the accent, the count beside it
	function missionsChips(c, x, y, w) {
		var ctx = c.ctx, T = c.T, m = c.d.missions, gap = 4, cw = (w - gap * 4) / 5, h = 18;
		for (var i = 0; i < RANKS.length; i++) {
			var cx0 = Math.round(x + i * (cw + gap)), cwr = Math.round(cw);
			ctx.fillStyle = T.slip;
			ctx.fillRect(cx0, y, cwr, h);
			ctx.strokeStyle = T.line;
			ctx.lineWidth = 1;
			ctx.strokeRect(cx0 + 0.5, y + 0.5, cwr - 1, h - 1);
			ctx.fillStyle = T.accent;
			ctx.fillRect(cx0, y, 18, h);
			T.ta(ctx, RANKS[i], cx0 + 9, y + h / 2, "center", 11);
			T.tc(ctx, String(m[RANKS[i]]), cx0 + 18 + (cwr - 18) / 2, y + h / 2, "center", 11, T.value);
		}
		return h;
	}

	// ---- the stats ----
	function radar(c, cx, cy, r, short) {
		var ctx = c.ctx, T = c.T, stats = c.d.stats, cap = c.d.statCap, n = stats.length, i, a;
		function ang(k) { return (-90 + k * (360 / n)) * Math.PI / 180; }
		ctx.lineWidth = 1;
		ctx.strokeStyle = T.line;
		[0.25, 0.5, 0.75, 1.0].forEach(function (frac) {
			ctx.beginPath();
			for (var k = 0; k < n; k++) {
				var px = cx + r * frac * Math.cos(ang(k)), py = cy + r * frac * Math.sin(ang(k));
				if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
			}
			ctx.closePath();
			ctx.stroke();
		});
		for (i = 0; i < n; i++) {
			a = ang(i);
			ctx.beginPath();
			ctx.moveTo(cx, cy);
			ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
			ctx.stroke();
		}
		ctx.beginPath();
		for (i = 0; i < n; i++) {
			a = ang(i);
			var f = curve(stats[i][1], cap);
			if (i === 0) ctx.moveTo(cx + r * f * Math.cos(a), cy + r * f * Math.sin(a)); else ctx.lineTo(cx + r * f * Math.cos(a), cy + r * f * Math.sin(a));
		}
		ctx.closePath();
		ctx.fillStyle = T.alpha(T.edge, 0.35);
		ctx.fill();
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.fillStyle = T.edge;
		for (i = 0; i < n; i++) {
			a = ang(i);
			var g = curve(stats[i][1], cap), px = cx + r * g * Math.cos(a), py = cy + r * g * Math.sin(a), dr = 4;
			ctx.beginPath();
			ctx.moveTo(px, py - dr); ctx.lineTo(px + dr, py); ctx.lineTo(px, py + dr); ctx.lineTo(px - dr, py);
			ctx.closePath();
			ctx.fill();
		}
		for (i = 0; i < n; i++) {
			a = ang(i);
			var co = Math.cos(a), si = Math.sin(a), lx = cx + (r + 9) * co, ly = cy + (r + 9) * si;
			var align = co > 0.3 ? "left" : (co < -0.3 ? "right" : "center");
			var label = short ? shortName(stats[i][0]) : stats[i][0];
			if (si < -0.3) T.t(ctx, label, lx, ly - 2 + 0.6 * 11, align, 11, T.value);
			else if (si > 0.3) T.t(ctx, label, lx, ly + 2 + 1.5 * 11, align, 11, T.value);
			else T.tc(ctx, label, lx, ly, align, 11, T.value);
		}
	}

	function bars(c, x, y, w, h) {
		var ctx = c.ctx, T = c.T, stats = c.d.stats, cap = c.d.statCap, n = stats.length;
		var rowH = Math.max(12, Math.min(16, Math.floor(h / n))), top = y + Math.round((h - rowH * n) / 2);
		var full = w >= 200, labelW = full ? 68 : 34, valueW = 30;
		for (var i = 0; i < n; i++) {
			var cy = top + i * rowH + rowH / 2;
			T.tc(ctx, full ? stats[i][0] : shortName(stats[i][0]), x, cy, "left", 11, T.label);
			var bx = x + labelW, bw = w - labelW - valueW - 4, by = Math.round(cy - 4);
			ctx.fillStyle = T.slot;
			ctx.fillRect(bx, by, bw, 8);
			ctx.strokeStyle = T.line;
			ctx.lineWidth = 1;
			ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 7);
			ctx.fillStyle = T.edge;
			ctx.fillRect(bx + 1, by + 1, Math.round((bw - 2) * curve(stats[i][1], cap)), 6);
			ctx.fillStyle = T.slot;
			for (var k = 1; k < 10; k++) ctx.fillRect(Math.round(bx + 1 + (bw - 2) * k / 10), by + 1, 1, 6);
			T.tc(ctx, String(stats[i][1]), x + w, cy, "right", 11, T.value);
		}
	}

	function numbers(c, x, y, w, h) {
		var ctx = c.ctx, T = c.T, stats = c.d.stats, gap = 6, cw = (w - gap * 2) / 3, ch = Math.max(30, Math.min(38, (h - gap) / 2));
		var top = y + Math.round((h - (ch * 2 + gap)) / 2);
		for (var i = 0; i < stats.length; i++) {
			var cx0 = Math.round(x + (i % 3) * (cw + gap)), cy0 = Math.round(top + Math.floor(i / 3) * (ch + gap)), cwr = Math.round(cw);
			ctx.fillStyle = T.slip;
			ctx.fillRect(cx0, cy0, cwr, ch);
			ctx.strokeStyle = T.line;
			ctx.lineWidth = 1;
			ctx.strokeRect(cx0 + 0.5, cy0 + 0.5, cwr - 1, ch - 1);
			ctx.fillStyle = T.edge;
			ctx.fillRect(cx0, cy0, cwr, 2);
			T.tc(ctx, String(stats[i][1]), cx0 + cwr / 2, cy0 + ch / 2 - 3, "center", 14, T.value);
			T.tc(ctx, cwr >= 78 ? stats[i][0] : shortName(stats[i][0]), cx0 + cwr / 2, cy0 + ch - 9, "center", 11, T.label);
		}
	}

	// The stats chart the player chose, fitted into the box
	function stats(c, x, y, w, h) {
		var kind = c.st.stats, ctx = c.ctx, T = c.T;
		if (kind === "none") return;
		if (c.red) { T.tc(ctx, "CLASSIFIED", x + w / 2, y + h / 2, "center", 12, T.value); return; }
		if (kind === "bars") bars(c, x, y, w, h);
		else if (kind === "numbers") numbers(c, x, y, w, h);
		else {
			var short = w < 200;
			var labelW = short ? 26 : 46;
			var r = Math.min(48, (h - 39) / 2, ((w / 2 - labelW) / 0.866) - 9);
			r = Math.max(18, Math.floor(r));
			var extra = Math.min(8, Math.max(0, (h - (2 * r + 39)) / 2));
			radar(c, x + w / 2, y + extra + r + 19, r, short);
		}
	}

	// ---- layout: classic ----
	function classic(c) {
		var ctx = c.ctx, d = c.d, T = c.T, W = c.W, SIZE = 11, pf = c.pf, x0 = c.x0, x1 = c.x1;
		var portraitW = Math.round(78 * pf), portraitH = Math.round(56 * pf), portraitX = x0, portraitY = c.y0 + 6;
		var avatarX = portraitX + (portraitW - portraitH) / 2;
		ctx.fillStyle = T.slot;
		ctx.fillRect(portraitX, portraitY, portraitW, portraitH);
		c.aura = { x: portraitX, y: portraitY, w: portraitW, h: portraitH };
		portraitImage(c, avatarX, portraitY, portraitH);
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.strokeRect(portraitX, portraitY, portraitW, portraitH);

		var nameCx = portraitX + portraitW / 2, nameY = portraitY + portraitH + 26;
		var nameSize = CC.fitTextSize(ctx, d.name, portraitW + 6, 14, 11);
		var nameText = clipText(ctx, d.name, nameSize, portraitW + 6);
		T.t(ctx, nameText, nameCx, nameY, "center", nameSize, T.value);
		var nameWidth = textWidth(ctx, nameText, nameSize);
		var underlineY = nameY + nameSize * CC.INK_DESCENT_RATIO + 2;
		underline(c, nameCx - nameWidth / 2, nameCx + nameWidth / 2, underlineY);

		var slotSize = 13, slotX = x1 - 4 - slotSize;
		var infoX = portraitX + portraitW + 10, infoY = portraitY + 12, lineH = 15;
		var infoMaxW = slotX - 6 - infoX;
		c.facts.forEach(function (f) {
			if (f.key === "clan" || f.key === "village") {
				var sy = infoY - slotSize + 3;
				if (f.icon) {
					if (c.red) ctx.filter = "grayscale(1)";
					ctx.drawImage(f.icon, slotX, sy, slotSize, slotSize);
					ctx.filter = "none";
				} else {
					ctx.fillStyle = T.slot;
					ctx.fillRect(slotX, sy, slotSize, slotSize);
				}
				ctx.strokeStyle = T.edge;
				ctx.lineWidth = 1;
				ctx.strokeRect(slotX, sy, slotSize, slotSize);
			}
			factRow(c, f, infoX, infoY, infoMaxW, false);
			infoY += lineH;
		});

		var base = Math.max(infoY, underlineY + 8);
		if (motto(c, (x0 + x1) / 2, base - 3, x1 - x0)) base += 14;
		var y = base + 14;
		if (c.show.missions) {
			tag(c, "Missions completed", x0, y - 3, x1);
			missionsTable(c, x0, y + 12, x1 - x0);
			y += 12 + 30 + 18;
		}
		if (c.st.stats !== "none") {
			tag(c, "Stats", x0, y - 3, x1);
			var top = y + 14, h = c.y1 - top;
			emblem(c, (x0 + x1) / 2, top + h / 2, 64, 0.16, T.value);
			stats(c, x0, top, x1 - x0, h);
		} else {
			emblem(c, (x0 + x1) / 2, y + (c.y1 - y) / 2, 64, 0.16, T.value);
		}
	}

	// ---- layout: wide banner ----
	function banner(c) {
		var ctx = c.ctx, d = c.d, T = c.T, pf = c.pf, x0 = c.x0, x1 = c.x1, w = x1 - x0;
		var y = c.y0 + 2, barH = 36;
		ctx.fillStyle = T.accent;
		ctx.fillRect(x0, y, w, barH);
		ctx.fillStyle = T.edge;
		ctx.fillRect(x0, y + barH - 2, w, 2);
		var chipW = 0, rankText = "GRADE " + d.grade;
		if (c.show.rank) chipW = Math.ceil(textWidth(ctx, rankText, 11)) + 14;
		var emblemRoom = c.st.emblem !== "none" && !c.red ? 38 : 0;
		var nameMax = w - 20 - chipW - emblemRoom - (chipW ? 8 : 0);
		var nameSize = CC.fitTextSize(ctx, d.name, nameMax, 17, 11);
		T.ta(ctx, clipText(ctx, d.name, nameSize, nameMax), x0 + 10, y + barH / 2 - 1, "left", nameSize);
		var rx = x1 - 8;
		if (chipW) {
			ctx.fillStyle = T.ground;
			ctx.fillRect(rx - chipW, y + 9, chipW, barH - 20);
			ctx.strokeStyle = T.rule;
			ctx.lineWidth = 1;
			ctx.strokeRect(rx - chipW + 0.5, y + 9.5, chipW - 1, barH - 21);
			T.tc(ctx, rankText, rx - chipW / 2, y + 9 + (barH - 20) / 2, "center", 11, T.value);
			rx -= chipW + 8;
		}
		if (emblemRoom) emblem(c, rx - 17, y + barH / 2 - 1, 32, 1, T.onAccent);

		var by = y + barH + 10;
		var footer = (c.show.missions ? 40 : 0) + (c.st.motto && !c.red ? 22 : 0);
		var bh = Math.max(70, Math.min(124, c.y1 - by - footer));
		var ps = Math.min(Math.round(96 * pf), bh);
		ctx.fillStyle = T.slot;
		ctx.fillRect(x0, by, ps, ps);
		c.aura = { x: x0, y: by, w: ps, h: ps };
		portraitImage(c, x0, by, ps);
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.strokeRect(x0, by, ps, ps);

		var chart = c.st.stats !== "none";
		var chartW = chart ? 150 : 0;
		var fx = x0 + ps + 14, fw = w - ps - 14 - (chart ? chartW + 12 : 0);
		var fy = by + 12;
		c.facts.forEach(function (f) {
			if (f.key === "rank") return;
			factRow(c, f, fx, fy, fw, true);
			fy += 15;
		});
		if (chart) stats(c, x1 - chartW, by, chartW, bh);

		var y2 = by + bh + 10;
		if (c.show.missions) {
			missionsTable(c, x0, y2, w);
			y2 += 30;
		}
		motto(c, (x0 + x1) / 2, y2 + 14, w);
	}

	// ---- layout: poster ----
	function poster(c) {
		var ctx = c.ctx, d = c.d, T = c.T, pf = c.pf, x0 = c.x0, x1 = c.x1, w = x1 - x0, cx = (x0 + x1) / 2;
		var y = c.y0, hh = Math.round(146 * pf);
		// The picture gives way when the frame leaves little room for the rest
		var factCount = factsWithout(c, "rank").length;
		var below = 12 + Math.ceil(factCount / 2) * 15 + (factCount ? 8 : 0) + (c.show.missions ? 28 : 0) + (c.st.stats !== "none" ? 84 : 0);
		hh = Math.max(100, Math.min(hh, c.y1 - c.y0 - below));
		ctx.fillStyle = T.slot;
		ctx.fillRect(x0, y, w, hh);
		c.aura = { x: x0, y: y, w: w, h: hh, fade: 46 };
		ctx.save();
		ctx.beginPath();
		ctx.rect(x0, y, w, hh);
		ctx.clip();
		var rays = 14, ox = cx, oy = y + hh + 6, len = w;
		for (var i = 0; i < rays; i++) {
			var a0 = Math.PI + (i / rays) * Math.PI, a1 = Math.PI + ((i + 0.5) / rays) * Math.PI;
			ctx.fillStyle = T.alpha(T.accent, T.light ? 0.28 : 0.4);
			ctx.beginPath();
			ctx.moveTo(ox, oy);
			ctx.lineTo(ox + Math.cos(a0) * len, oy + Math.sin(a0) * len);
			ctx.lineTo(ox + Math.cos(a1) * len, oy + Math.sin(a1) * len);
			ctx.closePath();
			ctx.fill();
		}
		portraitImage(c, cx - hh / 2, y, hh);
		var fade = ctx.createLinearGradient(0, y + hh - 54, 0, y + hh);
		fade.addColorStop(0, T.alpha(T.ground, 0));
		fade.addColorStop(0.7, T.alpha(T.ground, 0.88));
		fade.addColorStop(1, T.alpha(T.ground, 0.95));
		ctx.fillStyle = fade;
		ctx.fillRect(x0, y + hh - 54, w, 54);
		var hasMotto = c.st.motto && !c.red;
		var nameSize = CC.fitTextSize(ctx, d.name, w - 16, 18, 11);
		T.tc(ctx, clipText(ctx, d.name, nameSize, w - 16), cx, y + hh - (hasMotto ? 26 : 14), "center", nameSize, T.value);
		if (hasMotto) T.tc(ctx, clipText(ctx, c.st.motto, 11, w - 16), cx, y + hh - 10, "center", 11, T.label);
		if (c.show.rank) {
			var rt = "GRADE " + d.grade, rw = Math.ceil(textWidth(ctx, rt, 11)) + 12;
			ctx.fillStyle = T.accent;
			ctx.fillRect(x0 + 6, y + 6, rw, 16);
			ctx.fillStyle = T.edge;
			ctx.fillRect(x0 + 6, y + 20, rw, 2);
			T.ta(ctx, rt, x0 + 6 + rw / 2, y + 13, "center", 11);
		}
		if (c.st.emblem !== "none" && !c.red) {
			ctx.fillStyle = T.alpha(T.ground, 0.75);
			ctx.fillRect(x1 - 42, y + 12, 36, 36);
			ctx.strokeStyle = T.edge;
			ctx.lineWidth = 1;
			ctx.strokeRect(x1 - 41.5, y + 12.5, 35, 35);
			emblem(c, x1 - 24, y + 30, 32, 1, T.edge);
		}
		ctx.restore();
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.strokeRect(x0, y, w, hh);

		y += hh + 12;
		var list = factsWithout(c, "rank");
		var colW = (w - 12) / 2;
		for (var k = 0; k < list.length; k++) {
			var col = k % 2, row = Math.floor(k / 2);
			factRow(c, list[k], x0 + col * (colW + 12), y + 11 + row * 15, colW, true);
		}
		y += Math.ceil(list.length / 2) * 15 + (list.length ? 8 : 0);
		if (c.show.missions) y += missionsChips(c, x0, y, w) + 10;
		if (c.st.stats !== "none") stats(c, x0, y, w, c.y1 - y);
	}

	// ---- layout: minimal ----
	function minimal(c) {
		var ctx = c.ctx, d = c.d, T = c.T, pf = c.pf, x0 = c.x0, x1 = c.x1, w = x1 - x0, cx = (x0 + x1) / 2;
		var y = c.y0 + 6, ps = Math.round(64 * pf);
		ctx.fillStyle = T.slot;
		ctx.fillRect(cx - ps / 2, y, ps, ps);
		c.aura = { x: cx - ps / 2, y: y, w: ps, h: ps };
		portraitImage(c, cx - ps / 2, y, ps);
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.strokeRect(cx - ps / 2, y, ps, ps);
		emblem(c, x1 - 20, c.y0 + 32, 32, 0.9, T.edge);
		y += ps + 12;
		var nameSize = CC.fitTextSize(ctx, d.name, w - 40, 18, 11);
		T.tc(ctx, clipText(ctx, d.name, nameSize, w - 40), cx, y + 8, "center", nameSize, T.value);
		y += 22;
		ctx.fillStyle = T.edge;
		ctx.fillRect(Math.round(cx - 12), y, 24, 2);
		y += 9;
		if (motto(c, cx, y + 6, w)) y += 18;
		else y += 4;
		// The facts as centred lines of "Label value", packed in as many lines as they need, a small diamond between two facts
		var lines = [[]], lineW = 0, gap = 16;
		c.facts.forEach(function (f) {
			var value = clipText(ctx, f.value, 11, w - textWidth(ctx, f.short, 11) - 4);
			var item = { f: f, value: value, w: textWidth(ctx, f.short, 11) + 4 + textWidth(ctx, value, 11) };
			var cur = lines[lines.length - 1];
			if (cur.length && lineW + gap + item.w > w) { lines.push([]); cur = lines[lines.length - 1]; lineW = 0; }
			lineW += (cur.length ? gap : 0) + item.w;
			cur.push(item);
		});
		lines.forEach(function (line, row) {
			if (!line.length) return;
			var total = 0;
			line.forEach(function (it, i) { total += it.w + (i ? gap : 0); });
			var fx = cx - total / 2, ry = y + 7 + row * 16;
			line.forEach(function (it, i) {
				if (i) {
					ctx.fillStyle = T.edge;
					ctx.beginPath();
					ctx.moveTo(fx - gap / 2, ry - 3); ctx.lineTo(fx - gap / 2 + 3, ry); ctx.lineTo(fx - gap / 2, ry + 3); ctx.lineTo(fx - gap / 2 - 3, ry);
					ctx.closePath();
					ctx.fill();
				}
				T.tc(ctx, it.f.short, fx, ry, "left", 11, T.label);
				T.tc(ctx, it.value, fx + textWidth(ctx, it.f.short, 11) + 4, ry, "left", 11, T.value);
				fx += it.w + gap;
			});
		});
		y += (c.facts.length ? lines.length * 16 + 8 : 0);
		if (c.show.missions) {
			var parts = RANKS.slice().reverse(), widths = [], total = 0, gap = 12, m = d.missions;
			parts.forEach(function (r) { var tw = textWidth(ctx, r, 11) + 5 + textWidth(ctx, String(m[r]), 11); widths.push(tw); total += tw; });
			total += gap * (parts.length - 1);
			var px = cx - total / 2;
			parts.forEach(function (r, i) {
				T.tc(ctx, r, px, y + 8, "left", 11, T.edge);
				T.tc(ctx, String(m[r]), px + textWidth(ctx, r, 11) + 5, y + 8, "left", 11, T.value);
				px += widths[i] + gap;
			});
			ctx.fillStyle = T.line;
			ctx.fillRect(x0, y + 20, w, 1);
			y += 32;
		}
		if (c.st.stats !== "none") stats(c, x0, y, w, c.y1 - y);
	}

	// ---- layout: ledger ----
	function ledger(c) {
		var ctx = c.ctx, d = c.d, T = c.T, pf = c.pf, x0 = c.x0, x1 = c.x1, w = x1 - x0;
		var y = c.y0 + 10, ps = Math.round(54 * pf);
		var px = x1 - ps;
		ctx.fillStyle = T.slot;
		ctx.fillRect(px, y, ps, ps);
		c.aura = { x: px, y: y, w: ps, h: ps };
		portraitImage(c, px, y, ps);
		ctx.strokeStyle = T.edge;
		ctx.lineWidth = 2;
		ctx.strokeRect(px, y, ps, ps);
		ctx.fillStyle = T.rule;
		[[px - 3, y - 3], [x1 + 1, y - 3], [px - 3, y + ps + 1], [x1 + 1, y + ps + 1]].forEach(function (p) { ctx.fillRect(p[0], p[1], 2, 2); });
		var textW = w - ps - 12;
		T.tc(ctx, "SHINOBI LEDGER", x0, y + 6, "left", 11, T.label);
		var nameSize = CC.fitTextSize(ctx, d.name, textW, 18, 11);
		T.tc(ctx, clipText(ctx, d.name, nameSize, textW), x0, y + 26, "left", nameSize, T.value);
		if (c.st.motto && !c.red) T.tc(ctx, clipText(ctx, c.st.motto, 11, textW), x0, y + 44, "left", 11, T.label);
		y += ps + 10;
		ctx.fillStyle = T.accent;
		ctx.fillRect(x0, y, w, 2);
		ctx.fillStyle = T.line;
		ctx.fillRect(x0, y + 4, w, 1);
		y += 8;
		var rowH = 16;
		c.facts.forEach(function (f, i) {
			if (i % 2 === 0) { ctx.fillStyle = T.slip; ctx.fillRect(x0, y + i * rowH, w, rowH); }
		});
		emblem(c, (x0 + x1) / 2, y + (c.facts.length * rowH) / 2, 64, 0.14, T.value);
		c.facts.forEach(function (f, i) {
			var ry = y + i * rowH;
			var cy = ry + rowH / 2;
			T.tc(ctx, f.label, x0 + 4, cy, "left", 11, T.label);
			var lw = textWidth(ctx, f.label, 11);
			var value = c.red && f.value === "REDACTED" ? f.value : clipText(ctx, f.value, 11, w - lw - 30);
			var vw = textWidth(ctx, value, 11);
			if (c.red && f.value === "REDACTED") {
				ctx.fillStyle = "#000000";
				ctx.fillRect(x1 - 4 - vw - 8, cy - 6, vw + 8, 13);
				T.tc(ctx, value, x1 - 8, cy, "right", 11, T.value);
			} else T.tc(ctx, value, x1 - 4, cy, "right", 11, T.value);
			ctx.fillStyle = T.line;
			for (var dx = Math.ceil(x0 + 4 + lw + 6); dx < x1 - 4 - vw - 6; dx += 3) ctx.fillRect(dx, Math.round(cy + 3), 1, 1);
		});
		y += c.facts.length * rowH + (c.facts.length ? 8 : 0);
		if (c.show.missions) {
			tag(c, "Missions completed", x0, y + 8, x1);
			y += 20;
			var cw = w / 5, m = d.missions;
			ctx.fillStyle = T.line;
			ctx.fillRect(x0, y, w, 1);
			ctx.fillRect(x0, y + 30, w, 1);
			for (var i = 0; i < 5; i++) {
				var cxm = x0 + i * cw;
				if (i > 0) ctx.fillRect(Math.round(cxm), y + 3, 1, 24);
				T.tc(ctx, RANKS[i], cxm + cw / 2, y + 9, "center", 11, T.edge);
				T.tc(ctx, String(m[RANKS[i]]), cxm + cw / 2, y + 22, "center", 11, T.value);
			}
			y += 38;
		}
		if (c.st.stats !== "none") {
			tag(c, "Stats", x0, y + 8, x1);
			y += 20;
			stats(c, x0, y, w, c.y1 - y);
		}
	}

	// ---- layout: bingo book ----
	function bingo(c) {
		var ctx = c.ctx, d = c.d, T = c.T, pf = c.pf, x0 = c.x0, x1 = c.x1, w = x1 - x0, cx = (x0 + x1) / 2;
		var y = c.y0 + 2;
		var cap = "BINGO BOOK", cw = textWidth(ctx, cap, 11);
		T.tc(ctx, cap, cx, y + 6, "center", 11, T.edge);
		ctx.fillStyle = T.edge;
		ctx.fillRect(x0, y + 5, Math.round(cx - cw / 2 - 8 - x0), 2);
		ctx.fillRect(Math.round(cx + cw / 2 + 8), y + 5, Math.round(x1 - (cx + cw / 2 + 8)), 2);
		y += 18;
		var ms = Math.round(100 * pf), mx = Math.round(cx - ms / 2);
		ctx.fillStyle = T.rule;
		ctx.fillRect(mx - 5, y - 5, ms + 10, ms + 10);
		ctx.fillStyle = T.ground;
		ctx.fillRect(mx - 4, y - 4, ms + 8, ms + 8);
		ctx.fillStyle = T.accent;
		ctx.fillRect(mx - 3, y - 3, ms + 6, ms + 6);
		ctx.fillStyle = T.slot;
		ctx.fillRect(mx, y, ms, ms);
		c.aura = { x: mx, y: y, w: ms, h: ms };
		portraitImage(c, mx, y, ms);
		ctx.fillStyle = T.alpha(T.value, 0.35);
		for (var t = 8; t < ms; t += 8) {
			var tl = t % 24 === 0 ? 8 : 4;
			ctx.fillRect(mx, y + t, tl, 1);
			ctx.fillRect(mx + ms - tl, y + t, tl, 1);
		}
		var sideW = mx - 5 - x0;
		emblem(c, x0 + sideW / 2, y + ms / 2, 64, 0.9, T.edge);
		if (c.show.rank) {
			ctx.save();
			ctx.translate(x1 - sideW / 2, y + ms / 2);
			ctx.rotate(-0.2);
			ctx.font = "14px PixelUI, sans-serif";
			var st = d.grade, sw = Math.max(34, Math.ceil(ctx.measureText(st).width) + 12);
			ctx.strokeStyle = T.edge;
			ctx.lineWidth = 2;
			ctx.strokeRect(-sw / 2, -17, sw, 34);
			ctx.lineWidth = 1;
			ctx.strokeRect(-sw / 2 + 3, -14, sw - 6, 28);
			ctx.fillStyle = T.edge;
			ctx.textAlign = "center";
			ctx.textBaseline = "alphabetic";
			ctx.font = "11px PixelUI, sans-serif";
			ctx.fillText("GRADE", 0, -4);
			ctx.font = "14px PixelUI, sans-serif";
			ctx.fillText(String(st), 0, 11);
			ctx.restore();
		}
		y += ms + 16;
		var nameSize = CC.fitTextSize(ctx, d.name, w, 18, 11);
		var nameText = clipText(ctx, d.name, nameSize, w), nw = textWidth(ctx, nameText, nameSize);
		T.tc(ctx, nameText, cx, y + 6, "center", nameSize, T.value);
		y += 16;
		ctx.fillStyle = T.edge;
		ctx.fillRect(Math.round(cx - nw / 2 - 8), y, Math.round(nw + 16), 2);
		y += 8;
		if (motto(c, cx, y + 5, w)) y += 14;
		y += 6;
		var list = factsWithout(c, "rank"), colW = (w - 12) / 2;
		for (var k = 0; k < list.length; k++) {
			factRow(c, list[k], x0 + (k % 2) * (colW + 12), y + 11 + Math.floor(k / 2) * 15, colW, true);
		}
		y += Math.ceil(list.length / 2) * 15 + (list.length ? 8 : 0);
		if (c.show.missions) {
			var gap = (w - 5 * 26) / 4, m = d.missions;
			for (var i = 0; i < 5; i++) {
				var bx = x0 + 13 + i * (26 + gap), by = y + 12;
				ctx.fillStyle = T.alpha(T.accent, 1);
				ctx.beginPath();
				ctx.arc(bx, by, 11, 0, 6.2832);
				ctx.fill();
				ctx.strokeStyle = T.rule;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(bx, by, 12.5, 0, 6.2832);
				ctx.stroke();
				T.ta(ctx, RANKS[i], bx, by, "center", 11);
				T.tc(ctx, String(m[RANKS[i]]), bx, by + 21, "center", 11, T.value);
			}
			y += 52;
		}
		if (c.st.stats !== "none") stats(c, x0, y, w, c.y1 - y);
	}

	var LAYOUT_FNS = { classic: classic, banner: banner, poster: poster, minimal: minimal, ledger: ledger, bingo: bingo };

	// A masked card keeps the frame and the colours the player chose. Nothing else of the style is used.
	function redactedStyle(st) {
		var out = CS.defaults();
		out.frame = st.frame; out.accent = st.accent; out.ground = st.ground; out.dark = st.dark; out.texture = st.texture;
		return out;
	}

	// Draws the whole card with its top left at 0, 0. It returns the size of the card.
	// imgs: {portrait, village, clan, kanji}, each an image or null.
	// opts.backdrop: a colour to fill the whole card area with first. A torn or scroll frame leaves parts of the area clear, and the foil of a top grade card (UI/CanvasCard.js) would colour those parts.
	function drawCard(ctx, d, style, imgs, opts) {
		var st = CS.clean(style);
		if (d.redacted) st = redactedStyle(st);
		var info = CS.layoutInfo(st.layout), W = info.w, H = info.h;
		var T = CS.theme(st, d);
		var pad = CS.PADS[st.frame];
		ctx.save();
		ctx.imageSmoothingEnabled = false;
		if (opts && opts.backdrop) {
			ctx.fillStyle = opts.backdrop;
			ctx.fillRect(0, 0, W, H);
		}
		CS.paintBackground(ctx, st, T, W, H);
		var mark = d.redacted ? "" : CS.markGlyph(st, d);
		if (mark) {
			ctx.save();
			ctx.font = "700 " + Math.round(Math.min(W, H) * 0.66) + "px Meiryo, 'MS Gothic', sans-serif";
			ctx.textAlign = "center"; ctx.textBaseline = "middle";
			ctx.fillStyle = T.value; ctx.globalAlpha = 0.085;
			ctx.fillText(mark, W / 2, H * 0.57);
			ctx.restore();
		}
		var show = st.show;
		if (d.redacted) { show = {}; CS.SHOWS.forEach(function (s) { show[s[0]] = 1; }); }
		var c = { ctx: ctx, d: d, st: st, T: T, imgs: imgs || {}, W: W, H: H, show: show, red: !!d.redacted, pf: PF[st.psize] || 1, x0: pad.l, x1: W - pad.r, y0: pad.t, y1: H - pad.b };
		c.facts = buildFacts(c);
		LAYOUT_FNS[st.layout](c);
		CS.paintFrame(ctx, st, T, W, H);
		ctx.restore();
		return { w: W, h: H, st: st, T: T, aura: c.aura, portrait: c.portrait };
	}

	// The layer of effects for a card that drawCard() has drawn (info is what it returned). scale: device pixels per card pixel. It is null when there is no effect.
	function buildLayer(d, imgs, scale, info) {
		if (!window.CardEffects || d.redacted) return null;
		var p = info.portrait;
		return window.CardEffects.makeLayer({
			W: info.w, H: info.h, scale: scale, st: info.st, d: d, T: info.T, aura: info.aura,
			sprite: function (mctx) { if (p) portraitImage({ ctx: mctx, imgs: imgs || {}, red: false, st: info.st }, p.x, p.y, p.side); }
		});
	}

	// ---- the card window ----
	var current = { w: 290, h: 378 };

	function drawBacked(ctx, d, st, imgs, W, H) {
		return drawCard(ctx, d, st, imgs, { backdrop: "#111113" });
	}

	function render() {
		var canvas = document.getElementById("card");
		var dpr = window.devicePixelRatio || 1;
		var d = window.DATA;
		var st = CS.clean(d.style);
		if (d.redacted) st = redactedStyle(st);
		var info = CS.layoutInfo(st.layout), W = info.w, H = info.h, cssH = H;
		current = { w: W, h: H };
		canvas.width = W * dpr;
		canvas.height = cssH * dpr;
		canvas.style.width = W + "px";
		canvas.style.height = cssH + "px";
		var ctx = canvas.getContext("2d");
		ctx.scale(dpr, dpr);
		ctx.imageSmoothingEnabled = false;
		canvas.style.cursor = "default";

		Promise.all([
			document.fonts.load("14px PixelUI"),
			CC.loadImage(window.PORTRAIT_URL),
			CC.loadImage(window.VILLAGE_URL),
			CC.loadImage(window.CLAN_URL),
			CC.loadImage(window.KANJI_URL)
		]).then(function (results) {
			var imgs = { portrait: results[1], village: results[2], clan: results[3], kanji: results[4] };

			// The effect is drawn over the card on this same canvas every frame, so "Save as PNG" (which copies the canvas) keeps the frame that is on screen.
			var info = null;
			window.CardEffects.animate({
				canvas: canvas, ctx: ctx, W: W, H: cssH, scale: dpr, tiltDeg: window.CARD_TILT || 10,
				drawStatic: function (staticCtx) { info = drawBacked(staticCtx, d, st, imgs, W, H); },
				layer: function () { return buildLayer(d, imgs, dpr, info); }
			});
			// The item's Save as PNG entry opens the card with this set. A save dialog needs a click on the page (the page may not open one by itself), so the card says where to click.
			if (window.CARD_AUTOSAVE) setTimeout(function () { toast("Click here to save the picture of this card.", function () { window.saveCardAsPNG(); }, 30000); }, 600);
		});
	}

	// A line at the bottom of the card says what happened to the save, because a page cannot tell the game, and nothing else shows it.
	var toastEl = null, toastTimer = null;
	function toast(text, onclick, ms) {
		if (!toastEl) {
			toastEl = document.createElement("div");
			toastEl.style.cssText = "position:fixed;left:50%;bottom:6px;transform:translateX(-50%);max-width:90%;box-sizing:border-box;padding:4px 8px;border:1px solid #d8cdb0;background:rgba(0,0,0,0.8);color:#e9e4d4;font:11px/1.3 PixelUI,monospace;text-align:center;pointer-events:none;z-index:2147483000;";
			document.body.appendChild(toastEl);
		}
		toastEl.textContent = text;
		toastEl.style.display = "block";
		toastEl.style.pointerEvents = onclick ? "auto" : "none";
		toastEl.style.cursor = onclick ? "pointer" : "default";
		toastEl.onclick = onclick || null;
		clearTimeout(toastTimer);
		toastTimer = setTimeout(function () { toastEl.style.display = "none"; }, ms || 8000);
	}

	// The picture is the card as it is on screen now, effect included. It is offered to the player's computer by the first way that works: a save dialog, the clipboard, a download. A game window may block some of them, and the line at the bottom of the card says which one was used or why none could be.
	window.saveCardAsPNG = function () {
		var canvas = document.getElementById("card");
		var dpr = window.devicePixelRatio || 1;
		var exportCanvas = document.createElement("canvas");
		exportCanvas.width = current.w * dpr;
		exportCanvas.height = current.h * dpr;
		exportCanvas.getContext("2d").drawImage(canvas, 0, 0, current.w * dpr, current.h * dpr, 0, 0, current.w * dpr, current.h * dpr);
		var suggested = (window.DATA.name || "Character") + " Card.png";
		exportCanvas.toBlob(function (blob) {
			if (!blob) { toast("The picture could not be made."); return; }
			function viaDownload(why) {
				try {
					var link = document.createElement("a");
					link.download = suggested;
					link.href = URL.createObjectURL(blob);
					document.body.appendChild(link);
					link.click();
					document.body.removeChild(link);
					toast("Started a download of " + suggested + ". If nothing arrives, this window blocks downloads" + (why ? " (" + why + ")" : "") + ".");
				} catch (e) {
					toast("Could not save the picture: " + (e && e.name ? e.name : "blocked") + (why ? " / " + why : ""));
				}
			}
			function viaClipboard(why) {
				if (navigator.clipboard && window.ClipboardItem) {
					navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]).then(function () {
						toast("Copied the picture to the clipboard. Paste it into a paint program or a chat.");
					}, function (e) { viaDownload((why ? why + ", " : "") + "clipboard: " + (e && e.name ? e.name : "blocked")); });
				} else viaDownload(why);
			}
			if (window.showSaveFilePicker) {
				window.showSaveFilePicker({ suggestedName: suggested, types: [{ description: "PNG Image", accept: { "image/png": [".png"] } }] }).then(function (handle) {
					return handle.createWritable().then(function (writable) {
						return writable.write(blob).then(function () { return writable.close(); });
					}).then(function () { toast("Saved " + suggested); });
				}).catch(function (e) {
					if (e && e.name === "AbortError") { toast("Cancelled."); return; }
					viaClipboard("save dialog: " + (e && e.name ? e.name : "blocked"));
				});
			} else viaClipboard("");
		}, "image/png");
	};

	window.CharacterCard = { draw: drawCard, layer: buildLayer };
	window.renderCard = render;
})();
