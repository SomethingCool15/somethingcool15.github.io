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
	// The game opens a card after a click, so its unmuted autoplay is allowed there. On a web page a browser
	// blocks unmuted autoplay until the visitor interacts, and the game hides the native controls, so nothing
	// says the clip can play. Each clip gets a play button that shows whenever it is paused.
	function addPlayButton(box, video) {
		if (box.querySelector(".tplay")) return;
		var accent = (window.DATA && window.DATA.accentColor) || "#DDBE0D";
		var btn = document.createElement("button");
		btn.type = "button";
		btn.className = "tplay";
		btn.setAttribute("aria-label", "Play the technique clip");
		btn.innerHTML = "<svg width='26' height='26' viewBox='0 0 24 24' aria-hidden='true'><path d='M8 5.5v13l11-6.5z' fill='#fff'/></svg>";
		btn.style.cssText = "position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;" +
			"border:2px solid " + accent + ";background:rgba(10,10,12,0.62);display:grid;place-items:center;padding:0 0 0 4px;cursor:pointer;" +
			"box-shadow:0 0 0 6px rgba(0,0,0,0.25),0 0 22px " + accent + "88;transition:transform .15s ease,background .15s ease;z-index:2";
		btn.onmouseenter = function () { btn.style.transform = "scale(1.08)"; btn.style.background = "rgba(10,10,12,0.8)"; };
		btn.onmouseleave = function () { btn.style.transform = ""; btn.style.background = "rgba(10,10,12,0.62)"; };
		btn.onclick = function (e) { e.stopPropagation(); var p = video.play(); if (p && p.catch) p.catch(function () {}); };
		function sync() { btn.style.display = video.paused ? "grid" : "none"; }
		video.addEventListener("play", sync);
		video.addEventListener("playing", sync);
		video.addEventListener("pause", sync);
		box.appendChild(btn);
		sync();
		// try what the game does (autoplay with sound); if the browser refuses, the button stays
		var p = video.play();
		if (p && p.catch) p.catch(sync);
	}
	new MutationObserver(function () {
		var boxes = document.querySelectorAll(".tvwrap");
		for (var i = 0; i < boxes.length; i++) {
			var v = boxes[i].querySelector("video");
			if (v) addPlayButton(boxes[i], v);
		}
	}).observe(document.body, { childList: true, subtree: true });

	window.addEventListener("click", function (e) {
		var c = document.getElementById("card");
		if (e.target !== c) return;
		e.stopImmediatePropagation();
		if (c.style.cursor === "pointer") toast("In game, this opens the linked page, casts the area or performs the seals.");
	}, true);
})();
