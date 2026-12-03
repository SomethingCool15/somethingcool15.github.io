// Bridge between the portfolio and Your Ninja Chapter's own card scripts (js/, copied unchanged from the game).
// The game sends a card its data once, as window.DATA, then calls the card's render function.
// Here the parent page can send new data at any time (the live builder), and the page reports its size back.
(function () {
	var RENDER = window.CARD_RENDER;           // "renderTechniqueCard" | "renderPerkCard" | "renderCard"
	function rerender() { try { window[RENDER](); } catch (e) { console.error(e); } }

	window.addEventListener("message", function (e) {
		if (e.origin !== location.origin || !e.data || e.data.type !== "card:data") return;
		window.DATA = e.data.data;
		if (e.data.urls) for (var k in e.data.urls) window[k] = e.data.urls[k];
		rerender();
	});

	// Report the card's real size, so the iframe can be exactly as tall as the card.
	var last = "";
	function report() {
		var c = document.getElementById("card");
		if (c) {
			// the body's own height is the card's (plus the Shinobi card's tilt margin); the document's would never shrink below the frame
			var h = Math.ceil(document.body.getBoundingClientRect().height);
			var size = c.offsetWidth + "x" + h;
			if (size !== last) { last = size; parent.postMessage({ type: "card:size", id: window.name, w: c.offsetWidth, h: h }, location.origin); }
		}
		requestAnimationFrame(report);
	}
	requestAnimationFrame(report);

	// In the game a click on a link, Cast, Seals, Drain or Rulings goes to the server (window.location = "?src=...").
	// There is no server here, so the click is caught first and the card says what it would do.
	var toastEl, toastTimer;
	function toast(text) {
		if (!toastEl) {
			toastEl = document.createElement("div");
			toastEl.style.cssText = "position:fixed;left:50%;bottom:10px;transform:translateX(-50%);max-width:90%;box-sizing:border-box;padding:6px 10px;border:1px solid #d8cdb0;background:rgba(0,0,0,0.85);color:#e9e4d4;font:12px/1.3 PixelUI,monospace;text-align:center;pointer-events:none;z-index:2147483000;";
			document.body.appendChild(toastEl);
		}
		toastEl.textContent = text; toastEl.style.display = "block";
		clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.style.display = "none"; }, 2600);
	}
	window.addEventListener("click", function (e) {
		var c = document.getElementById("card");
		if (e.target !== c) return;
		e.stopImmediatePropagation();
		if (c.style.cursor === "pointer") toast("In game, this opens the linked page, casts the area or performs the seals.");
	}, true);
})();
