(function () {
  const projects = window.portfolioProjects || [];
  const byId = new Map(projects.map((p) => [p.id, p]));
  const $ = (id) => document.getElementById(id);
  const player = $("player");
  const contact = $("contact-sheet");
  const menu = $("menu");
  const burger = document.querySelector(".burger");
  const slug = (p) => (p.originalName || p.id).replace(/\.(mp4|mov)$/i, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") + ".mp4";
  const pad = (n) => String(n).padStart(2, "0");

  /* work grid */
  function renderGrid(cat) {
    const list = cat === "all" ? projects : projects.filter((p) => p.category === cat);
    $("grid").innerHTML = list.length
      ? list.map((p, i) => `<button class="card" type="button" data-id="${p.id}" aria-label="Play ${p.title}"><div class="card-media"><img src="${p.thumbnail}" alt="${p.alt}" loading="lazy"><span class="hud hud-tl">#${pad(i + 1)}</span><span class="hud hud-tr">9:16</span></div><div class="card-info"><p class="card-file">${slug(p)}</p><strong class="card-title">${p.title}</strong></div></button>`).join("")
      : '<p class="empty">// new renders on the way</p>';
  }
  function renderFilters() {
    const cats = ["all", ...new Set(projects.map((p) => p.category))];
    $("filters").innerHTML = cats.map((c, i) => {
      const n = c === "all" ? projects.length : projects.filter((p) => p.category === c).length;
      const label = c === "all" ? "all" : c.toLowerCase().replace(/\s+/g, "-");
      return `<button class="filter" type="button" role="tab" data-cat="${c}" aria-selected="${i === 0}">${label}<b>${n}</b></button>`;
    }).join("");
  }

  /* timeline */
  function renderTimeline() {
    const cats = [...new Set(projects.map((p) => p.category))];
    const shown = cats.slice(0, 4);
    const rows = shown.map((c, r) => {
      const clips = projects.filter((p) => p.category === c);
      return `<div class="track"><span class="track-label">V${shown.length - r}</span><div class="track-lane">${clips.map((p, i) => `<button class="clipbar${i % 2 ? " alt" : ""}" type="button" data-id="${p.id}" title="${p.title}">${slug(p)}</button>`).join("")}</div></div>`;
    }).join("");
    $("tracks").insertAdjacentHTML("beforeend", rows + '<div class="track track-audio"><span class="track-label">A1</span><div class="track-lane"><div class="wave"></div></div></div>');
    $("ruler").innerHTML = Array.from({ length: 8 }, (_, i) => `<span>00:00:${pad(i * 4)}:00</span>`).join("");
  }

  /* viewer */
  const featured = (window.featuredProjectIds || []).map((id) => byId.get(id)).filter(Boolean);
  const reel = [...featured, ...projects.filter((p) => !featured.includes(p))].slice(0, 5);
  let current = 0;
  let timer;
  function show(i) {
    if (!reel.length) return;
    current = (i + reel.length) % reel.length;
    const p = reel[current];
    const img = $("viewer-img");
    img.style.opacity = 0;
    setTimeout(() => { img.src = p.thumbnail; img.alt = p.alt; img.style.opacity = 1; }, 180);
    $("viewer").dataset.id = p.id;
    $("viewer-title").textContent = p.title;
    $("viewer-file").textContent = slug(p);
    document.querySelectorAll("#viewer-dots button").forEach((b, k) => b.classList.toggle("on", k === current));
  }
  function startReel() { clearInterval(timer); timer = setInterval(() => show(current + 1), 3500); }
  $("viewer-dots").innerHTML = reel.map((p, i) => `<button type="button" data-slide="${i}" aria-label="Show ${p.title}"></button>`).join("");

  /* timecodes + typing */
  const t0 = performance.now();
  function tick() {
    const ms = performance.now() - t0;
    const s = Math.floor(ms / 1000), f = Math.floor((ms % 1000) / 1000 * 24);
    $("tc").textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
    $("viewer-tc").textContent = `${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
    requestAnimationFrame(tick);
  }
  const commands = ["render --style cinematic --brand yours", "cut --hook 0.8s --pace tight", "export --format 9:16 --captions on"];
  function type(ci = 0, ch = 0, del = false) {
    const el = $("typed"), cmd = commands[ci];
    el.textContent = cmd.slice(0, ch);
    if (!del && ch < cmd.length) return setTimeout(() => type(ci, ch + 1), 45);
    if (!del) return setTimeout(() => type(ci, ch, true), 1600);
    if (ch > 0) return setTimeout(() => type(ci, ch - 1, true), 18);
    setTimeout(() => type((ci + 1) % commands.length, 0), 300);
  }

  /* dialogs */
  function open(d) { d.showModal(); document.body.classList.add("locked"); }
  function close(d) { if (d && d.open) d.close(); }
  function play(id) {
    const p = byId.get(id);
    if (!p) return;
    $("frame").innerHTML = `<iframe src="https://drive.google.com/file/d/${p.fileId}/preview" title="${p.title}" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
    $("player-file").textContent = slug(p);
    $("player-cat").textContent = `${p.category.toLowerCase()} / ${p.subcategory.toLowerCase()}`;
    $("player-title").textContent = p.title;
    $("player-desc").textContent = p.description;
    $("player-link").href = `https://drive.google.com/file/d/${p.fileId}/view`;
    open(player);
  }

  renderFilters();
  renderGrid("all");
  renderTimeline();
  show(0);
  startReel();
  requestAnimationFrame(tick);
  type();
  $("count-hero").textContent = pad(projects.length);
  $("work-sub").textContent = `${projects.length} renders across AI drama, animation, UGC, and VSLs. Click any clip to watch.`;

  document.addEventListener("click", (e) => {
    if (e.target.closest("dialog") && !e.target.closest("[data-close]")) return;
    const item = e.target.closest("[data-id]");
    if (item) { play(item.dataset.id); return; }
    const slide = e.target.closest("[data-slide]");
    if (slide) { show(Number(slide.dataset.slide)); startReel(); return; }
    const f = e.target.closest("[data-cat]");
    if (f) {
      document.querySelectorAll(".filter").forEach((b) => b.setAttribute("aria-selected", String(b === f)));
      renderGrid(f.dataset.cat);
    }
    if (e.target.closest("[data-open-contact]")) open(contact);
    if (e.target.closest("[data-close]")) close(e.target.closest("dialog"));
    if (e.target.closest(".menu a")) { menu.classList.remove("open"); burger.setAttribute("aria-expanded", "false"); }
  });
  document.querySelectorAll("dialog").forEach((d) => {
    d.addEventListener("click", (e) => { if (e.target === d) close(d); });
    d.addEventListener("close", () => {
      if (d === player) $("frame").innerHTML = "";
      if (!document.querySelector("dialog[open]")) document.body.classList.remove("locked");
    });
  });
  burger.addEventListener("click", () => {
    const isOpen = menu.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(isOpen));
  });

  const targets = document.querySelectorAll(".panel-head, .grid, .modules, .code, .pipe, .systems, .terminal, .cta > *");
  targets.forEach((el) => el.classList.add("fade"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { threshold: 0.08 });
    targets.forEach((el) => io.observe(el));
  } else targets.forEach((el) => el.classList.add("in"));

  $("form-next").value = new URL("thank-you.html", window.location.href).href;
})();
