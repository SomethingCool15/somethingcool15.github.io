
(function () {
	var CC = window.CanvasCard;
	var outlinedText = CC.outlinedText;
	var outlinedTextVCentered = CC.outlinedTextVCentered;
	var fitTextSize = CC.fitTextSize;
	var wrapText = CC.wrapText;
	var measureWrappedHeight = CC.measureWrappedHeight;
	var loadImage = CC.loadImage;
	var hexToRgba = CC.hexToRgba;
	var darkenHex = CC.darkenHex;

	var W = 380;
	var BORDER = 2;
	var HEADER_H = 84;
	var HEADER_ICON_SIZE = 44;
	var PAD = 16;
	var CHIP_H = 36;
	var STAT_ROW_GAP = 24;
	var PROSE_FONT_SIZE = 14;
	var PROSE_LINE_H = 18;
	var PROSE_FONT = PROSE_FONT_SIZE + "px PixelUI, sans-serif";
	var HEADING_SIZE = 11;
	var HEADING_GAP = 26;
	var DESC_TOP_OFFSET = 14;
	var CLAN_MARK_ALPHA = 0.22;

	var COLOR_BG = "#111113";
	var COLOR_PROSE = "#d8d2c4";
	var COLOR_DIVIDER = "#3a3a40";

	// A "changed" stamp lists the parts that changed (d.stampParts, Jutsu/Stamps.dm). Each part that the card draws gets its own small CHANGED tag: above the stat row, above the description, after the Effect heading. A New stamp, or a Changed one with no part to mark, goes after the name.
	var TAG_ROW = 18;
	function changedPart(d, key) {
		return d.stamp === "changed" && d.stampParts && d.stampParts.indexOf(key) >= 0;
	}

	function anyPartMarked(d, layout) {
		if (d.stamp !== "changed") return false;
		return layout.chipTagY != null || layout.descTagY != null || !!(layout.effectLines && changedPart(d, "effect"));
	}

	function drawStatSlot(ctx, cx, y, h, label, value) {
		outlinedTextVCentered(ctx, value, cx, y + h * 0.4, "center", 13, CC.SEAL.text);
		outlinedTextVCentered(ctx, label, cx, y + h * 0.85, "center", 11, CC.SEAL.muted);
	}

	function drawProse(ctx, lines, x, y, font, color, linkRects) {
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		for (var i = 0; i < lines.length; i++) {
			var line = lines[i];
			var ly = y + i * PROSE_LINE_H;
			var cx = line.indent ? x + CC.BULLET_INDENT : x;
			if (line.bullet) {
				ctx.font = font;
				ctx.fillStyle = color;
				ctx.fillText(String.fromCharCode(8226), x, ly);
			}
			for (var r = 0; r < line.runs.length; r++) {
				var run = line.runs[r];
				ctx.font = CC.fontFor(run, font);
				ctx.fillStyle = run.color || color;
				ctx.fillText(run.text, cx, ly);
				var full = ctx.measureText(run.text).width;
				if (run.underline || run.link) {
					var leadingSpace = /^\s+/.exec(run.text);
					var spaceW = leadingSpace ? ctx.measureText(leadingSpace[0]).width : 0;
					var lineX = cx + spaceW, lineW = full - spaceW;
					ctx.strokeStyle = run.color || color;
					ctx.lineWidth = 1;
					ctx.beginPath();
					ctx.moveTo(lineX, ly + 2);
					ctx.lineTo(lineX + lineW, ly + 2);
					ctx.stroke();
					if (run.link && linkRects) linkRects.push({ x: lineX, y: ly - 11, w: lineW, h: 14, link: run.link, linkKind: run.linkKind });
				}
				cx += full;
			}
		}
		return y + lines.length * PROSE_LINE_H;
	}

	function computeLayout(ctx, d) {
		var contentW = W - PAD * 2;
		var y = HEADER_H + 8;

		var hasChips = d.chips && d.chips.length > 0;
		var statY = null;
		var chipTagY = null;
		if (hasChips) {
			if (changedPart(d, "chips")) {
				chipTagY = y;
				y += TAG_ROW;
			}
			statY = y;
			y += CHIP_H + STAT_ROW_GAP;
		}

		var descLines = wrapText(ctx, d.description || "", contentW, PROSE_FONT);
		var descTagY = null;
		if (changedPart(d, "description") && d.description) {
			descTagY = y;
			y += TAG_ROW;
		}
		var descY = y;
		y += DESC_TOP_OFFSET + measureWrappedHeight(descLines, PROSE_LINE_H);

		var effectLines = null, effectY = null;
		if (d.isUltimate && d.effect) {
			y += 16;
			effectY = y + HEADING_GAP;
			effectLines = wrapText(ctx, d.effect, contentW, PROSE_FONT);
			y = effectY + measureWrappedHeight(effectLines, PROSE_LINE_H);
		}

		var noteLines = null, noteY = null;
		if (d.notes) {
			y += 16;
			noteY = y + HEADING_GAP;
			noteLines = wrapText(ctx, d.notes, contentW, "italic " + PROSE_FONT);
			y = noteY + measureWrappedHeight(noteLines, PROSE_LINE_H);
		}

		y += PAD;

		return {
			totalHeight: y,
			contentW: contentW,
			statY: statY,
			chipTagY: chipTagY,
			descTagY: descTagY,
			descY: descY,
			descLines: descLines,
			effectY: effectY,
			effectLines: effectLines,
			noteY: noteY,
			noteLines: noteLines
		};
	}

	function drawClanMark(ctx, img, accent, w, h) {
		var S = Math.round(Math.min(w * 0.8, Math.max(h * 0.9, w * 0.62)));
		var c = document.createElement("canvas");
		c.width = S;
		c.height = S;
		var x = c.getContext("2d");
		x.imageSmoothingEnabled = true;
		x.drawImage(img, 0, 0, S, S);
		x.globalCompositeOperation = "source-in";
		x.fillStyle = lightenHex(accent, 0.4);
		x.fillRect(0, 0, S, S);
		x.globalCompositeOperation = "destination-in";
		var g = x.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S * 0.5);
		g.addColorStop(0, "rgba(0,0,0,1)");
		g.addColorStop(1, "rgba(0,0,0,0)");
		x.fillStyle = g;
		x.fillRect(0, 0, S, S);
		ctx.save();
		ctx.imageSmoothingEnabled = true;
		ctx.globalAlpha = CLAN_MARK_ALPHA;
		ctx.drawImage(c, Math.round((w - S) / 2), Math.round((h - S) / 2), S, S);
		ctx.restore();
	}

	function lightenHex(hex, t) {
		var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || "");
		if (!m) return "#ffffff";
		var out = "#";
		for (var i = 1; i <= 3; i++) {
			var v = parseInt(m[i], 16);
			out += ("0" + Math.round(v + (255 - v) * t).toString(16)).slice(-2);
		}
		return out;
	}

	function drawFrame(ctx, d, layout, perkIcon, clanMark) {
		var H = layout.totalHeight;
		var accent = d.accentColor || "#DDBE0D";
		var muted = darkenHex(accent, 0.45);
		if (window.setStickyFrame) window.setStickyFrame(CC.SEAL.cream, 2);

		ctx.fillStyle = COLOR_BG;
		ctx.fillRect(0, 0, W, H);

		if (clanMark) drawClanMark(ctx, clanMark, accent, W, H);

		CC.sealHeader(ctx, W, HEADER_H);

		var iconAllowance = perkIcon ? (HEADER_ICON_SIZE + 12) : 0;
		var headerCy = HEADER_H / 2 + 8;
		var wholeKind = (d.stamp === "new" || (d.stamp === "changed" && !anyPartMarked(d, layout))) ? d.stamp : "";
		var wholeW = wholeKind ? CC.stampWidth(ctx, wholeKind, 11) + 10 : 0;
		var maxNameW = W - PAD * 2 - iconAllowance * 2 - wholeW * 2;
		var nameSize = fitTextSize(ctx, d.name || "Perk", maxNameW, 22, 12);
		outlinedTextVCentered(ctx, d.name || "Perk", W / 2, headerCy, "center", nameSize);
		if (wholeKind) {
			ctx.font = nameSize + "px PixelUI, sans-serif";
			CC.stampTag(ctx, wholeKind, W / 2 + ctx.measureText(d.name || "Perk").width / 2 + 10, headerCy - 8, 11);
		}

		if (perkIcon) {
			var pix = W - PAD - HEADER_ICON_SIZE;
			ctx.drawImage(perkIcon, pix, headerCy - HEADER_ICON_SIZE / 2, HEADER_ICON_SIZE, HEADER_ICON_SIZE);
		}

		CC.sealRing(ctx, W, H, accent);

		if (layout.statY != null) {
			var chipW = layout.contentW / d.chips.length;
			for (var i = 0; i < d.chips.length; i++) {
				var cx = PAD + chipW * i + chipW / 2;
				drawStatSlot(ctx, cx, layout.statY, CHIP_H, d.chips[i].label, d.chips[i].value);
			}
			if (layout.chipTagY != null) {
				var chipTagW = CC.stampTag(ctx, "changed", PAD, layout.chipTagY + 2, 9);
				CC.outlinedTextVCentered(ctx, "stats", PAD + chipTagW + 6, layout.chipTagY + 9, "left", 11, CC.SEAL.muted);
			}
			ctx.strokeStyle = COLOR_DIVIDER;
			ctx.lineWidth = 1;
			for (var c = 1; c < d.chips.length; c++) {
				var dx = PAD + chipW * c;
				ctx.beginPath();
				ctx.moveTo(dx, layout.statY + 4);
				ctx.lineTo(dx, layout.statY + CHIP_H - 4);
				ctx.stroke();
			}
		}

		var linkRects = [];
		drawProse(ctx, layout.descLines, PAD, layout.descY + DESC_TOP_OFFSET, PROSE_FONT, COLOR_PROSE, linkRects);
		if (layout.descTagY != null) {
			var descTagW = CC.stampTag(ctx, "changed", PAD, layout.descTagY + 2, 9);
			CC.outlinedTextVCentered(ctx, "description", PAD + descTagW + 6, layout.descTagY + 9, "left", 11, CC.SEAL.muted);
		}

		if (layout.effectLines) {
			var effectTagW = CC.paperTag(ctx, "Effect", PAD, layout.effectY - HEADING_GAP - 4, W - PAD);
			if (changedPart(d, "effect")) CC.stampTag(ctx, "changed", PAD + effectTagW + 10, layout.effectY - HEADING_GAP - 11, 9);
			drawProse(ctx, layout.effectLines, PAD, layout.effectY, PROSE_FONT, COLOR_PROSE, linkRects);
		}

		if (layout.noteLines) {
			CC.paperTag(ctx, "Note", PAD, layout.noteY - HEADING_GAP - 4, W - PAD);
			drawProse(ctx, layout.noteLines, PAD, layout.noteY, "italic " + PROSE_FONT, accent, linkRects);
		}

		return { linkRects: linkRects };
	}

	var currentToken = 0;

	function animateCardCancelable(canvas, ctx, w, h, dpr, draw, holo, token, accent) {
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
			if (holo) {
				CC.drawEdgeGlow(ctx, w, h, t || 0, accent, 26, BORDER / 2);
				CC.drawSealTrace(ctx, w, h, t || 0, accent, BORDER / 2);
			}
		}

		if (holo) {
			(function loop(t) {
				if (token !== currentToken) return;
				paint(t);
				requestAnimationFrame(loop);
			})(0);
		} else {
			paint(0);
		}
	}

	function render() {
		var canvas = document.getElementById("card");
		var dpr = window.devicePixelRatio || 1;
		var d = window.DATA;
		var myToken = ++currentToken;

		Promise.all([
			document.fonts.load("16px PixelUI"),
			loadImage(d.iconUrl),
			loadImage(d.clanIconUrl)
		]).then(function (results) {
			if (myToken !== currentToken) return;

			var perkIcon = results[1];
			var clanMark = results[2];

			var measureCanvas = document.createElement("canvas");
			var measureCtx = measureCanvas.getContext("2d");
			var layout = computeLayout(measureCtx, d);
			var H = layout.totalHeight;

			canvas.width = W * dpr;
			canvas.height = H * dpr;
			canvas.style.width = W + "px";
			canvas.style.height = H + "px";
			var ctx = canvas.getContext("2d");
			ctx.scale(dpr, dpr);
			ctx.imageSmoothingEnabled = false;

			var hitRects = null;
			animateCardCancelable(canvas, ctx, W, H, dpr, function (staticCtx) {
				hitRects = drawFrame(staticCtx, d, layout, perkIcon, clanMark);
			}, !!d.isUltimate, myToken, d.accentColor || "#DDBE0D");

			if (!document.getElementById("form") && d.ref) {
				var targetH = Math.ceil(H * dpr);
				if (window.borderlessResize) window.borderlessResize(Math.ceil(W * dpr), targetH);
				else window.location.href = "?src=" + d.ref + ";sync_perk_height=1;h=" + targetH;
			}

			function hitLink(x, y) {
				for (var i = 0; i < hitRects.linkRects.length; i++) {
					var r = hitRects.linkRects[i];
					if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
				}
				return null;
			}

			canvas.onclick = function (e) {
				var r = canvas.getBoundingClientRect();
				var link = hitLink(e.clientX - r.left, e.clientY - r.top);
				if (link) {
					var prefix = link.linkKind === "technique" ? "?technique_" : link.linkKind === "perk" ? "?perk_" : "?databook_";
					// encodeURIComponent: a name can hold a # (which would cut the link), a %, a +, an & or a ?; the server decodes it (HrefDecode() in UI/Databook.dm).
					window.location.href = prefix + encodeURIComponent(slugifyDatabookName(link.link));
				}
			};
			canvas.onmousemove = function (e) {
				var r = canvas.getBoundingClientRect();
				canvas.style.cursor = hitLink(e.clientX - r.left, e.clientY - r.top) ? "pointer" : "default";
			};
		});
	}

	// Same normalization as SlugifyDatabookName() (UI/Databook.dm) and TechniqueCard.js's copy; it has to match exactly, since that is what a databook page was filed under.
	function slugifyDatabookName(text) {
		return String(text || "").toLowerCase().replace(/ /g, "_").replace(/-/g, "_").replace(/'/g, "");
	}

	window.renderPerkCard = render;
})();
