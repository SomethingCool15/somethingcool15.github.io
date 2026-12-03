// Canvas, not styled HTML: strokeText()+fillText() gives a clean outline without CSS paint-order problems, and it makes a real "Save as PNG" (canvas.toBlob()) possible.
window.CanvasCard = (function () {
	var COLOR_FILL = "#ffffff";
	var COLOR_STROKE = "#000000";

	// Every card was laid out for the old pixel font, whose ink floated 0.6 to 1.5 sizes ABOVE the y it was drawn at. The layout code still passes that kind of y.
	// PixelUI (Pixelify Sans) has a normal baseline: its ink runs from 0.19 below the baseline to 0.64 above it, about 0.83 tall against the old 0.9.
	// So the text is drawn LEGACY_RISE sizes higher than the y it is given (the old ink centre was 1.05 above y, the new one is 0.225 above its baseline), and every y in the cards keeps its meaning.
	var LEGACY_RISE = 0.825;

	// The card layouts were drawn for the old font, whose 7 to 10 px text was readable. Pixelify Sans is crisp at 11 px and hard to read below it, so nothing is drawn smaller.
	var MIN_TEXT_SIZE = 11;

	function outlinedText(ctx, text, x, y, align, size, color) {
		if (size < MIN_TEXT_SIZE) size = MIN_TEXT_SIZE;
		ctx.font = size + "px PixelUI, sans-serif";
		ctx.textAlign = align || "left";
		ctx.textBaseline = "alphabetic";
		ctx.lineJoin = "round";
		ctx.lineWidth = Math.max(2, Math.round(size / 5));
		ctx.strokeStyle = COLOR_STROKE;
		y -= LEGACY_RISE * size;
		ctx.strokeText(text, x, y);
		ctx.fillStyle = color || COLOR_FILL;
		ctx.fillText(text, x, y);
	}

	// The box the layout code assumes the ink fills: 0.6 to 1.5 sizes above the y it passes (PixelUI's real ink lands within 0.04 of that after the shift above).
	var INK_ASCENT_RATIO = 1.5;
	var INK_DESCENT_RATIO = -0.6;

	function outlinedTextVCentered(ctx, text, x, cy, align, size, color) {
		var y = cy + (INK_ASCENT_RATIO - INK_DESCENT_RATIO) / 2 * size;
		outlinedText(ctx, text, x, y, align, size, color);
	}

	function outlinedTextAbove(ctx, text, x, bottomY, align, size, gap) {
		var y = bottomY - (gap || 0) - INK_DESCENT_RATIO * size;
		outlinedText(ctx, text, x, y, align, size);
	}

	function outlinedTextBelow(ctx, text, x, topY, align, size, gap) {
		var y = topY + (gap || 0) + INK_ASCENT_RATIO * size;
		outlinedText(ctx, text, x, y, align, size);
	}

	// ---- the seal-tag look of the cards (vault note "Window design kit") ----
	// An ink card with a cream double rule, the card's own colour (element, clan or tier) in two corner marks, a thin line under the header, and the headings on cream paper tags.
	var SEAL_RING = 7;
	var SEAL = { ink: "#111113", cream: "#d8cdb0", paper: "#e6dcc0", pen: "#1a1612", line: "#3a3a40", muted: "#8d8a80", text: "#e9e4d4", brass: "#d9b050", red: "#d4504a", green: "#86c46a", body: "#0e0e10", slip: "#17171a" };

	function sealRing(ctx, w, h, accent) {
		var rows = [[SEAL.cream, 2], [SEAL.ink, 2], [SEAL.cream, 1], [SEAL.ink, 2]];
		var o = 0;
		for (var i = 0; i < rows.length; i++) {
			var t = rows[i][1];
			ctx.fillStyle = rows[i][0];
			ctx.fillRect(o, o, w - 2 * o, t);
			ctx.fillRect(o, h - o - t, w - 2 * o, t);
			ctx.fillRect(o, o + t, t, h - 2 * o - 2 * t);
			ctx.fillRect(w - o - t, o + t, t, h - 2 * o - 2 * t);
			o += t;
		}
		ctx.fillStyle = accent || SEAL.cream;
		ctx.fillRect(0, 0, 18, 2);
		ctx.fillRect(0, 2, 2, 16);
		ctx.fillRect(w - 18, h - 2, 18, 2);
		ctx.fillRect(w - 2, h - 18, 2, 16);
	}

	function sealHeader(ctx, w, headerH) {
		ctx.fillStyle = SEAL.line;
		ctx.fillRect(SEAL_RING, headerH, w - 2 * SEAL_RING, 1);
	}

	// A heading on a paper tag with a swallowtail end; a faint line runs from the tag to lineTo. cy is the middle of the tag.
	function paperTag(ctx, text, x, cy, lineTo) {
		var size = 11;
		text = String(text).toUpperCase();
		ctx.font = size + "px PixelUI, sans-serif";
		var tw = Math.ceil(ctx.measureText(text).width) + 16;
		var h = 16;
		ctx.fillStyle = SEAL.paper;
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
		ctx.fillStyle = SEAL.pen;
		ctx.fillText(text, x + 8, Math.round(cy + 0.225 * size));
		if (lineTo) {
			ctx.fillStyle = SEAL.line;
			ctx.fillRect(x + tw + 8, Math.round(cy), lineTo - (x + tw + 8), 1);
		}
		return tw;
	}

	// The "New" and "Changed" stamp of a technique or perk (Jutsu/Stamps.dm): a flat seal tag with a black edge and a cream line. "new" is red, "changed" is brass. x and y are its top left; size 11 is the card size, 8 is for the library nodes. It returns the width.
	function stampTag(ctx, kind, x, y, size) {
		var label = kind === "new" ? "NEW" : kind === "changed" ? "CHANGED" : "";
		if (!label) return 0;
		size = size || 11;
		var fill = kind === "new" ? SEAL.red : SEAL.brass;
		var ink = kind === "new" ? "#fbf4e2" : SEAL.pen;
		ctx.save();
		ctx.font = "700 " + size + "px PixelUI, sans-serif";
		var padX = Math.round(size * 0.6);
		var tw = Math.ceil(ctx.measureText(label).width) + padX * 2;
		var h = Math.round(size * 1.3) + 2;
		x = Math.round(x);
		y = Math.round(y);
		ctx.fillStyle = "#000000";
		ctx.fillRect(x - 1, y - 1, tw + 2, h + 2);
		ctx.fillStyle = SEAL.cream;
		ctx.fillRect(x, y, tw, h);
		ctx.fillStyle = fill;
		ctx.fillRect(x + 1, y + 1, tw - 2, h - 2);
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.fillStyle = ink;
		ctx.fillText(label, x + padX, Math.round(y + h / 2 + size * 0.32));
		ctx.restore();
		return tw + 2;
	}

	// How wide stampTag() draws a stamp of this kind and size, so a name or a line can leave room for it.
	function stampWidth(ctx, kind, size) {
		var label = kind === "new" ? "NEW" : kind === "changed" ? "CHANGED" : "";
		if (!label) return 0;
		size = size || 11;
		ctx.save();
		ctx.font = "700 " + size + "px PixelUI, sans-serif";
		var w = Math.ceil(ctx.measureText(label).width) + Math.round(size * 0.6) * 2 + 2;
		ctx.restore();
		return w;
	}

	// A requirement's box, the same as the databook's ul.reqs: met is a green box with a tick, unmet is an empty red box. x and y are its top left; it is 12 pixels.
	function checkBox(ctx, x, y, met) {
		x = Math.round(x);
		y = Math.round(y);
		var col = met ? SEAL.green : SEAL.red;
		ctx.fillStyle = "#000000";
		ctx.fillRect(x - 1, y - 1, 14, 14);
		ctx.fillStyle = col;
		ctx.fillRect(x, y, 12, 12);
		ctx.fillStyle = met ? col : SEAL.ink;
		ctx.fillRect(x + 2, y + 2, 8, 8);
		if (met) {
			ctx.strokeStyle = SEAL.ink;
			ctx.lineWidth = 2;
			ctx.lineCap = "butt";
			ctx.beginPath();
			ctx.moveTo(x + 3, y + 6);
			ctx.lineTo(x + 5, y + 8.5);
			ctx.lineTo(x + 9.5, y + 3);
			ctx.stroke();
		}
	}

	// A village's seal, the same as the databook's crest: the village colour in a cream-edged square, the kanji in it. crest is {b: colour, g: the kanji code}; null draws a grey seal with the first letter.
	function villageCrest(ctx, x, y, size, crest, name) {
		x = Math.round(x);
		y = Math.round(y);
		var c = crest || { b: "#8d8a80", g: name ? String(name).charCodeAt(0) : 63 };
		ctx.fillStyle = "#000000";
		ctx.fillRect(x - 1, y - 1, size + 2, size + 2);
		ctx.fillStyle = SEAL.cream;
		ctx.fillRect(x, y, size, size);
		ctx.fillStyle = c.b;
		ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
		ctx.save();
		ctx.font = "700 " + Math.round(size * 0.66) + "px Meiryo, 'MS Gothic', sans-serif";
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		ctx.fillStyle = lightness(c.b) > 150 ? SEAL.pen : "#f6ecd2";
		// The ink of the glyph is centred in the seal, not the font's line box: a kanji sits off centre in the line box, and the offset is different for each font.
		var ch = String.fromCharCode(c.g), m = ctx.measureText(ch);
		if (m.actualBoundingBoxAscent !== undefined) {
			var inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
			ctx.fillText(ch, Math.round(x + (size - inkW) / 2 + m.actualBoundingBoxLeft), Math.round(y + (size - inkH) / 2 + m.actualBoundingBoxAscent));
		} else {
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(ch, x + size / 2, y + size / 2 + 1);
		}
		ctx.restore();
	}

	// The village colours of the player's HUD theme, sent by the server as window.VILLAGE ({B, A, AH}); gold when the page has none (a test page).
	function village() {
		var v = window.VILLAGE || {};
		return { B: v.B || "#b8902f", A: v.A || "#ddbe0d", AH: v.AH || "#f2d44a" };
	}

	function lightness(hex) {
		var m = /^#([0-9a-fA-F]{6})$/.exec(hex || "");
		if (!m) return 0;
		var n = parseInt(m[1], 16);
		return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
	}

	// The colours of a seal-tag button. tone: "stamp" (the main action: village fill, cream border), "active" (the chosen tab, same), "plain" (ink slip, cream border), "owned" (brass), "locked" (muted), "confirm" (orange, the second click). Words on a light stamp are ink.
	function sealButton(tone, hovered, enabled) {
		var v = village(), c = { fill: SEAL.slip, border: SEAL.cream, ink: SEAL.text };
		if (tone === "stamp" || tone === "active") {
			c.fill = hovered ? v.A : v.B;
			c.ink = lightness(c.fill) > 150 ? SEAL.pen : SEAL.text;
		} else if (tone === "confirm") {
			c.fill = hovered ? "#b8651f" : "#9a5218"; c.ink = "#fff1dc";
		} else if (tone === "owned") {
			c.border = SEAL.brass; c.ink = SEAL.brass;
		} else if (tone === "locked") {
			c.border = SEAL.line; c.ink = SEAL.muted;
		} else if (hovered && enabled !== false) {
			c.fill = "#24242a";
		}
		return c;
	}

	// A square button: 1 pixel border, flat fill. Draw the words yourself with c.ink.
	function sealBox(ctx, r, c) {
		ctx.fillStyle = c.border;
		ctx.fillRect(r.x, r.y, r.w, r.h);
		ctx.fillStyle = c.fill;
		ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
	}

	function fitTextSize(ctx, text, maxWidth, maxSize, minSize) {
		for (var s = maxSize; s > minSize; s--) {
			ctx.font = s + "px PixelUI, sans-serif";
			if (ctx.measureText(text).width <= maxWidth) return s;
		}
		return minSize;
	}

	var COLOR_NAMES = {
		red: "#e0554a", orange: "#e2924a", yellow: "#e2c94a", green: "#7ec97e",
		blue: "#6badea", purple: "#b78ae2", grey: "#9a958a", gray: "#9a958a", white: "#ffffff"
	};
	var COLOR_LINK = "#6badea";
	var LINK_TAGS = { databook: true, technique: true, perk: true };
	// The attribute value (colour name or link target) runs up to the next ']' rather than \w+, because a target name can have spaces ("Nature Training").
	var TOKEN_RE = /\[(\/?)(i|b|u|databook|technique|perk|color)(?:=([^\]]+))?\]/gi;

	function plainRun(text) {
		return { text: text, italic: false, bold: false, underline: false, color: null, link: null, linkKind: null };
	}

	// Combines the open tags into one style; later (more nested) stack entries win on colour/link, so a [color] tag always overrides a link's default blue whichever was opened first.
	function styleFromStack(stack) {
		var style = { italic: false, bold: false, underline: false, color: null, link: null, linkKind: null };
		for (var i = 0; i < stack.length; i++) {
			var s = stack[i];
			if (s.tag === "i") style.italic = true;
			else if (s.tag === "b") style.bold = true;
			else if (s.tag === "u") style.underline = true;
			else if (s.tag === "color") style.color = s.color;
			else if (LINK_TAGS[s.tag]) {
				style.italic = true;
				style.underline = true;
				style.link = s.link;
				style.linkKind = s.tag;
				if (!style.color) style.color = COLOR_LINK;
			}
		}
		return style;
	}

	function parseRuns(text) {
		var runs = [];
		var stack = [];
		var lastIndex = 0;
		var match;
		TOKEN_RE.lastIndex = 0;

		function emit(str) {
			if (!str) return;
			var style = styleFromStack(stack);
			runs.push({ text: str, italic: style.italic, bold: style.bold, underline: style.underline, color: style.color, link: style.link, linkKind: style.linkKind });
		}

		while ((match = TOKEN_RE.exec(text))) {
			if (match.index > lastIndex) emit(text.slice(lastIndex, match.index));
			var closing = match[1] === "/";
			var tag = match[2].toLowerCase();
			if (!closing) {
				if (tag === "color") {
					stack.push({ tag: "color", color: COLOR_NAMES[(match[3] || "").toLowerCase()] || null });
				} else if (LINK_TAGS[tag]) {
					stack.push({ tag: tag, link: match[3] || "" });
				} else {
					stack.push({ tag: tag });
				}
			} else {
				for (var j = stack.length - 1; j >= 0; j--) {
					if (stack[j].tag === tag) { stack.splice(j, 1); break; }
				}
			}
			lastIndex = TOKEN_RE.lastIndex;
		}
		if (lastIndex < text.length) emit(text.slice(lastIndex));
		if (!runs.length) runs.push(plainRun(""));
		return runs;
	}

	var BULLET_RE = /^[-*]\s+/;
	var BULLET_INDENT = 14;

	function fontFor(run, font) {
		return (run.italic ? "italic " : "") + (run.bold ? "bold " : "") + font;
	}

	function wrapText(ctx, text, maxWidth, font) {
		var paragraphs = String(text || "").split("\n");
		var lines = [];
		for (var p = 0; p < paragraphs.length; p++) {
			var para = paragraphs[p];
			var isBullet = BULLET_RE.test(para);
			var body = isBullet ? para.replace(BULLET_RE, "") : para;
			var effectiveWidth = isBullet ? maxWidth - BULLET_INDENT : maxWidth;
			var runs = parseRuns(body);

			var current = [];
			var currentWidth = 0;
			var wrapped = [];

			function flush() {
				wrapped.push(current);
				current = [];
				currentWidth = 0;
			}
			function append(word, run) {
				ctx.font = fontFor(run, font);
				var addSpace = current.length > 0;
				var spaceWidth = addSpace ? ctx.measureText(" ").width : 0;
				var wordWidth = ctx.measureText(word).width;
				if (current.length && currentWidth + spaceWidth + wordWidth > effectiveWidth) {
					flush();
					addSpace = false;
				}
				var last = current[current.length - 1];
				if (last && last.italic === run.italic && last.bold === run.bold && last.underline === run.underline && last.color === run.color && last.link === run.link && last.linkKind === run.linkKind) {
					last.text += (addSpace ? " " : "") + word;
				} else {
					// The leading space (if any) lives IN the fragment's text, not just budgeted separately: drawProse() (Jutsu/TechniqueCard.js) advances by run.text alone, so without it the drawing would lose the spacing this wrap accounted for.
					current.push({ text: (addSpace ? " " : "") + word, italic: run.italic, bold: run.bold, underline: run.underline, color: run.color, link: run.link, linkKind: run.linkKind });
				}
				currentWidth += (addSpace ? spaceWidth : 0) + wordWidth;
			}

			var sawWord = false;
			for (var r = 0; r < runs.length; r++) {
				var words = runs[r].text.split(/\s+/).filter(Boolean);
				for (var w = 0; w < words.length; w++) {
					append(words[w], runs[r]);
					sawWord = true;
				}
			}
			if (current.length) flush();
			if (!sawWord) wrapped.push([plainRun("")]);

			for (var ln = 0; ln < wrapped.length; ln++) {
				lines.push({ runs: wrapped[ln], bullet: isBullet && ln === 0, indent: isBullet });
			}
		}
		return lines;
	}

	function measureWrappedHeight(lines, lineHeight) {
		return lines.length * lineHeight;
	}

	function outlinedLine(ctx, x1, y1, x2, y2) {
		ctx.lineCap = "round";
		ctx.strokeStyle = COLOR_STROKE;
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
		ctx.strokeStyle = COLOR_FILL;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.lineTo(x2, y2);
		ctx.stroke();
	}

	function loadImage(url) {
		return new Promise(function (resolve) {
			if (!url) { resolve(null); return; }
			var img = new Image();
			img.onload = function () { resolve(img); };
			img.onerror = function () { resolve(null); };
			img.src = url;
		});
	}

	function hexToRgba(hex, alpha) {
		var r = parseInt(hex.substr(1, 2), 16);
		var g = parseInt(hex.substr(3, 2), 16);
		var b = parseInt(hex.substr(5, 2), 16);
		return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
	}

	// A "real paper" texture: tiny dark/light specks drawn once with a card's STATIC content, not inside an animateCard() overlay loop (grain should not flicker). It uses fillRect, not putImageData, because putImageData ignores the canvas's ctx.scale(dpr, dpr).
	function drawPaperGrain(ctx, w, h, opacity) {
		var alpha = opacity != null ? opacity : 0.06;
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();

		var seed = 42;
		function rand() {
			seed = (seed * 9301 + 49297) % 233280;
			return seed / 233280;
		}

		var speckCount = Math.min(6000, Math.round(w * h * 0.02));
		for (var i = 0; i < speckCount; i++) {
			var tone = rand() < 0.55 ? 0 : 255;
			ctx.fillStyle = "rgba(" + tone + "," + tone + "," + tone + "," + (rand() * alpha) + ")";
			ctx.fillRect(rand() * w, rand() * h, 1, 1);
		}

		ctx.restore();
	}

	function darkenHex(hex, factor) {
		var r = Math.round(parseInt(hex.substr(1, 2), 16) * factor);
		var g = Math.round(parseInt(hex.substr(3, 2), 16) * factor);
		var b = Math.round(parseInt(hex.substr(5, 2), 16) * factor);
		function hex2(n) { return n.toString(16).padStart(2, "0"); }
		return "#" + hex2(r) + hex2(g) + hex2(b);
	}

	// Any grade starting with "S" (S-/S/S+) on the standard ladder (grade_list(), Jutsu/Technique.dm) is top-tier; shared so every card type's holo check agrees.
	function isHoloTier(letter) {
		return typeof letter === "string" && letter.charAt(0).toUpperCase() === "S";
	}

	function drawHoloOverlay(ctx, w, h, t) {
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();

		ctx.globalCompositeOperation = "overlay";
		ctx.globalAlpha = 0.18;
		var baseGrad = ctx.createLinearGradient(0, 0, w, h);
		baseGrad.addColorStop(0, "#ff4d6d");
		baseGrad.addColorStop(0.33, "#63f2c0");
		baseGrad.addColorStop(0.66, "#63a7f9");
		baseGrad.addColorStop(1, "#c576f6");
		ctx.fillStyle = baseGrad;
		ctx.fillRect(0, 0, w, h);

		var diag = Math.sqrt(w * w + h * h);
		var period = 2600;
		var cycle = (t % period) / period;
		ctx.translate(w / 2, h / 2);
		ctx.rotate(-Math.PI / 6);
		ctx.translate(-diag + cycle * diag * 2, 0);

		var bandWidth = 34;
		ctx.globalCompositeOperation = "screen";
		ctx.globalAlpha = 0.9;
		var shine = ctx.createLinearGradient(-bandWidth, 0, bandWidth, 0);
		shine.addColorStop(0, "rgba(255,255,255,0)");
		shine.addColorStop(0.35, "rgba(255,120,210,0.85)");
		shine.addColorStop(0.5, "rgba(255,255,255,1)");
		shine.addColorStop(0.65, "rgba(120,210,255,0.85)");
		shine.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = shine;
		ctx.fillRect(-bandWidth, -diag, bandWidth * 2, diag * 2);

		ctx.restore();
	}

	// It uses "multiply" and similar blends because overlay and screen (drawHoloOverlay) hardly change a pale pixel.
	function drawFoil(ctx, w, h, t, p) {
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();

		var px = p.x * w, py = p.y * h;
		var turn = (p.x * 0.9 + p.y * 0.5) * Math.PI * 2;

		ctx.globalCompositeOperation = "multiply";
		ctx.globalAlpha = 0.34;
		var wheel;
		if (ctx.createConicGradient) {
			wheel = ctx.createConicGradient(turn, px, py);
		} else {
			wheel = ctx.createLinearGradient(px - w, py - h, px + w, py + h);
		}
		var stops = ["#ff8fb3", "#ffd98a", "#9bffc8", "#8adbff", "#b99bff", "#ff8fb3"];
		for (var s = 0; s < stops.length; s++) wheel.addColorStop(s / (stops.length - 1), stops[s]);
		ctx.fillStyle = wheel;
		ctx.fillRect(0, 0, w, h);

		ctx.globalAlpha = 0.11;
		ctx.lineWidth = 2;
		var gap = 7, shift = (p.x * 38 + p.y * 24) % gap, span = w + h;
		for (var x = -h + shift, i = 0; x < w; x += gap, i++) {
			ctx.strokeStyle = "hsl(" + ((i * 9 + p.x * 160) % 360) + ",85%,55%)";
			ctx.beginPath();
			ctx.moveTo(x, h);
			ctx.lineTo(x + h, 0);
			ctx.stroke();
		}

		// Dodge lights the dark parts (ink, trim, the radar) in colour and washes the paper toward white, which is what a holographic card does under a light.
		ctx.globalCompositeOperation = "color-dodge";
		ctx.globalAlpha = 0.34;
		var slide = (Math.sin(t / 2600) * 0.5 + 0.5) * w * 1.2 + (p.x - 0.5) * w;
		var band = ctx.createLinearGradient(-w * 0.4 + slide, 0, w * 1.6 + slide, h * 1.15);
		var bandStops = ["#ff0080", "#ff8c00", "#40e0d0", "#7b68ee", "#ff0080", "#ff8c00", "#40e0d0", "#7b68ee", "#ff0080"];
		for (var b = 0; b < bandStops.length; b++) band.addColorStop(b / (bandStops.length - 1), bandStops[b]);
		ctx.fillStyle = band;
		ctx.fillRect(0, 0, w, h);

		ctx.globalCompositeOperation = "multiply";
		ctx.globalAlpha = 0.07;
		ctx.strokeStyle = "#555566";
		ctx.lineWidth = 1;
		ctx.beginPath();
		for (var gx = 0; gx < w; gx += 4) { ctx.moveTo(gx + 0.5, 0); ctx.lineTo(gx + 0.5, h); }
		for (var gy = 0; gy < h; gy += 4) { ctx.moveTo(0, gy + 0.5); ctx.lineTo(w, gy + 0.5); }
		ctx.stroke();

		ctx.globalCompositeOperation = "source-over";
		ctx.globalAlpha = 0.32;
		var glare = ctx.createRadialGradient(px, py, 0, px, py, Math.max(w, h) * 0.55);
		glare.addColorStop(0, "rgba(255,255,255,0.95)");
		glare.addColorStop(0.45, "rgba(255,255,255,0.28)");
		glare.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = glare;
		ctx.fillRect(0, 0, w, h);

		var seed = 7;
		function rand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
		for (var k = 0; k < 34; k++) {
			var sx = rand() * w, sy = rand() * h, phase = rand() * 6.28, size = 2 + rand() * 3;
			var near = Math.max(0, 1 - Math.sqrt((sx - px) * (sx - px) + (sy - py) * (sy - py)) / (Math.max(w, h) * 0.6));
			var glint = Math.pow(Math.max(0, Math.sin(t / 420 + phase)), 6) * (0.25 + 0.75 * near);
			if (glint < 0.04) continue;
			ctx.globalAlpha = Math.min(1, glint * 1.1);
			ctx.fillStyle = "hsl(" + ((k * 47 + t / 25) % 360) + ",100%,62%)";
			ctx.fillRect(sx - size, sy - 0.5, size * 2, 1);
			ctx.fillRect(sx - 0.5, sy - size, 1, size * 2);
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(sx - 1, sy - 1, 2, 2);
		}

		ctx.restore();
	}

	// Plain alpha compositing, not "overlay"/"screen": those are nearly invisible on Notable Shinobi's light cream body.
	function drawLegendaryGlow(ctx, w, h, t, color) {
		var tint = color || "#e0b84a";
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();

		var pulse = 0.22 + 0.12 * Math.sin(t / 900);
		var glow = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
		glow.addColorStop(0, "rgba(0,0,0,0)");
		glow.addColorStop(1, hexToRgba(tint, pulse));
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, w, h);

		ctx.restore();
	}

	function drawChakraPulse(ctx, w, h, t, color, originX, originY) {
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();

		var ox = originX != null ? originX : w - 40;
		var oy = originY != null ? originY : 40;
		var maxR = Math.sqrt(w * w + h * h) * 0.8;

		ctx.globalCompositeOperation = "screen";

		var ambient = ctx.createRadialGradient(ox, oy, 0, ox, oy, maxR * 0.3);
		ambient.addColorStop(0, hexToRgba(color, 0.28));
		ambient.addColorStop(1, hexToRgba(color, 0));
		ctx.globalAlpha = 1;
		ctx.fillStyle = ambient;
		ctx.fillRect(0, 0, w, h);

		var period = 2600;
		var ringCount = 3;
		for (var i = 0; i < ringCount; i++) {
			var phase = ((t + (period / ringCount) * i) % period) / period;
			var r = phase * maxR;
			var alpha = (1 - phase) * 0.55;
			if (alpha <= 0.01) continue;
			ctx.beginPath();
			ctx.arc(ox, oy, r, 0, Math.PI * 2);
			ctx.strokeStyle = hexToRgba(color, alpha);
			ctx.lineWidth = 2.5;
			ctx.stroke();
		}

		ctx.restore();
	}

	function drawEdgeGlow(ctx, w, h, t, color, depth, inset) {
		var d = depth || 26;
		var m = inset != null ? inset : 1;
		var pulse = 0.5 + 0.5 * Math.sin(t / 900);
		var strength = 0.16 + 0.26 * pulse;

		function side(x0, y0, x1, y1, rx, ry, rw, rh) {
			var g = ctx.createLinearGradient(x0, y0, x1, y1);
			g.addColorStop(0, hexToRgba(color, strength));
			g.addColorStop(1, hexToRgba(color, 0));
			ctx.fillStyle = g;
			ctx.fillRect(rx, ry, rw, rh);
		}

		ctx.save();
		ctx.globalCompositeOperation = "screen";
		side(0, 0, 0, d, 0, 0, w, d);
		side(0, h, 0, h - d, 0, h - d, w, d);
		side(0, 0, d, 0, 0, 0, d, h);
		side(w, 0, w - d, 0, w - d, 0, d, h);
		ctx.strokeStyle = hexToRgba(color, 0.45 + 0.4 * pulse);
		ctx.lineWidth = 2 * m;
		ctx.strokeRect(m, m, w - 2 * m, h - 2 * m);
		ctx.restore();
	}

	function drawSealTrace(ctx, w, h, t, color, inset) {
		var m = inset != null ? inset : 1;
		var x0 = m, y0 = m, x1 = w - m, y1 = h - m;
		var top = x1 - x0, side = y1 - y0;
		var perimeter = 2 * (top + side);

		function pointAt(d) {
			d = ((d % perimeter) + perimeter) % perimeter;
			if (d < top) return [x0 + d, y0];
			d -= top;
			if (d < side) return [x1, y0 + d];
			d -= side;
			if (d < top) return [x1 - d, y1];
			d -= top;
			return [x0, y1 - d];
		}

		var head = ((t % 5200) / 5200) * perimeter;
		var trail = perimeter * 0.28;
		var steps = 48;

		ctx.save();
		ctx.globalCompositeOperation = "screen";
		ctx.lineCap = "round";
		for (var i = 0; i < steps; i++) {
			var a = pointAt(head - (trail * i) / steps);
			var b = pointAt(head - (trail * (i + 1)) / steps);
			var fade = 1 - i / steps;
			ctx.strokeStyle = hexToRgba(color, 0.85 * fade * fade);
			ctx.lineWidth = 1 + 3 * fade;
			ctx.beginPath();
			ctx.moveTo(a[0], a[1]);
			ctx.lineTo(b[0], b[1]);
			ctx.stroke();
		}

		var p = pointAt(head);
		var glow = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 14);
		glow.addColorStop(0, "rgba(255,255,255,0.95)");
		glow.addColorStop(0.35, hexToRgba(color, 0.7));
		glow.addColorStop(1, hexToRgba(color, 0));
		ctx.fillStyle = glow;
		ctx.fillRect(p[0] - 14, p[1] - 14, 28, 28);
		ctx.restore();
	}

	var RADAR_CURVE_EXP = 0.3;
	function drawRadar(ctx, cx, cy, radius, stats, maxValue, palette) {
		var n = stats.length;
		var angleFor = function (i) { return (-90 + i * (360 / n)) * Math.PI / 180; };

		[0.25, 0.5, 0.75, 1.0].forEach(function (frac) {
			ctx.beginPath();
			for (var i = 0; i < n; i++) {
				var a = angleFor(i);
				var px = cx + radius * frac * Math.cos(a);
				var py = cy + radius * frac * Math.sin(a);
				if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
			}
			ctx.closePath();
			ctx.strokeStyle = palette.grid;
			ctx.lineWidth = 1;
			ctx.stroke();
		});

		for (var i = 0; i < n; i++) {
			var a = angleFor(i);
			ctx.beginPath();
			ctx.moveTo(cx, cy);
			ctx.lineTo(cx + radius * Math.cos(a), cy + radius * Math.sin(a));
			ctx.strokeStyle = palette.grid;
			ctx.lineWidth = 1;
			ctx.stroke();
		}

		ctx.beginPath();
		for (var i = 0; i < n; i++) {
			var a = angleFor(i);
			var frac = Math.pow(Math.min(stats[i][1] / maxValue, 1), RADAR_CURVE_EXP);
			var px = cx + radius * frac * Math.cos(a);
			var py = cy + radius * frac * Math.sin(a);
			if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
		}
		ctx.closePath();
		ctx.fillStyle = hexToRgba(palette.accent, 0.35);
		ctx.fill();
		ctx.strokeStyle = palette.accent;
		ctx.lineWidth = 2;
		ctx.stroke();

		for (var i = 0; i < n; i++) {
			var a = angleFor(i);
			var frac = Math.pow(Math.min(stats[i][1] / maxValue, 1), RADAR_CURVE_EXP);
			var px = cx + radius * frac * Math.cos(a);
			var py = cy + radius * frac * Math.sin(a);
			var dr = 4;
			ctx.beginPath();
			ctx.moveTo(px, py - dr);
			ctx.lineTo(px + dr, py);
			ctx.lineTo(px, py + dr);
			ctx.lineTo(px - dr, py);
			ctx.closePath();
			ctx.fillStyle = palette.accent;
			ctx.fill();
		}

		for (var i = 0; i < n; i++) {
			var a = angleFor(i);
			var c = Math.cos(a);
			var s = Math.sin(a);
			var lx = cx + (radius + 9) * c;
			var ly = cy + (radius + 9) * s;
			var align = "center";
			if (c > 0.3) align = "left"; else if (c < -0.3) align = "right";
			if (s < -0.3) outlinedTextAbove(ctx, stats[i][0], lx, ly, align, 8, 2);
			else if (s > 0.3) outlinedTextBelow(ctx, stats[i][0], lx, ly, align, 8, 2);
			else outlinedTextVCentered(ctx, stats[i][0], lx, ly, align, 8);
		}
	}

	var TILT_DEGREES = 10; // the card window has only a 10 px margin; 10 degrees stays inside it
	function animateCard(canvas, ctx, w, h, dpr, draw, holo) {
		var staticCanvas = document.createElement("canvas");
		staticCanvas.width = w * dpr;
		staticCanvas.height = h * dpr;
		var staticCtx = staticCanvas.getContext("2d");
		staticCtx.scale(dpr, dpr);
		staticCtx.imageSmoothingEnabled = false;
		draw(staticCtx);

		function paint(t) {
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(staticCanvas, 0, 0);
			ctx.restore();
			if (holo) drawFoil(ctx, w, h, t || 0, lightAt(t || 0));
		}

		// Listeners are added, not assigned, so a card's own mouse handlers keep working.
		var pointer = { x: 0.5, y: 0.5, over: false, tx: 0.5, ty: 0.5 };
		function lightAt(t) {
			if (!pointer.over) {
				pointer.tx = 0.5 + 0.34 * Math.sin(t / 2100);
				pointer.ty = 0.5 + 0.30 * Math.sin(t / 1700 + 1);
			}
			pointer.x += (pointer.tx - pointer.x) * 0.14;
			pointer.y += (pointer.ty - pointer.y) * 0.14;
			return pointer;
		}
		if (holo) {
			// The pointer is read in the card's own untilted coordinates (offsetX/offsetY over offsetWidth/offsetHeight), so the tilted corners do not feed back into it.
			canvas.style.transition = "transform 0.1s ease-out";
			canvas.style.willChange = "transform";
			canvas.addEventListener("mousemove", function (e) {
				pointer.over = true;
				canvas.style.imageRendering = "auto"; // the pages ask for "pixelated", which turns a tilted edge into stairs
				pointer.tx = Math.min(1, Math.max(0, e.offsetX / canvas.offsetWidth));
				pointer.ty = Math.min(1, Math.max(0, e.offsetY / canvas.offsetHeight));
				canvas.style.transform = "perspective(900px) rotateX(" + ((0.5 - pointer.ty) * 2 * TILT_DEGREES).toFixed(2) + "deg) rotateY(" + ((pointer.tx - 0.5) * 2 * TILT_DEGREES).toFixed(2) + "deg)";
			});
			canvas.addEventListener("mouseleave", function () {
				pointer.over = false;
				canvas.style.imageRendering = "";
				canvas.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg)";
			});
		}

		if (holo) {
			(function loop(t) {
				paint(t);
				requestAnimationFrame(loop);
			})(0);
		} else {
			paint(0);
		}
	}

	function strikeText(ctx, text, x, y, align, size, color) {
		ctx.font = size + "px PixelUI, sans-serif";
		var w = ctx.measureText(text).width;
		var left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
		var cy = Math.round(y - 1.05 * size) + 0.5;
		ctx.save();
		ctx.strokeStyle = color || "#2b2621";
		ctx.lineWidth = Math.max(2, Math.round(size / 6));
		ctx.lineCap = "butt";
		ctx.beginPath();
		ctx.moveTo(left - 4, cy);
		ctx.lineTo(left + w + 4, cy);
		ctx.stroke();
		ctx.restore();
	}

	return {
		strikeText: strikeText,
		SEAL: SEAL,
		SEAL_RING: SEAL_RING,
		sealRing: sealRing,
		sealHeader: sealHeader,
		paperTag: paperTag,
		stampTag: stampTag,
		stampWidth: stampWidth,
		checkBox: checkBox,
		villageCrest: villageCrest,
		village: village,
		sealButton: sealButton,
		sealBox: sealBox,
		INK_ASCENT_RATIO: INK_ASCENT_RATIO,
		INK_DESCENT_RATIO: INK_DESCENT_RATIO,
		outlinedText: outlinedText,
		outlinedTextVCentered: outlinedTextVCentered,
		outlinedTextAbove: outlinedTextAbove,
		outlinedTextBelow: outlinedTextBelow,
		fitTextSize: fitTextSize,
		wrapText: wrapText,
		parseRuns: parseRuns,
		fontFor: fontFor,
		COLOR_LINK: COLOR_LINK,
		BULLET_INDENT: BULLET_INDENT,
		measureWrappedHeight: measureWrappedHeight,
		outlinedLine: outlinedLine,
		loadImage: loadImage,
		hexToRgba: hexToRgba,
		darkenHex: darkenHex,
		drawPaperGrain: drawPaperGrain,
		isHoloTier: isHoloTier,
		drawHoloOverlay: drawHoloOverlay,
		drawFoil: drawFoil,
		drawChakraPulse: drawChakraPulse,
		drawSealTrace: drawSealTrace,
		drawEdgeGlow: drawEdgeGlow,
		drawLegendaryGlow: drawLegendaryGlow,
		drawRadar: drawRadar,
		animateCard: animateCard
	};
})();
