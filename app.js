(function () {
  const { firma, zonaHoraria } = window.CONFIG;
  const cartas = window.CARTAS;
  const params = new URLSearchParams(location.search);
  // Add ?preview=1 to the URL to see every letter unlocked (for testing).
  const preview = params.has("preview");
  // Add ?hoy=2026-12-01 to simulate a specific day (for testing).
  const hoyForzado = params.get("hoy");
  const READ_KEY = "cartas-leidas";

  const $ = (id) => document.getElementById(id);

  function hoyEnSuecia() {
    if (hoyForzado) return hoyForzado;
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: zonaHoraria,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  function diasEntre(a, b) {
    return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
  }

  function fechaBonita(iso) {
    return new Intl.DateTimeFormat("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(new Date(iso + "T00:00:00Z"));
  }

  function leidas() {
    try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); }
    catch { return new Set(); }
  }

  function marcarLeida(i) {
    const s = leidas();
    s.add(i);
    localStorage.setItem(READ_KEY, JSON.stringify([...s]));
  }

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("show"), 2400);
  }

  function corazones(x, y) {
    const emojis = ["💖", "💕", "💗", "❤️", "✨"];
    for (let i = 0; i < 12; i++) {
      const h = document.createElement("span");
      h.className = "heart";
      h.textContent = emojis[i % emojis.length];
      h.style.left = x + "px";
      h.style.top = y + "px";
      h.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      h.style.animationDelay = Math.random() * 0.2 + "s";
      document.body.appendChild(h);
      setTimeout(() => h.remove(), 1700);
    }
  }

  function abrir(i, x, y) {
    const c = cartas[i];
    $("letter-date").textContent = fechaBonita(c.fecha);
    $("letter-title").textContent = c.titulo;
    const body = $("letter-body");
    body.innerHTML = "";
    if (c.foto) {
      const img = document.createElement("img");
      img.className = "letter-photo";
      img.src = c.foto;
      img.alt = "";
      body.appendChild(img);
    }
    c.texto.trim().split(/\n\s*\n/).filter((p) => p.trim()).forEach((p) => {
      const el = document.createElement("p");
      el.textContent = p.trim();
      body.appendChild(el);
    });
    $("letter-sign").textContent = firma;
    $("modal").hidden = false;
    document.body.style.overflow = "hidden";
    corazones(x, y);
    marcarLeida(i);
    render();
  }

  function cerrar() {
    $("modal").hidden = true;
    document.body.style.overflow = "";
  }

  function render() {
    const hoy = hoyEnSuecia();
    const vistas = leidas();
    const cont = $("sobres");
    cont.innerHTML = "";

    cartas.forEach((c, i) => {
      const abierta = preview || c.fecha <= hoy;
      const leida = vistas.has(i);
      const b = document.createElement("button");
      b.className = "envelope " + (abierta ? (leida ? "read" : "new") : "locked");
      b.setAttribute("aria-label", abierta ? `Abrir carta: ${c.titulo}` : `Carta bloqueada hasta ${fechaBonita(c.fecha)}`);
      b.innerHTML = `
        <span class="seal">${abierta ? (leida ? "💛" : "💌") : "🔒"}</span>
        <span class="label">Día ${i + 1}<small></small></span>`;
      b.querySelector("small").textContent = abierta ? (leida ? "Leída" : "¡Ábreme!") : fechaBonita(c.fecha);

      b.addEventListener("click", (e) => {
        if (abierta) {
          abrir(i, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
        } else {
          const d = diasEntre(hoy, c.fecha);
          toast(d === 1 ? "Esta se abre mañana 🌙" : `Paciencia… se abre en ${d} días ✨`);
          b.classList.remove("shake");
          void b.offsetWidth;
          b.classList.add("shake");
        }
      });
      cont.appendChild(b);
    });

    const pendiente = cartas.findIndex((c, i) => (preview || c.fecha <= hoy) && !vistas.has(i));
    const siguiente = cartas.find((c) => c.fecha > hoy);
    $("hint").textContent =
      pendiente >= 0 ? "Te amo ninda 💌" :
      siguiente ? `La próxima carta llega el ${fechaBonita(siguiente.fecha)} 🌙` :
      "Ya leíste todas. Te amo 💖";
  }

  function nieve() {
    const s = document.querySelector(".snow");
    for (let i = 0; i < 28; i++) {
      const f = document.createElement("span");
      f.className = "flake";
      f.textContent = "❄";
      f.style.left = Math.random() * 100 + "vw";
      f.style.fontSize = 6 + Math.random() * 10 + "px";
      f.style.animationDuration = 8 + Math.random() * 10 + "s";
      f.style.animationDelay = -Math.random() * 18 + "s";
      f.style.setProperty("--drift", (Math.random() * 60 - 30) + "px");
      s.appendChild(f);
    }
  }

  document.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });
  // Re-check when she comes back to the app (e.g. after midnight).
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

  nieve();
  render();
})();
