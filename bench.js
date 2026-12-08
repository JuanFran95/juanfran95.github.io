// The laptop on the bench: types out a little Python script,
// then draws a SANS-style scattering curve point by point, and loops.
{
  const SVG = "http://www.w3.org/2000/svg";
  const codeBox = document.getElementById("code");
  const plotBox = document.getElementById("plot");

  if (codeBox && plotBox) {
    // Colours for the code (like a dark VS Code theme)
    const C = { kw: "#c792ea", fn: "#82aaff", str: "#9fd07a", txt: "#d6d6d6", num: "#5c6370" };

    // Each line is a list of [text, colour] pieces
    const lines = [
      [["import", C.kw], [" numpy ", C.txt], ["as", C.kw], [" np", C.txt]],
      [["import", C.kw], [" matplotlib.pyplot ", C.txt], ["as", C.kw], [" plt", C.txt]],
      [],
      [["q, I = np.", C.txt], ["loadtxt", C.fn], ["(", C.txt], ["\"silk.dat\"", C.str], [").T", C.txt]],
      [],
      [["plt.", C.txt], ["loglog", C.fn], ["(q, I, ", C.txt], ["\"o\"", C.str], [")", C.txt]],
      [["plt.", C.txt], ["xlabel", C.fn], ["(", C.txt], ["\"q (1/Å)\"", C.str], [")", C.txt]],
      [["plt.", C.txt], ["ylabel", C.fn], ["(", C.txt], ["\"I(q)\"", C.str], [")", C.txt]],
      [["plt.", C.txt], ["show", C.fn], ["()", C.txt]],
    ];

    const X0 = 447, Y0 = 141, LH = 12;   // where the code starts, line height

    // Draw one line, showing only the first `n` characters
    function drawLine(i, n) {
      const t = document.createElementNS(SVG, "text");
      t.setAttribute("x", X0);
      t.setAttribute("y", Y0 + i * LH);
      let left = n;
      for (const [text, colour] of lines[i]) {
        if (left <= 0) break;
        const span = document.createElementNS(SVG, "tspan");
        span.setAttribute("fill", colour);
        span.textContent = text.slice(0, left);
        t.appendChild(span);
        left -= text.length;
      }
      return t;
    }

    function lineNumber(i) {
      const t = document.createElementNS(SVG, "text");
      t.setAttribute("x", 437);
      t.setAttribute("y", Y0 + i * LH);
      t.setAttribute("fill", C.num);
      t.textContent = i + 1;
      return t;
    }

    // A made-up scattering curve: flat at low q, falling steeply at high q
    function makeData() {
      const pts = [];
      for (let k = 0; k < 34; k++) {
        const q = Math.pow(10, -2.3 + k * (1.8 / 33));
        const Rg = 40;
        let I = 1 / Math.pow(1 + (q * Rg) * (q * Rg) / 3, 2) + 2e-4;
        I *= 1 + (Math.random() - 0.5) * (0.08 + k * 0.01);
        pts.push([q, I]);
      }
      return pts;
    }

    // Turn q and I into positions inside the little plot
    function toXY([q, I]) {
      const x = 612 + (Math.log10(q) + 2.3) / 1.8 * 104;
      const y = 258 - (Math.log10(I) + 3.9) / 4.0 * 104;
      return [x, y];
    }

    // waits, and holds still while the laptop is paused
    const wait = async ms => {
      await new Promise(r => setTimeout(r, ms));
      while (window.laptopPaused) await new Promise(r => setTimeout(r, 100));
    };
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    async function run() {
      while (true) {
        codeBox.textContent = "";
        plotBox.textContent = "";

        // type the code
        for (let i = 0; i < lines.length; i++) {
          codeBox.appendChild(lineNumber(i));
          const len = lines[i].reduce((s, [t]) => s + t.length, 0);
          let node = drawLine(i, 0);
          codeBox.appendChild(node);
          for (let n = 1; n <= len; n++) {
            const next = drawLine(i, n);
            codeBox.replaceChild(next, node);
            node = next;
            if (!still) await wait(45);
          }
          if (!still) await wait(250);
        }

        // draw the plot point by point
        for (const p of makeData()) {
          const [x, y] = toXY(p);
          const dot = document.createElementNS(SVG, "circle");
          dot.setAttribute("cx", x.toFixed(1));
          dot.setAttribute("cy", y.toFixed(1));
          dot.setAttribute("r", "1.8");
          dot.setAttribute("fill", "#6c9a4a");
          plotBox.appendChild(dot);
          if (!still) await wait(70);
        }

        if (still) return;          // reduced motion: show it once and stop
        await wait(5000);           // admire the plot, then start over
      }
    }

    run();
  }
}


// ---- Clicks on the bench ----
{
  const svg = document.querySelector(".bench svg");

  // Run a function on click, and on Enter or Space for keyboard users
  function onPress(id, fn) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("click", fn);
    el.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
    });
  }

  // Restart a CSS animation by taking a class off and putting it back
  function replay(el, cls) {
    el.classList.remove(cls);
    void el.getBoundingClientRect();
    el.classList.add(cls);
  }

  // Portrait: tap to switch photos (mainly for phones, which have no hover)
  onPress("portrait", () => document.getElementById("portrait").classList.toggle("show-alt"));
  onPress("portrait-phone", () => document.getElementById("portrait-phone").classList.toggle("show-alt"));

  // On phones the wall portrait is hidden, so crop the empty wall off the top of the drawing
  const phone = window.matchMedia("(max-width: 600px)");
  const fitBench = () => svg.setAttribute("viewBox", phone.matches ? "0 40 1200 430" : "0 -305 1200 770");
  fitBench();
  phone.addEventListener("change", fitBench);

  // Record player: stop and start
  onPress("record", () => svg.classList.toggle("paused"));

  // ÄKTA: run the chromatogram
  onPress("akta", () => replay(svg, "running"));

  // Laptop: click to pause the code, click again to carry on
  onPress("laptop", () => { window.laptopPaused = !window.laptopPaused; });

  // Hydrangea: hover (or tap) and the watering can comes over, waters, and the plant perks up
  let busy = false;
  function water() {
    if (busy) return;
    busy = true;
    replay(svg, "watering");
    setTimeout(() => {
      svg.classList.remove("watering");
      replay(document.getElementById("hydrangea"), "watered");
      busy = false;
    }, 3200);
  }
  const plant = document.getElementById("hydrangea");
  if (plant) plant.addEventListener("mouseenter", water);
  onPress("hydrangea", water);
}


// ---- Contact: copy my email address with one click ----
{
  const btn = document.querySelector(".copy-email");
  if (btn) {
    btn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.email);
        btn.textContent = "Copied!";
      } catch {
        btn.textContent = btn.dataset.email;   // if copying is blocked, at least show it
      }
      setTimeout(() => { btn.textContent = "Copy email"; }, 2000);
    });
  }
}
