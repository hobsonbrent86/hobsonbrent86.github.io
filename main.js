(function () {
  var agents = window.AGENTS || [];
  var areas = ["All", "Inbound", "Outbound", "Lifecycle", "Operations", "Brand"];
  var pageSize = 8;
  var active = "All";
  var query = "";
  var page = 0;

  var list = document.getElementById("agent-list");
  var chips = document.getElementById("agent-chips");
  var count = document.getElementById("agent-count");
  var empty = document.getElementById("agent-empty");
  var search = document.getElementById("agent-search");
  var pager = document.getElementById("agent-pager");
  var prev = document.getElementById("agent-prev");
  var next = document.getElementById("agent-next");
  var pageLabel = document.getElementById("agent-page");
  var header = document.querySelector(".site-header");

  function matches(agent) {
    if (active !== "All" && agent.area !== active) return false;
    if (!query) return true;
    var hay = (agent.area + " " + agent.name + " " + agent.what).toLowerCase();
    return hay.indexOf(query) !== -1;
  }

  function render() {
    var shown = agents.filter(matches);
    var pages = Math.max(1, Math.ceil(shown.length / pageSize));
    if (page > pages - 1) page = 0;
    var start = page * pageSize;
    var slice = shown.slice(start, start + pageSize);
    list.replaceChildren();
    slice.forEach(function (agent) {
      var row = document.createElement("article");
      row.className = "agent";
      var area = document.createElement("p");
      area.className = "agent-area";
      area.textContent = agent.area;
      var name = document.createElement("h3");
      name.textContent = agent.name;
      var what = document.createElement("p");
      what.textContent = agent.what;
      row.append(area, name, what);
      list.append(row);
    });
    if (!shown.length) count.textContent = "0 of " + agents.length;
    else if (shown.length <= pageSize) count.textContent = shown.length + " of " + agents.length;
    else count.textContent = (start + 1) + "-" + (start + slice.length) + " of " + shown.length;
    empty.hidden = shown.length !== 0;
    pager.hidden = shown.length <= pageSize;
    prev.disabled = page === 0;
    next.disabled = page >= pages - 1;
    pageLabel.textContent = "Page " + (page + 1) + " of " + pages;
  }

  function goTo(nextPage) {
    page = nextPage;
    render();
    var top = list.getBoundingClientRect().top;
    if (top < header.offsetHeight + 12) {
      var y = window.scrollY + top - header.offsetHeight - 16;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  }

  areas.forEach(function (area) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.textContent = area === "All" ? "All" : area;
    button.setAttribute("aria-pressed", area === active ? "true" : "false");
    button.addEventListener("click", function () {
      active = area;
      page = 0;
      chips.querySelectorAll(".chip").forEach(function (chip) {
        chip.setAttribute("aria-pressed", chip === button ? "true" : "false");
      });
      render();
    });
    chips.append(button);
  });

  search.addEventListener("input", function () {
    query = search.value.trim().toLowerCase();
    page = 0;
    render();
  });

  prev.addEventListener("click", function () { if (page > 0) goTo(page - 1); });
  next.addEventListener("click", function () { goTo(page + 1); });

  render();

  var player = document.getElementById("player");
  var frame = document.getElementById("player-frame");
  var title = document.getElementById("player-title");
  var lastFocus = null;

  function closePlayer() {
    frame.replaceChildren();
    if (player.open) player.close();
    if (lastFocus) lastFocus.focus();
  }

  function openPlayer(id, label) {
    lastFocus = document.activeElement;
    title.textContent = label;
    frame.replaceChildren();
    var iframe = document.createElement("iframe");
    iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1";
    iframe.title = label;
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    frame.append(iframe);
    player.showModal();
  }

  document.querySelectorAll("[data-video]").forEach(function (node) {
    node.addEventListener("click", function () {
      openPlayer(node.getAttribute("data-video"), node.getAttribute("data-title"));
    });
  });

  document.getElementById("player-close").addEventListener("click", closePlayer);
  player.addEventListener("click", function (event) {
    if (event.target === player) closePlayer();
  });
  player.addEventListener("close", function () {
    frame.replaceChildren();
  });

  function onScroll() {
    header.classList.toggle("scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var toggle = document.getElementById("theme-toggle");
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    var light = theme === "light";
    if (light) document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    toggle.setAttribute("aria-pressed", light ? "true" : "false");
    toggle.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    themeMeta.setAttribute("content", light ? "#f6f3ec" : "#0c0b09");
  }

  applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark");
  toggle.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    try { localStorage.setItem("theme", next); } catch (e) {}
    applyTheme(next);
  });

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canObserve = "IntersectionObserver" in window;

  function countUp(dd) {
    var raw = dd.textContent;
    var m = raw.match(/^([^\d]*)(\d+)(.*)$/);
    if (!m) return;
    var target = parseInt(m[2], 10);
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / 1100);
      var eased = 1 - Math.pow(1 - t, 3);
      dd.textContent = m[1] + Math.round(target * eased) + m[3];
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var revealTargets = document.querySelectorAll(".section-head, [data-reveal]");
  if (reduced || !canObserve) {
    revealTargets.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var revealer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        if (entry.target.classList.contains("stats")) {
          entry.target.querySelectorAll("dd").forEach(countUp);
        }
        revealer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealTargets.forEach(function (el) { revealer.observe(el); });
  }

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if (canObserve && navLinks.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        navLinks.forEach(function (a) {
          a.classList.toggle("is-current", a.getAttribute("href") === "#" + id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach(function (a) {
      var section = document.querySelector(a.getAttribute("href"));
      if (section) spy.observe(section);
    });
    var hero = document.getElementById("top");
    if (hero) spy.observe(hero);
  }

  var track = document.getElementById("gig-track");
  if (track) {
    var originals = Array.prototype.slice.call(track.querySelectorAll(".gig"));
    var n = originals.length;
    var dotsBox = document.getElementById("gig-dots");
    var gigCount = document.getElementById("gig-count");
    var pad = function (v) { return (v < 10 ? "0" : "") + v; };

    function cloneSet() {
      var frag = document.createDocumentFragment();
      originals.forEach(function (gig) {
        var copy = gig.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.classList.add("is-clone");
        frag.append(copy);
      });
      return frag;
    }
    track.insertBefore(cloneSet(), track.firstChild);
    track.append(cloneSet());

    var gigs = Array.prototype.slice.call(track.querySelectorAll(".gig"));
    var current = -1;
    var ticking = false;
    var settle = null;

    var dots = originals.map(function () {
      var dot = document.createElement("span");
      dotsBox.append(dot);
      return dot;
    });

    function setActive(i) {
      if (i === current) return;
      current = i;
      gigs.forEach(function (gig, k) { gig.classList.toggle("is-active", k === i); });
      var real = i % n;
      dots.forEach(function (dot, k) { dot.classList.toggle("is-on", k === real); });
      gigCount.textContent = pad(real + 1) + " / " + pad(n);
    }

    function leftFor(gig) {
      return gig.offsetLeft - (track.clientWidth - gig.offsetWidth) / 2;
    }

    function centered() {
      var mid = track.scrollLeft + track.clientWidth / 2;
      var best = 0;
      var bestDist = Infinity;
      gigs.forEach(function (gig, k) {
        var d = Math.abs(gig.offsetLeft + gig.offsetWidth / 2 - mid);
        if (d < bestDist) { bestDist = d; best = k; }
      });
      return best;
    }

    function jump(i) {
      track.style.scrollBehavior = "auto";
      track.style.scrollSnapType = "none";
      gigs.forEach(function (gig) { gig.style.transition = "none"; });
      track.scrollLeft = leftFor(gigs[i]);
      current = -1;
      setActive(i);
      track.offsetWidth;
      track.style.scrollBehavior = "";
      track.style.scrollSnapType = "";
      gigs.forEach(function (gig) { gig.style.transition = ""; });
    }

    function recenter() {
      var i = centered();
      if (i < n || i >= 2 * n) jump(n + (i % n));
    }

    function show(i) {
      if (i < 0 || i >= gigs.length) i = n + (((i % n) + n) % n);
      track.scrollTo({ left: leftFor(gigs[i]) });
      setActive(i);
    }

    track.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          setActive(centered());
        });
      }
      clearTimeout(settle);
      settle = setTimeout(recenter, 160);
    }, { passive: true });

    gigs.forEach(function (gig, k) {
      gig.addEventListener("click", function () { if (k !== current) show(k); });
    });
    document.getElementById("gig-prev").addEventListener("click", function () { show(current - 1); });
    document.getElementById("gig-next").addEventListener("click", function () { show(current + 1); });
    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); show(current + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); show(current - 1); }
    });

    jump(n);
    window.addEventListener("resize", function () { jump(n + (current % n)); });
  }
})();
