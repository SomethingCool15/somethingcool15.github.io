
(function () {
	var CC = window.CanvasCard;
	var outlinedText = CC.outlinedText;
	var outlinedTextVCentered = CC.outlinedTextVCentered;
	var fitTextSize = CC.fitTextSize;
	var wrapText = CC.wrapText;
	var BULLET_INDENT = CC.BULLET_INDENT;
	var measureWrappedHeight = CC.measureWrappedHeight;
	var loadImage = CC.loadImage;
	var hexToRgba = CC.hexToRgba;
	var darkenHex = CC.darkenHex;

	var W = 460;
	var lastResizeKey = "";
	var ELEMENT_BADGE_X = W - 40;
	var ELEMENT_BADGE_Y = 42;
	var BORDER = 2;
	var HEADER_H = 86;
	var PAD = 18;
	var CHIP_H = 48;
	var CHIP_VALUE = 18;
	var DRAIN_COLORS = { Chakra: "#6aa8ff", Stamina: "#e8c840" };
	var PROSE_FONT_SIZE = 14;
	var PROSE_LINE_H = 18;
	var PROSE_FONT = PROSE_FONT_SIZE + "px PixelUI, sans-serif";
	var HEADING_SIZE = 11;
	var HEADING_GAP = 28;
	var DESC_TOP_OFFSET = 16;
	var STAT_ROW_GAP = 30;
	var MEDIA_H = 200;
	var MEDIA_RADIUS = 10;
	var TABLE_HEADER_H = 24;
	var TABLE_ROW_H = 26;
	var TABLE_CELL_SIZE = 10;
	var BLOCK_GAP = 14;
	var LOCK_PANEL_H = 190;
	var LOCK_ICON_SIZE = 144;
	var TEXT_ROW_GAP = 10;

	var COLOR_BG = "#111113";
	var COLOR_PROSE = "#d8d2c4";
	var COLOR_MUTED = "#8f8a7c";
	var COLOR_DIVIDER = "#3a3a40";

	var STAT_DEFS = [
		{ key: "power", label: "POWER" },
		{ key: "speed", label: "SPEED" },
		{ key: "range", label: "RANGE" },
		{ key: "drain", label: "DRAIN" },
		{ key: "cooldown", label: "CD" },
		{ key: "handseals", label: "SEALS" }
	];

	// A stat chip named by one of these is not a chip: its value is free text in a row of its own above the chips (the names are in technique_stat_label_choices(), Jutsu/Technique.dm).
	var TEXT_ROWS = [
		{ key: "power", name: "MAX DMG", field: "maxDamage" },
		{ key: "speed", name: "USR. AGI", field: "userAgility" }
	];

	// The drain chip says how often it is charged in its label: DRAIN, DRAIN/RND, DRAIN/2RND. Its colour says what it takes.
	// A typed name (d.chipNames, Jutsu/TechniqueTransform.dm) is shown as the admin wrote it, so the drain gets no /RND after it.
	function chipLabel(d, def) {
		var typed = d.chipNames && d.chipNames[def.key];
		if (typed) return typed;
		var base = (d.statLabels && d.statLabels[def.key]) || def.label;
		if (def.key !== "drain" || d.drainRate !== "Round") return base;
		var n = parseInt(d.drainEvery, 10) || 1;
		return base + "/" + (n > 1 ? n : "") + "RND";
	}

	function activeTextRows(d) {
		if (d.locked || !d.statLabels) return [];
		var rows = TEXT_ROWS.filter(function (r) { return d.statLabels[r.key] === r.name; });
		return rows;
	}

	// A chip cannot be clicked through to a page, so the link tags are dropped from the text.
	function textRowText(d, row) {
		return String(d[row.field] || "").replace(/\[\/?(databook|technique|perk)(?:=[^\]]*)?\]/gi, "").trim() || "-";
	}

	// A typed value replaces only what the chip shows; the real field stays for the game.
	function chipValue(d, def) {
		var typed = d.chipValues && d.chipValues[def.key];
		if (typed) return typed;
		return d[def.key] != null && d[def.key] !== "" ? String(d[def.key]) : "-";
	}

	// The chips the card draws: not the ones a text row replaces, and not the ones the builder hid (d.hiddenChips).
	function visibleDefs(d) {
		var gone = activeTextRows(d).map(function (r) { return r.key; }).concat(d.hiddenChips || []);
		return STAT_DEFS.filter(function (s) { return gone.indexOf(s.key) < 0; });
	}

	// Stat changes (Jutsu/TechniqueTransform.dm): one row each under a caption. A step is one grade band, a grade a whole letter.
	// Counts have a unit instead (technique_count_stats). "Defensive" and "Offensive" change no number, so their names are blue.
	var COUNT_UNITS = { "Movement": "tile", "Kit Slots": "slot", "Handseal Speed": "grade" };
	var KIND_WORDS = { Defensive: "DEF. ", Offensive: "OFF. " };
	var CARD_ONLY_COLOR = "#9fc6e8";
	var CAPTION_H = 22;
	function plural(n, word) { return (n > 0 ? "+" : "") + n + " " + word + (Math.abs(n) === 1 ? "" : "s"); }
	function statChangeLabel(c) {
		return ((c.kind && KIND_WORDS[c.kind]) || "") + String(c.stat).toUpperCase();
	}
	function statChangeText(c) {
		if (COUNT_UNITS[c.stat]) return plural(c.steps || 0, COUNT_UNITS[c.stat]);
		var parts = [];
		if (c.grades) parts.push(plural(c.grades, "grade"));
		if (c.steps) parts.push(plural(c.steps, "step"));
		return parts.join(", ") || "-";
	}
	function statChangeColor(c) {
		var total = COUNT_UNITS[c.stat] ? (c.steps || 0) : (c.grades || 0) * 3 + (c.steps || 0);
		return total > 0 ? "#8fd18f" : (total < 0 ? "#e88a7a" : CC.SEAL.text);
	}

	// A "changed" stamp lists the parts that changed (d.stampParts, Jutsu/Stamps.dm). Each part that the card draws gets its own small CHANGED tag beside its header: above the stat chip, after the Requires line, above the description, after a section's heading. A New stamp, or a Changed one with no part to mark, goes after the name.
	var TAG_ROW = 18;
	function changedPart(d, key) {
		return d.stamp === "changed" && d.stampParts && d.stampParts.indexOf(key) >= 0;
	}

	function anyPartMarked(d, layout) {
		if (d.stamp !== "changed" || d.locked) return false;
		if (layout.chipTagY != null || layout.descTagY != null) return true;
		if (d.requirements && d.requirements !== "None" && changedPart(d, "requirements")) return true;
		if (d.blindness > 0 && changedPart(d, "blindness")) return true;
		for (var i = 0; i < d.sections.length; i++) {
			if (!d.sections[i].locked && changedPart(d, "section:" + d.sections[i].title)) return true;
		}
		return false;
	}

	function computeLayout(ctx, d) {
		var contentW = W - PAD * 2;
		var y = HEADER_H + 14;

		var mediaY = null;
		if (d.videoUrl) {
			mediaY = y;
			y += MEDIA_H + 14;
		}

		if (d.locked) {
			var lockY = y;
			y += LOCK_PANEL_H + PAD;
			return {
				totalHeight: y,
				lockY: lockY,
				descLines: [],
				sections: [],
				mediaY: mediaY,
				mediaH: d.videoUrl ? MEDIA_H : 0,
				contentW: contentW
			};
		}

		var textRows = [];
		var activeRows = activeTextRows(d);
		var defs = visibleDefs(d);
		var chipCount = defs.length + (d.aoeShapes && d.aoeShapes.length > 0 ? 1 : 0);
		// The label takes the first chip's column, so the line after it is the first divider of the chip row below.
		// With one or two chips that column would be too wide, so it is a quarter of the card instead.
		var rowLabelW = contentW / (chipCount >= 3 ? chipCount : 4);
		for (var tr = 0; tr < activeRows.length; tr++) {
			var rowLines = wrapText(ctx, textRowText(d, activeRows[tr]), contentW - rowLabelW - TEXT_ROW_GAP, PROSE_FONT);
			var rowH = 14 + measureWrappedHeight(rowLines, PROSE_LINE_H);
			textRows.push({ name: (d.chipNames && d.chipNames[activeRows[tr].key]) || activeRows[tr].name, lines: rowLines, h: rowH, y: y, labelW: rowLabelW });
			y += rowH + 6;
		}
		var changes = d.statChanges || [];
		var captionY = null;
		if (changes.length) {
			captionY = y;
			y += CAPTION_H;
			for (var sc = 0; sc < changes.length; sc++) {
				var scLines = wrapText(ctx, statChangeText(changes[sc]), contentW - rowLabelW - TEXT_ROW_GAP, PROSE_FONT);
				var scH = 14 + measureWrappedHeight(scLines, PROSE_LINE_H);
				textRows.push({ name: statChangeLabel(changes[sc]), lines: scLines, h: scH, y: y, labelW: rowLabelW, color: statChangeColor(changes[sc]), labelColor: changes[sc].kind ? CARD_ONLY_COLOR : null });
				y += scH + 6;
			}
		} else if (d.transformation) {
			captionY = y;
			y += CAPTION_H;
		}
		var chipsChanged = !!(d.aoeShapes && d.aoeShapes.length > 0 && changedPart(d, "cast"));
		for (var sd = 0; sd < defs.length; sd++) {
			if (changedPart(d, defs[sd].key)) chipsChanged = true;
		}
		var chipTagY = null;
		if (chipsChanged && chipCount > 0) {
			chipTagY = y;
			y += TAG_ROW;
		}
		var statY = y;
		if (chipCount > 0) y += CHIP_H + STAT_ROW_GAP;
		else y += 10;

		if (d.requirements && d.requirements !== "None") y += 22;
		if (d.blindness > 0) y += 22;

		var descLines = wrapText(ctx, d.description || "", contentW, PROSE_FONT);
		var descTagY = null;
		if (changedPart(d, "description") && d.description) {
			descTagY = y;
			y += TAG_ROW;
		}
		var descY = y;
		y += DESC_TOP_OFFSET + measureWrappedHeight(descLines, PROSE_LINE_H) + 16;

		var sections = [];
		for (var i = 0; i < d.sections.length; i++) {
			var sec = d.sections[i];
			var blockLayouts = [];
			var by = y + HEADING_GAP;

			if (sec.locked) {
				var teaserLines = wrapText(ctx, sec.teaser, contentW, "italic " + PROSE_FONT);
				var teaserH = measureWrappedHeight(teaserLines, PROSE_LINE_H);
				blockLayouts.push({ type: "prose", lines: teaserLines, y: by, bottom: by + teaserH });
				by += teaserH;
			} else {
				var secBlocks = sec.blocks.filter(function (bl) { return !(bl.type === "video" && !bl.url); });
				for (var b = 0; b < secBlocks.length; b++) {
					var block = secBlocks[b];
					var joinPrev = b > 0 && secBlocks[b - 1].type === "table" && block.type === "table";
					if (b > 0 && !joinPrev) by += BLOCK_GAP;
					var top = by;
					if (block.type === "table") {
						var tableH = measureTable(block.table);
						blockLayouts.push({ type: "table", table: block.table, y: top, bottom: top + tableH, joinPrev: joinPrev });
						by = top + tableH;
					} else if (block.type === "video") {
						blockLayouts.push({ type: "video", url: block.url, y: top, bottom: top + MEDIA_H });
						by = top + MEDIA_H;
					} else {
						var lines = wrapText(ctx, block.content, contentW, PROSE_FONT);
						var linesH = measureWrappedHeight(lines, PROSE_LINE_H);
						var offset = b === 0 ? 0 : DESC_TOP_OFFSET;
						blockLayouts.push({ type: "prose", lines: lines, y: top + offset, bottom: top + offset + linesH });
						by = top + offset + linesH;
					}
				}
			}

			// The real title never draws for a locked section: it is the admin's authoring label and must not reach a viewer who hasn't met the requirement.
			var displayTitle = sec.locked ? "Hidden Section" : sec.title;
			sections.push({ title: displayTitle, locked: sec.locked, blocks: blockLayouts, y: y + HEADING_GAP });
			var lastBlock = blockLayouts.length > 0 ? blockLayouts[blockLayouts.length - 1] : null;
			var lastWasTable = !!lastBlock && (lastBlock.type === "table" || lastBlock.type === "video");
			y = by + (lastWasTable ? 24 : 16);
		}

		y += PAD;

		return {
			totalHeight: y,
			descY: descY,
			descLines: descLines,
			sections: sections,
			mediaY: mediaY,
			mediaH: d.videoUrl ? MEDIA_H : 0,
			statY: statY,
			chipCount: chipCount,
			captionY: captionY,
			chipTagY: chipTagY,
			descTagY: descTagY,
			textRows: textRows,
			contentW: contentW
		};
	}

	// maxW, when given, shrinks a typed name or value that is wider than its chip (down to 8px; longer text runs over).
	function drawStatSlot(ctx, cx, y, h, label, value, valueSize, color, maxW) {
		var vSize = valueSize || CHIP_VALUE;
		var lSize = 11;
		if (maxW) {
			vSize = fitTextSize(ctx, value, maxW - 6, vSize, 8);
			lSize = fitTextSize(ctx, label, maxW - 6, lSize, 8);
		}
		outlinedTextVCentered(ctx, value, cx, y + h * 0.4, "center", vSize, color || CC.SEAL.text);
		outlinedTextVCentered(ctx, label, cx, y + h * 0.86, "center", lSize, color || CC.SEAL.muted);
	}

	// The drain chip takes the colour of what it drains: blue for chakra, yellow for stamina.
	function drainColor(d) {
		return DRAIN_COLORS[d.drainResource] || DRAIN_COLORS.Chakra;
	}

	function strokeOutlinedPath(ctx) {
		ctx.lineJoin = "round";
		ctx.lineCap = "round";
		ctx.strokeStyle = "#000000";
		ctx.lineWidth = 3;
		ctx.stroke();
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = 1.2;
		ctx.stroke();
	}

	function drawAoEGlyph(ctx, shape, cx, cy, size) {
		var r = size / 2;
		ctx.beginPath();
		switch (shape) {
			case "Circle":
				ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
				strokeOutlinedPath(ctx);
				break;
			case "Square":
				ctx.rect(cx - r * 0.75, cy - r * 0.75, r * 1.5, r * 1.5);
				strokeOutlinedPath(ctx);
				break;
			case "Cone":
				ctx.moveTo(cx - r * 0.85, cy);
				ctx.lineTo(cx + r * 0.7, cy - r * 0.75);
				ctx.lineTo(cx + r * 0.7, cy + r * 0.75);
				ctx.closePath();
				strokeOutlinedPath(ctx);
				break;
			default:
				ctx.moveTo(cx - r * 0.85, cy);
				ctx.lineTo(cx + r * 0.35, cy);
				strokeOutlinedPath(ctx);
				ctx.beginPath();
				ctx.moveTo(cx + r * 0.9, cy);
				ctx.lineTo(cx + r * 0.25, cy - r * 0.4);
				ctx.lineTo(cx + r * 0.25, cy + r * 0.4);
				ctx.closePath();
				ctx.fillStyle = "#000000";
				ctx.fill();
				ctx.strokeStyle = "#000000";
				ctx.lineWidth = 3;
				ctx.stroke();
				ctx.fillStyle = "#ffffff";
				ctx.fill();
		}
	}

	function drawCastSlot(ctx, cx, y, h, shapes) {
		var glyphSize = shapes.length > 2 ? 13 : 17;
		var gap = 5;
		var totalW = shapes.length * glyphSize + (shapes.length - 1) * gap;
		var gx = cx - totalW / 2 + glyphSize / 2;
		var gy = y + h * 0.38;
		for (var i = 0; i < shapes.length; i++) {
			drawAoEGlyph(ctx, shapes[i], gx + i * (glyphSize + gap), gy, glyphSize);
		}
		outlinedTextVCentered(ctx, "CAST", cx, y + h * 0.85, "center", 11, CC.SEAL.muted);
	}

	function parseCellText(text) {
		var runs = CC.parseRuns(String(text || ""));
		if (runs.length === 1) return { text: runs[0].text, color: runs[0].color };
		var joined = "";
		for (var i = 0; i < runs.length; i++) joined += runs[i].text;
		return { text: joined, color: null };
	}

	function measureTable(table) {
		var hasHeaders = table.headers && table.headers.length > 0;
		return (hasHeaders ? TABLE_HEADER_H : 0) + table.rows.length * TABLE_ROW_H;
	}

	function drawTable(ctx, table, x, y, width, joinPrev) {
		var hasHeaders = table.headers && table.headers.length > 0;
		var headerH = hasHeaders ? TABLE_HEADER_H : 0;
		var totalH = headerH + table.rows.length * TABLE_ROW_H;
		var colCount = hasHeaders ? table.headers.length : 2;
		var colW = hasHeaders ? width / colCount : width * 0.5;

		ctx.strokeStyle = COLOR_DIVIDER;
		ctx.lineWidth = 1;

		if (hasHeaders) {
			ctx.fillStyle = "rgba(255,255,255,0.05)";
			ctx.fillRect(x, y, width, headerH);
			for (var c = 0; c < table.headers.length; c++) {
				var hcx = x + colW * c + colW / 2;
				outlinedTextVCentered(ctx, table.headers[c].toUpperCase(), hcx, y + headerH * 0.6, "center", 8);
			}
		}

		var curY = y + headerH;
		for (var r = 0; r < table.rows.length; r++) {
			var row = table.rows[r];
			var rowCy = curY + TABLE_ROW_H * 0.5;
			if (hasHeaders) {
				for (var c2 = 0; c2 < row.length; c2++) {
					var vcx = x + colW * c2 + colW / 2;
					var cell = parseCellText(row[c2]);
					outlinedTextVCentered(ctx, cell.text, vcx, rowCy, "center", TABLE_CELL_SIZE, cell.color);
				}
			} else {
				ctx.font = PROSE_FONT;
				ctx.textAlign = "center";
				ctx.textBaseline = "alphabetic";
				ctx.fillStyle = COLOR_MUTED;
				ctx.fillText(row[0] || "", x + colW * 0.5, rowCy + 5);
				var valueCell = parseCellText(row[1]);
				outlinedTextVCentered(ctx, valueCell.text, x + colW * 1.5, rowCy, "center", TABLE_CELL_SIZE, valueCell.color);
			}
			curY += TABLE_ROW_H;
			if (r < table.rows.length - 1) {
				// outlinedTextVCentered() above leaves strokeStyle/lineWidth at its black text-outline values, so every structural line must reassert the faint divider style.
				ctx.strokeStyle = COLOR_DIVIDER;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.moveTo(x, curY);
				ctx.lineTo(x + width, curY);
				ctx.stroke();
			}
		}

		ctx.strokeStyle = COLOR_DIVIDER;
		ctx.lineWidth = 1;
		for (var vc = 1; vc < colCount; vc++) {
			var vx = x + colW * vc;
			ctx.beginPath();
			ctx.moveTo(vx, y);
			ctx.lineTo(vx, y + totalH);
			ctx.stroke();
		}

		if (hasHeaders) {
			ctx.strokeStyle = COLOR_DIVIDER;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(x, y + headerH);
			ctx.lineTo(x + width, y + headerH);
			ctx.stroke();
		}

		ctx.strokeStyle = COLOR_DIVIDER;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.moveTo(x + 0.5, y);
		ctx.lineTo(x + 0.5, y + totalH);
		ctx.moveTo(x + width - 0.5, y);
		ctx.lineTo(x + width - 0.5, y + totalH);
		ctx.moveTo(x, y + totalH - 0.5);
		ctx.lineTo(x + width, y + totalH - 0.5);
		if (!joinPrev) {
			ctx.moveTo(x, y + 0.5);
			ctx.lineTo(x + width, y + 0.5);
		}
		ctx.stroke();
	}

	function drawProse(ctx, lines, x, y, font, color, linkRects) {
		ctx.textAlign = "left";
		ctx.textBaseline = "alphabetic";
		for (var i = 0; i < lines.length; i++) {
			var line = lines[i];
			var ly = y + i * PROSE_LINE_H;
			var cx = line.indent ? x + BULLET_INDENT : x;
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

	function drawLockedPanel(ctx, layout, lockIcon) {
		if (!lockIcon) return;
		ctx.save();
		ctx.globalAlpha = 0.85;
		ctx.drawImage(lockIcon, (W - LOCK_ICON_SIZE) / 2, layout.lockY + (LOCK_PANEL_H - LOCK_ICON_SIZE) / 2, LOCK_ICON_SIZE, LOCK_ICON_SIZE);
		ctx.restore();
	}

	function drawMediaBox(ctx, x, y, w, h) {
		ctx.fillStyle = "rgba(255,255,255,0.05)";
		ctx.strokeStyle = COLOR_DIVIDER;
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.roundRect(x, y, w, h, MEDIA_RADIUS);
		ctx.fill();
		ctx.stroke();
	}

	// Heat from the bottom edge (10 November 2026): the card's own colour glows up from the bottom and fades out in the lower half, like heat off a fire. Still, under the text.
	function mixHex(hex, toward, amount) {
		var a = /^#([0-9a-fA-F]{6})$/.exec(hex || ""), b = /^#([0-9a-fA-F]{6})$/.exec(toward);
		if (!a || !b) return hex;
		var x = parseInt(a[1], 16), y = parseInt(b[1], 16), out = 0;
		for (var shift = 16; shift >= 0; shift -= 8) {
			var cx = (x >> shift) & 255, cy = (y >> shift) & 255;
			out = (out << 8) | Math.round(cx + (cy - cx) * amount);
		}
		return "#" + ("000000" + out.toString(16)).slice(-6);
	}

	function drawHeat(ctx, W, H, accent) {
		var rise = Math.min(H * 0.55, 260);
		var hot = mixHex(accent, "#ffe2a8", 0.45);
		var g = ctx.createLinearGradient(0, H, 0, H - rise);
		g.addColorStop(0, CC.hexToRgba(hot, 0.72));
		g.addColorStop(0.18, CC.hexToRgba(accent, 0.54));
		g.addColorStop(0.5, CC.hexToRgba(accent, 0.16));
		g.addColorStop(1, CC.hexToRgba(accent, 0));
		ctx.fillStyle = g;
		ctx.fillRect(0, H - rise, W, rise);
	}

	function drawFrame(ctx, d, layout, elementIcon, rulingsIcon, lockIcon, layer) {
		var H = layout.totalHeight;
		var accent = d.accentColor || "#DDBE0D";

		var muted = darkenHex(accent, 0.45);
		var badgeAccent = darkenHex(accent, 0.75);
		if (window.setStickyFrame) window.setStickyFrame(CC.SEAL.cream, 2);

		if (layer !== "fg") {
		ctx.fillStyle = COLOR_BG;
		ctx.fillRect(0, 0, W, H);
		drawHeat(ctx, W, H, accent);

		CC.sealHeader(ctx, W, HEADER_H);
		}
		if (layer === "bg") return null;

		var titleX = PAD;
		var rulingsRect = null;
		if (!d.locked) {
			rulingsRect = { x: PAD, y: 20, w: 52, h: 66 };
			if (rulingsIcon) {
				ctx.drawImage(rulingsIcon, PAD, 20, 52, 52);
			}
			outlinedTextVCentered(ctx, "Rulings", PAD + 26, 79, "center", 7);
			titleX = PAD + 62;
		}

		var wholeKind = (d.stamp === "new" || (d.stamp === "changed" && !anyPartMarked(d, layout))) ? d.stamp : "";
		var wholeW = wholeKind ? CC.stampWidth(ctx, wholeKind, 11) + 10 : 0;
		var nameSize = fitTextSize(ctx, d.name || "Technique", W - titleX - 70 - wholeW, 22, 12);
		outlinedText(ctx, d.name || "Technique", titleX, 48, "left", nameSize);
		if (wholeKind) {
			ctx.font = nameSize + "px PixelUI, sans-serif";
			CC.stampTag(ctx, wholeKind, titleX + ctx.measureText(d.name || "Technique").width + 10, 17, 11);
		}
		if (d.nameEnglish) {
			ctx.strokeStyle = COLOR_DIVIDER;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(titleX, 46);
			ctx.lineTo(W - 70, 46);
			ctx.stroke();
			outlinedText(ctx, d.nameEnglish, titleX, 74, "left", 11);
		}

		var ebx = ELEMENT_BADGE_X, eby = ELEMENT_BADGE_Y, ebr = 24;
		if (elementIcon) {
			ctx.drawImage(elementIcon, ebx - 26, eby - 26, 52, 52);
		} else if (d.elementAbbrev) {
			ctx.beginPath();
			ctx.arc(ebx, eby, ebr, 0, Math.PI * 2);
			ctx.fillStyle = "rgba(0,0,0,0.5)";
			ctx.fill();
			ctx.strokeStyle = badgeAccent;
			ctx.lineWidth = 1.5;
			ctx.stroke();
			outlinedTextVCentered(ctx, d.elementAbbrev, ebx, eby, "center", 12);
		}

		if (d.rank) {
			// The rank is a small seal-tag stamp like the kit's .rank: the card's colour, a cream line, a black edge, and a flat letter centred by its real ink (a capital in this font is 7 pixels tall, so its middle is 3.5 above the baseline).
			var rkx = W - 40, rky = 66, rks = 22;
			var rx = Math.round(rkx - rks / 2), ry = Math.round(rky - rks / 2);
			ctx.fillStyle = "#000000";
			ctx.fillRect(rx - 1, ry - 1, rks + 2, rks + 2);
			ctx.fillStyle = CC.SEAL.cream;
			ctx.fillRect(rx, ry, rks, rks);
			ctx.fillStyle = accent;
			ctx.fillRect(rx + 1, ry + 1, rks - 2, rks - 2);
			var rm = /^#([0-9a-fA-F]{6})$/.exec(accent), rlum = 0;
			if (rm) { var rn = parseInt(rm[1], 16); rlum = 0.299 * (rn >> 16) + 0.587 * ((rn >> 8) & 255) + 0.114 * (rn & 255); }
			ctx.save();
			ctx.font = "700 11px PixelUI, sans-serif";
			ctx.textAlign = "center";
			ctx.textBaseline = "alphabetic";
			ctx.fillStyle = rlum > 150 ? CC.SEAL.pen : "#f4efe0";
			ctx.fillText(d.rank, rkx, Math.round(rky + 3.5));
			ctx.restore();
		}

		CC.sealRing(ctx, W, H, accent);

		if (layout.mediaY != null) drawMediaBox(ctx, PAD, layout.mediaY, layout.contentW, layout.mediaH);

		if (d.locked) {
			drawLockedPanel(ctx, layout, lockIcon);
			return { castRect: null, sealsRect: null, drainRect: null, drainDraws: [], drainColor: "#6aa8ff", rulingsRect: null, linkRects: [], glowDraws: [] };
		}

		for (var q = 0; q < layout.textRows.length; q++) {
			var row = layout.textRows[q];
			ctx.strokeStyle = COLOR_DIVIDER;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(PAD, row.y + row.h + 1);
			ctx.lineTo(W - PAD, row.y + row.h + 1);
			ctx.moveTo(PAD + row.labelW, row.y + 4);
			ctx.lineTo(PAD + row.labelW, row.y + row.h - 4);
			ctx.stroke();
			outlinedTextVCentered(ctx, row.name, PAD + row.labelW / 2, row.y + row.h / 2, "center", 10, row.labelColor || undefined);
			drawProse(ctx, row.lines, PAD + row.labelW + TEXT_ROW_GAP, row.y + 7 + 13, PROSE_FONT, row.color || COLOR_PROSE, null);
		}
		if (layout.captionY != null) {
			var caption = d.transformation ? "WHILE ACTIVE  -  USE AGAIN TO END" : "STAT CHANGES";
			outlinedText(ctx, caption, PAD, layout.captionY + 14, "left", 9, CC.SEAL.muted);
		}

		var y = layout.statY;
		var hasCast = d.aoeShapes && d.aoeShapes.length > 0;
		var defs = visibleDefs(d);
		var chipCount = layout.chipCount;
		var drainRect = null, drainDraws = [];
		var chipW = layout.contentW / Math.max(chipCount, 1);
		for (var i = 0; i < defs.length; i++) {
			var def = defs[i];
			var slotCx = PAD + chipW * i + chipW / 2;
			var chipColor = def.key === "drain" ? drainColor(d) : null;
			var chipText = chipLabel(d, def);
			drawStatSlot(ctx, slotCx, y, CHIP_H, chipText, chipValue(d, def), null, chipColor, chipW);
			if (layout.chipTagY != null && changedPart(d, def.key)) CC.stampTag(ctx, "changed", slotCx - CC.stampWidth(ctx, "changed", 9) / 2, layout.chipTagY + 2, 9);
			if (def.key === "drain" && d.canDrain) {
				drainRect = { x: PAD + chipW * i, y: y, w: chipW, h: CHIP_H };
				(function (cx2, y2, lab, val, col) { drainDraws.push(function (c) { drawStatSlot(c, cx2, y2, CHIP_H, lab, val, null, col, chipW); }); })(slotCx, y, chipText, chipValue(d, def), chipColor);
			}
		}
		var castRect = null;
		if (hasCast) {
			var castCx = PAD + chipW * defs.length + chipW / 2;
			castRect = { x: PAD + chipW * defs.length, y: y, w: chipW, h: CHIP_H };
			drawCastSlot(ctx, castCx, y, CHIP_H, d.aoeShapes);
			if (layout.chipTagY != null && changedPart(d, "cast")) CC.stampTag(ctx, "changed", castCx - CC.stampWidth(ctx, "changed", 9) / 2, layout.chipTagY + 2, 9);
		}
		// The seals chip glows and can be clicked; it may be hidden, so it is found by its key.
		var sealsAt = -1;
		for (var si = 0; si < defs.length; si++) if (defs[si].key === "handseals") sealsAt = si;
		var sealsRect = null;
		if (sealsAt >= 0 && parseInt(d.handseals, 10) > 0) {
			sealsRect = { x: PAD + chipW * sealsAt, y: y, w: chipW, h: CHIP_H };
		}
		// chipY, not y: y keeps moving down the card after the stat row, and these run later.
		var chipY = y;
		var glowDraws = [];
		if (sealsRect) {
			var sealsDef = defs[sealsAt];
			var sealsCx = PAD + chipW * sealsAt + chipW / 2;
			glowDraws.push(function (c) { drawStatSlot(c, sealsCx, chipY, CHIP_H, chipLabel(d, sealsDef), chipValue(d, sealsDef), null, null, chipW); });
		}
		if (castRect) glowDraws.push(function (c) { drawCastSlot(c, castCx, chipY, CHIP_H, d.aoeShapes); });
		ctx.strokeStyle = COLOR_DIVIDER;
		ctx.lineWidth = 1;
		for (var d2 = 1; d2 < chipCount; d2++) {
			var dx = PAD + chipW * d2;
			ctx.beginPath();
			ctx.moveTo(dx, y + 4);
			ctx.lineTo(dx, y + CHIP_H - 4);
			ctx.stroke();
		}
		y += chipCount > 0 ? CHIP_H + STAT_ROW_GAP : 10;

		if (d.requirements && d.requirements !== "None") {
			outlinedText(ctx, "Requires: " + d.requirements, PAD, y + 14, "left", 9);
			if (changedPart(d, "requirements")) {
				ctx.font = "11px PixelUI, sans-serif";
				CC.stampTag(ctx, "changed", PAD + ctx.measureText("Requires: " + d.requirements).width + 10, y - 4, 9);
			}
			y += 22;
		}
		if (d.blindness > 0) {
			outlinedText(ctx, "Costs " + d.blindness + " blindness charge" + (d.blindness === 1 ? "" : "s") + (d.blindnessEye ? " (" + d.blindnessEye.toLowerCase() + " eye)" : ""), PAD, y + 14, "left", 9);
			if (changedPart(d, "blindness")) {
				ctx.font = "11px PixelUI, sans-serif";
				var blindText = "Costs " + d.blindness + " blindness charge" + (d.blindness === 1 ? "" : "s") + (d.blindnessEye ? " (" + d.blindnessEye.toLowerCase() + " eye)" : "");
				CC.stampTag(ctx, "changed", PAD + ctx.measureText(blindText).width + 10, y - 4, 9);
			}
			y += 22;
		}

		var linkRects = [];
		drawProse(ctx, layout.descLines, PAD, layout.descY + DESC_TOP_OFFSET, PROSE_FONT, COLOR_PROSE, linkRects);
		if (layout.descTagY != null) {
			var descTagW = CC.stampTag(ctx, "changed", PAD, layout.descTagY + 2, 9);
			CC.outlinedTextVCentered(ctx, "description", PAD + descTagW + 6, layout.descTagY + 9, "left", 11, CC.SEAL.muted);
		}

		for (var s = 0; s < layout.sections.length; s++) {
			var sec = layout.sections[s];
			var secTagW = CC.paperTag(ctx, sec.title, PAD, sec.y - HEADING_GAP - 4, W - PAD);
			if (!sec.locked && changedPart(d, "section:" + sec.title)) CC.stampTag(ctx, "changed", PAD + secTagW + 10, sec.y - HEADING_GAP - 11, 9);
			for (var b = 0; b < sec.blocks.length; b++) {
				var block = sec.blocks[b];
				if (block.type === "table") {
					drawTable(ctx, block.table, PAD, block.y, layout.contentW, block.joinPrev);
				} else if (block.type === "video") {
					drawMediaBox(ctx, PAD, block.y, layout.contentW, MEDIA_H);
				} else {
					var font = sec.locked ? "italic " + PROSE_FONT : PROSE_FONT;
					var color = sec.locked ? COLOR_MUTED : COLOR_PROSE;
					drawProse(ctx, block.lines, PAD, block.y, font, color, linkRects);
				}
			}
		}

		return { castRect: castRect, sealsRect: sealsRect, drainRect: drainRect, drainDraws: drainDraws, drainColor: drainColor(d), rulingsRect: rulingsRect, linkRects: linkRects, glowDraws: glowDraws };
	}

	function drawChipGlow(ctx, glowDraws, t, accent) {
		if (!glowDraws.length) return;
		var pulse = 0.5 + 0.5 * Math.sin(t / 650);
		ctx.save();
		ctx.shadowColor = hexToRgba(accent, 0.6 + 0.4 * pulse);
		ctx.shadowBlur = 4 + 8 * pulse;
		for (var i = 0; i < glowDraws.length; i++) glowDraws[i](ctx);
		ctx.restore();
	}

	// Same normalization as SlugifyDatabookName() (UI/Databook.dm); it has to match exactly, since that is what a databook page was filed under.
	function slugifyDatabookName(text) {
		return String(text || "").toLowerCase().replace(/ /g, "_").replace(/-/g, "_").replace(/'/g, "");
	}

	var currentToken = 0;
	var currentVideoEl = null;
	var currentVideoSrc = null;

	var VOLUME_KEY = "techniqueVideoVolume";
	var volumeState = { level: 0.5, muted: false };
	var volumeViews = [];
	try {
		var savedVolume = JSON.parse(localStorage.getItem(VOLUME_KEY));
		if (savedVolume && savedVolume.level >= 0 && savedVolume.level <= 1) volumeState = { level: savedVolume.level, muted: !!savedVolume.muted };
	} catch (e) {}

	function ensureVolumeStyle() {
		if (document.getElementById("tvol-style")) return;
		var style = document.createElement("style");
		style.id = "tvol-style";
		style.textContent = ".tvol{opacity:0;transition:opacity .15s}.tvwrap:hover .tvol,.tvol:focus-within{opacity:1}" +
			".tvol input{width:84px;height:14px;margin:0;accent-color:#e6c208;cursor:pointer}" +
			".tvol button{display:flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;background:none;color:#fff;cursor:pointer}";
		document.head.appendChild(style);
	}

	function volumeIcon(level, muted) {
		var waves = "";
		if (muted || level === 0) waves = "<path d='M16 9l5 6M21 9l-5 6'/>";
		else {
			waves = "<path d='M15.5 8.5a5 5 0 0 1 0 7'/>";
			if (level > 0.5) waves += "<path d='M18 6a9 9 0 0 1 0 12'/>";
		}
		return "<svg width='18' height='18' viewBox='0 0 24 24' fill='currentColor' stroke='currentColor' stroke-width='2' stroke-linecap='round'><path stroke='none' d='M3 9v6h4l5 4V5L7 9H3z'/>" + waves.replace(/<path /g, "<path fill='none' ") + "</svg>";
	}

	function refreshVolume() {
		volumeViews = volumeViews.filter(function (v) { return v.video.isConnected; });
		volumeViews.forEach(function (v) { v.update(); });
		try { localStorage.setItem(VOLUME_KEY, JSON.stringify(volumeState)); } catch (e) {}
	}

	function volumeControl(video) {
		ensureVolumeStyle();
		var bar = document.createElement("div");
		bar.className = "tvol";
		bar.style.cssText = "position:absolute;right:8px;bottom:8px;display:flex;align-items:center;gap:4px;padding:3px 10px 3px 4px;border-radius:14px;background:rgba(0,0,0,0.6)";
		var button = document.createElement("button");
		button.type = "button";
		button.title = "Mute";
		var slider = document.createElement("input");
		slider.type = "range";
		slider.min = 0;
		slider.max = 100;
		slider.step = 1;
		slider.title = "Volume";
		var view = {
			video: video,
			update: function () {
				var silent = volumeState.muted || volumeState.level === 0;
				video.volume = volumeState.level * volumeState.level;
				video.muted = silent;
				slider.value = Math.round(volumeState.level * 100);
				button.innerHTML = volumeIcon(volumeState.level, silent);
			}
		};
		button.onclick = function () {
			if (volumeState.level === 0) { volumeState.level = 0.5; volumeState.muted = false; }
			else volumeState.muted = !volumeState.muted;
			refreshVolume();
		};
		slider.oninput = function () {
			volumeState.level = slider.value / 100;
			volumeState.muted = false;
			refreshVolume();
		};
		bar.appendChild(button);
		bar.appendChild(slider);
		volumeViews.push(view);
		view.update();
		return bar;
	}

	function newVideoElement(src, autoplay) {
		var box = document.createElement("div");
		box.className = "tvwrap";
		box.style.position = "absolute";
		box.style.overflow = "hidden";
		box.style.borderRadius = MEDIA_RADIUS + "px";
		var video = document.createElement("video");
		video.src = src;
		video.autoplay = !!autoplay;
		video.preload = autoplay ? "auto" : "metadata";
		video.loop = true;
		video.style.cssText = "display:block;width:100%;height:100%;object-fit:cover;cursor:pointer";
		video.onclick = function () {
			if (video.paused) video.play(); else video.pause();
		};
		box.appendChild(video);
		box.appendChild(volumeControl(video));
		return box;
	}

	var sectionVideoEls = [];
	function placeSectionVideos(canvas, layout) {
		var wanted = [];
		for (var s = 0; s < layout.sections.length; s++) {
			for (var b = 0; b < layout.sections[s].blocks.length; b++) {
				if (layout.sections[s].blocks[b].type === "video") wanted.push(layout.sections[s].blocks[b]);
			}
		}
		var container = canvas.parentNode;
		if (wanted.length && window.getComputedStyle(container).position === "static") container.style.position = "relative";
		for (var i = 0; i < wanted.length; i++) {
			var rec = sectionVideoEls[i];
			if (!rec || rec.src !== wanted[i].url) {
				if (rec) rec.el.remove();
				rec = { el: newVideoElement(wanted[i].url, false), src: wanted[i].url };
				container.appendChild(rec.el);
				sectionVideoEls[i] = rec;
			}
			rec.el.style.left = (canvas.offsetLeft + PAD) + "px";
			rec.el.style.top = (canvas.offsetTop + wanted[i].y) + "px";
			rec.el.style.width = layout.contentW + "px";
			rec.el.style.height = MEDIA_H + "px";
		}
		while (sectionVideoEls.length > wanted.length) sectionVideoEls.pop().el.remove();
	}

	function rnd(i, k) {
		var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
		return x - Math.floor(x);
	}

	function motes(o) {
		return function (ctx, w, h, t, c) {
			for (var i = 0; i < o.count; i++) {
				var p = ((t / (o.period * (0.7 + rnd(i, 2) * 0.6))) + rnd(i, 1)) % 1;
				var along = (o.dir > 0 ? p : 1 - p) * 1.2 - 0.1;
				var x, y;
				if (o.axis === "x") {
					x = w * along;
					y = h * rnd(i, 3) + Math.sin(t / 600 + i) * o.sway;
				} else {
					x = w * rnd(i, 3) + Math.sin(t / 700 + i * 1.7) * o.sway;
					y = h * along;
				}
				var s = o.size[0] + rnd(i, 4) * (o.size[1] - o.size[0]);
				ctx.fillStyle = CC.hexToRgba(c, Math.sin(p * Math.PI) * o.alpha);
				if (o.shape === "square") {
					ctx.fillRect(x, y, s, s);
				} else if (o.shape === "leaf") {
					ctx.save();
					ctx.translate(x, y);
					ctx.rotate(t / 500 + i);
					ctx.beginPath();
					ctx.ellipse(0, 0, s * 1.8, s * 0.9, 0, 0, Math.PI * 2);
					ctx.fill();
					ctx.restore();
				} else {
					ctx.beginPath();
					ctx.arc(x, y, s, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			if (o.floor) {
				var g = ctx.createLinearGradient(0, h, 0, h - 110);
				g.addColorStop(0, CC.hexToRgba(c, o.floor * (0.75 + 0.25 * Math.sin(t / 380))));
				g.addColorStop(1, CC.hexToRgba(c, 0));
				ctx.fillStyle = g;
				ctx.fillRect(0, h - 110, w, 110);
			}
		};
	}

	var ELEMENT_EFFECTS = {
		Mokuton: { draw: motes({ count: 16, period: 4200, dir: 1, sway: 24, size: [2, 3.6], alpha: 0.75, shape: "leaf" }), color: "#7DC46A" }
	};

	function drawElementEffect(ctx, w, h, t, element, accent) {
		if (window.TechniqueEffects && window.TechniqueEffects.hasOwn(element)) return;
		var fx = ELEMENT_EFFECTS[element];
		if (!fx) {
			CC.drawChakraPulse(ctx, w, h, t, accent, ELEMENT_BADGE_X, ELEMENT_BADGE_Y);
			return;
		}
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, w, h);
		ctx.clip();
		ctx.globalCompositeOperation = fx.blend || "screen";
		fx.draw(ctx, w, h, t, fx.color || accent, ELEMENT_BADGE_X, ELEMENT_BADGE_Y);
		ctx.restore();
	}

	function effectTier(rank) {
		var r = String(rank || "").charAt(0).toUpperCase();
		return r === "S" ? "S" : r === "A" ? "A" : null;
	}

	function animateCardCancelable(canvas, ctx, w, h, dpr, draw, token, element, accent, rank, allowTilt) {
		var tier = effectTier(rank);
		var fx = tier && window.TechniqueEffects ? window.TechniqueEffects.forCard(canvas, rank, element, accent, w, h, dpr, allowTilt) : null;
		function layerCanvas() {
			var c = document.createElement("canvas");
			c.width = w * dpr;
			c.height = h * dpr;
			var x = c.getContext("2d");
			x.scale(dpr, dpr);
			x.imageSmoothingEnabled = false;
			return { canvas: c, ctx: x };
		}
		var staticCanvas, bgCanvas, fgCanvas, bothCanvas, drawn;
		if (tier) {
			var bg = layerCanvas(), fg = layerCanvas(), both = layerCanvas();
			draw(bg.ctx, "bg");
			drawn = draw(fg.ctx, "fg");
			both.ctx.setTransform(1, 0, 0, 1, 0, 0);
			both.ctx.drawImage(bg.canvas, 0, 0);
			both.ctx.drawImage(fg.canvas, 0, 0);
			bgCanvas = bg.canvas;
			fgCanvas = fg.canvas;
			bothCanvas = both.canvas;
		} else {
			var st = layerCanvas();
			staticCanvas = st.canvas;
			drawn = draw(st.ctx);
		}
		var glowDraws = (drawn && drawn.glowDraws) || [];

		function paint(t) {
			t = t || 0;
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			ctx.drawImage(tier ? bgCanvas : staticCanvas, 0, 0);
			ctx.restore();
			if (tier) {
				if (tier === "A") drawElementEffect(ctx, w, h, t, element, accent);
				if (fx) fx.draw(ctx, t, bothCanvas, false);
				ctx.save();
				ctx.setTransform(1, 0, 0, 1, 0, 0);
				ctx.drawImage(fgCanvas, 0, 0);
				ctx.restore();
				if (fx) fx.draw(ctx, t, bothCanvas, true);
			}
			drawChipGlow(ctx, glowDraws, t, accent);
			if (drawn && drawn.drainDraws && drawn.drainDraws.length) drawChipGlow(ctx, drawn.drainDraws, t, drawn.drainColor);
		}

		if (tier || glowDraws.length || (drawn && drawn.drainDraws && drawn.drainDraws.length)) {
			(function loop(t) {
				if (token !== currentToken) return;
				paint(t);
				requestAnimationFrame(loop);
			})(0);
		} else {
			paint(0);
		}
	}

	function setupScrollbar() {
		var track = document.getElementById("sb");
		var thumb = document.getElementById("sbt");
		if (!track || !thumb || track.getAttribute("data-ready")) return;
		track.setAttribute("data-ready", "1");
		var el = document.scrollingElement || document.documentElement;
		var drag = null;
		function update() {
			var viewH = window.innerHeight, fullH = el.scrollHeight;
			if (fullH <= viewH + 1) { track.style.display = "none"; return; }
			track.style.display = "block";
			var trackH = track.clientHeight;
			var h = Math.max(28, trackH * viewH / fullH);
			thumb.style.height = h + "px";
			thumb.style.top = ((trackH - h) * el.scrollTop / (fullH - viewH)) + "px";
		}
		window.addEventListener("scroll", update);
		window.addEventListener("resize", update);
		setInterval(update, 250);
		thumb.addEventListener("mousedown", function (e) {
			drag = { y: e.clientY, top: el.scrollTop };
			e.preventDefault();
		});
		document.addEventListener("mousemove", function (e) {
			if (!drag) return;
			var viewH = window.innerHeight, fullH = el.scrollHeight;
			var room = Math.max(1, track.clientHeight - thumb.offsetHeight);
			el.scrollTop = drag.top + (e.clientY - drag.y) * (fullH - viewH) / room;
		});
		document.addEventListener("mouseup", function () { drag = null; });
		window.borderlessNoDrag = function (e) { return e.target === thumb || drag !== null; };
		update();
	}

	function render() {
		setupScrollbar();
		var canvas = document.getElementById("card");
		var dpr = window.devicePixelRatio || 1;
		var d = window.DATA;
		var myToken = ++currentToken;

		Promise.all([
			document.fonts.load("16px PixelUI"),
			loadImage(d.elementIconUrl),
			loadImage(d.rulingsIconUrl),
			loadImage(d.lockIconUrl)
		]).then(function (results) {
			if (myToken !== currentToken) return;

			var elementIcon = results[1];
			var rulingsIcon = results[2];
			var lockIcon = results[3];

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

			if (window.borderlessResize && window.WINDOW_H) {
				var screenH = (window.screen && window.screen.availHeight) || 100000;
				var targetW = Math.ceil(W * dpr);
				var targetH = Math.min(Math.round(Math.min(H, window.WINDOW_H) * dpr), Math.max(400, Math.floor(screenH * dpr * 0.9)));
				var resizeKey = targetW + "x" + targetH;
				if (resizeKey !== lastResizeKey) {
					lastResizeKey = resizeKey;
					window.borderlessResize(targetW, targetH);
				}
			}

			var hitRects = null;
			var hasVideo = !!d.videoUrl || (d.sections || []).some(function (s) {
				return !s.locked && (s.blocks || []).some(function (b) { return b.type === "video" && b.url; });
			});
			animateCardCancelable(canvas, ctx, W, H, dpr, function (staticCtx, layer) {
				var r = drawFrame(staticCtx, d, layout, elementIcon, rulingsIcon, lockIcon, layer);
				if (layer !== "bg") hitRects = r;
				return r;
			}, myToken, d.element, d.accentColor || "#DDBE0D", d.rank, !hasVideo);

			if (layout.mediaY != null && d.videoUrl) {
				if (currentVideoEl && currentVideoSrc === d.videoUrl) {
					currentVideoEl.style.left = (canvas.offsetLeft + PAD) + "px";
					currentVideoEl.style.top = (canvas.offsetTop + layout.mediaY) + "px";
					currentVideoEl.style.width = layout.contentW + "px";
					currentVideoEl.style.height = layout.mediaH + "px";
				} else {
					if (currentVideoEl) { currentVideoEl.remove(); currentVideoEl = null; }
					// Autoplay + unmuted: Chromium commonly blocks this combination, and with native controls off, a click toggling play/pause is the only way to start it.
					var container = canvas.parentNode;
					var containerStyle = window.getComputedStyle(container);
					if (containerStyle.position === "static") container.style.position = "relative";

					var video = newVideoElement(d.videoUrl, true);
					video.style.left = (canvas.offsetLeft + PAD) + "px";
					video.style.top = (canvas.offsetTop + layout.mediaY) + "px";
					video.style.width = layout.contentW + "px";
					video.style.height = layout.mediaH + "px";
					container.appendChild(video);
					currentVideoEl = video;
					currentVideoSrc = d.videoUrl;
				}
			} else if (currentVideoEl) {
				currentVideoEl.remove();
				currentVideoEl = null;
				currentVideoSrc = null;
			}
			placeSectionVideos(canvas, layout);

			function hitLink(x, y) {
				for (var i = 0; i < hitRects.linkRects.length; i++) {
					if (hitTest(hitRects.linkRects[i], x, y)) return hitRects.linkRects[i];
				}
				return null;
			}

			canvas.onclick = function (e) {
				var r = canvas.getBoundingClientRect();
				var x = e.clientX - r.left, y = e.clientY - r.top;
				var link = hitLink(x, y);
				if (hitRects.castRect && hitTest(hitRects.castRect, x, y)) {
					window.location.href = "?src=" + d.ref + ";draw_aoe=1";
				} else if (hitRects.sealsRect && hitTest(hitRects.sealsRect, x, y)) {
					window.location.href = "?src=" + d.ref + ";perform_handseals=1";
				} else if (hitRects.drainRect && hitTest(hitRects.drainRect, x, y)) {
					window.location.href = "?src=" + d.ref + ";drain_technique=1";
				} else if (hitRects.rulingsRect && hitTest(hitRects.rulingsRect, x, y)) {
					window.location.href = "?src=" + d.ref + ";view_rulings=1";
				} else if (link) {
					var prefix = link.linkKind === "technique" ? "?technique_" : link.linkKind === "perk" ? "?perk_" : "?databook_";
					// encodeURIComponent: a name can hold a # (which would cut the link), a %, a +, an & or a ?; the server decodes it (HrefDecode() in UI/Databook.dm).
					window.location.href = prefix + encodeURIComponent(slugifyDatabookName(link.link));
				}
			};
			canvas.onmousemove = function (e) {
				var r = canvas.getBoundingClientRect();
				var x = e.clientX - r.left, y = e.clientY - r.top;
				var over = (hitRects.castRect && hitTest(hitRects.castRect, x, y)) ||
					(hitRects.sealsRect && hitTest(hitRects.sealsRect, x, y)) ||
					(hitRects.drainRect && hitTest(hitRects.drainRect, x, y)) ||
					(hitRects.rulingsRect && hitTest(hitRects.rulingsRect, x, y)) ||
					hitLink(x, y);
				canvas.style.cursor = over ? "pointer" : "default";
			};
		});
	}

	function hitTest(rect, x, y) {
		return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
	}

	window.renderTechniqueCard = render;
})();
