const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasMouse = window.matchMedia("(pointer: fine)").matches; // HP gak punya kursor
const html = document.documentElement;
const css = (name) => getComputedStyle(html).getPropertyValue(name).trim();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// ===== 0. Loading screen (cuma sekali per sesi browser) =====
function runIntro(onDone) {
  if (!html.classList.contains("loading")) return onDone();

  const tools = [["vscode", ""], ["python", ""], ["colab", ""], ["notebooklm", "mono"], ["obs", "mono"],
                 ["github", "mono"], ["antigravity", ""], ["kaggle", ""], ["leetcode", ""]];
  const spots = [[10, 16], [29, 9], [71, 9], [90, 16], [6, 50], [94, 50], [12, 82], [88, 82], [50, 22]]; // [kiri%, atas%]
  const word = "Portfolio";

  const loader = document.createElement("div");
  loader.id = "loader";
  loader.innerHTML = `
    <div class="loader-center">
      <p class="eyebrow">Welcome to my</p>
      <h1 class="loader-word">${[...word].map((c, i) => `<span style="--i:${i}" class="${i >= 4 ? "it" : ""}">${c}</span>`).join("")}</h1>
    </div>
    ${tools.map(([t, cls], i) => `
      <div class="loader-icon glass" style="--i:${i}; left:${spots[i][0]}%; top:${spots[i][1]}%">
        <img src="assets/icons/${t}.svg" class="${cls}" alt="">
      </div>`).join("")}
    <div class="loader-bar"><span>Loading portfolio</span><span class="loader-num">000</span><i></i></div>`;
  document.body.prepend(loader);

  const num = loader.querySelector(".loader-num");
  const bar = loader.querySelector(".loader-bar i");
  const duration = reduceMotion ? 300 : 2200;
  const start = performance.now();

  function tick(now) {
    const t = Math.min(1, (now - start) / duration);
    const pct = Math.round((1 - Math.pow(1 - t, 3)) * 100); // cepet di awal, pelan di akhir
    num.textContent = String(pct).padStart(3, "0");
    bar.style.width = pct + "%";
    if (t < 1) return requestAnimationFrame(tick);
    setTimeout(() => {
      loader.classList.add("done");
      html.classList.remove("loading");
      try { sessionStorage.setItem("aji-intro", "1"); } catch (e) {}
      onDone();
      setTimeout(() => loader.remove(), 1000);
    }, 250);
  }
  requestAnimationFrame(tick);
}


// ===== 1. Ganti tema terang/gelap, dengan efek lingkaran melebar =====
const toggle = document.querySelector(".theme-toggle");
if (toggle) {
  toggle.addEventListener("click", () => {
    const next = html.dataset.theme === "dark" ? "light" : "dark";
    const apply = () => {
      html.dataset.theme = next;
      try { localStorage.setItem("aji-theme", next); } catch (err) {}
      refreshDotColors();
    };
    if (reduceMotion || !Element.prototype.animate) return apply();

    // Lapisan warna tema baru melebar dari tombol, lalu tema diganti & lapisannya memudar.
    const b = toggle.getBoundingClientRect();
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const cover = document.createElement("div");
    cover.className = "theme-cover";
    cover.style.background = next === "dark" ? "#07090d" : "#ffffff"; // sama dengan --bg tiap tema
    document.body.appendChild(cover);
    cover.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 550, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" }
    );
    // pakai timer (bukan nunggu animasi selesai) biar temanya PASTI ganti
    setTimeout(() => {
      apply();
      cover.style.transition = "opacity 0.35s";
      cover.style.opacity = "0";
      setTimeout(() => cover.remove(), 400);
    }, 550);
  });
}


// ===== 2. Titik-titik di latar yang ketarik ke arah kursor =====
const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
const mouse = { x: -9999, y: -9999, vx: 0, vy: 0 };
let dots = [];
let dotColors = [];

function refreshDotColors() {
  dotColors = [css("--accent"), css("--accent-2"), css("--muted")];
}

let dotsWidth = 0;
function setupDots() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + "px";
  canvas.style.height = innerHeight + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // titik cuma diacak ulang kalau LEBAR layar berubah (di HP tingginya berubah-ubah pas scroll)
  if (innerWidth !== dotsWidth) {
    dotsWidth = innerWidth;
    const h = Math.max(innerHeight, screen.height || 0); // sekalian isi area yang ketutup address bar
    const count = Math.floor((innerWidth * h) / 11000);
    dots = [];
    for (let i = 0; i < count; i++) {
      const x = Math.random() * innerWidth;
      const y = Math.random() * h;
      dots.push({ homeX: x, homeY: y, x, y, r: Math.random() * 1.4 + 0.7, c: i % 3, phase: Math.random() * 6.28 });
    }
  }
  if (reduceMotion && dotColors.length) drawDots(0); // mode tanpa animasi: gambar ulang sekali
}

function drawDots(time) {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const d of dots) {
    const fx = d.homeX + Math.sin(time / 2000 + d.phase) * 6;
    const fy = d.homeY + Math.cos(time / 2400 + d.phase) * 6;
    const dx = mouse.x - fx, dy = mouse.y - fy;
    const dist = Math.hypot(dx, dy);
    let tx = fx, ty = fy;
    if (dist < 170) {
      const pull = (1 - dist / 170) * 0.4;
      tx += dx * pull;
      ty += dy * pull;
    }
    d.x += (tx - d.x) * 0.08;
    d.y += (ty - d.y) * 0.08;
    ctx.globalAlpha = dist < 170 ? 0.9 : 0.28;
    ctx.fillStyle = dotColors[d.c];
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!reduceMotion) requestAnimationFrame(drawDots);
}

refreshDotColors();
setupDots();
window.addEventListener("resize", setupDots);
requestAnimationFrame(drawDots);


// ===== 3. Bola kaca yang ngekor kursor =====
const orb = document.getElementById("orb");
const orbPos = { x: 0, y: 0 };

window.addEventListener("pointermove", (e) => {
  mouse.vx = e.clientX - mouse.x;
  mouse.vy = e.clientY - mouse.y;
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  if (hasMouse && !orb.classList.contains("visible")) {
    orbPos.x = mouse.x;
    orbPos.y = mouse.y;
    orb.classList.add("visible");
  }
});
document.addEventListener("pointerleave", () => {
  mouse.x = mouse.y = -9999;
  orb.classList.remove("visible");
});
// bola membesar di atas apa pun yang bisa diklik (termasuk elemen yang dibuat belakangan)
document.addEventListener("pointerover", (e) => {
  orb.classList.toggle("hover", !!e.target.closest("a, button, label, input, textarea, .tilt, .badge"));
});

function moveOrb() {
  orbPos.x += (mouse.x - orbPos.x) * 0.18;
  orbPos.y += (mouse.y - orbPos.y) * 0.18;
  const size = orb.offsetWidth;
  orb.style.transform = `translate(${orbPos.x - size / 2}px, ${orbPos.y - size / 2}px)`;
  requestAnimationFrame(moveOrb);
}
if (hasMouse && !reduceMotion) moveOrb();


// ===== 4. Muncul pas di-scroll + angka ngitung naik + label "decode" =====
function countUp(el) {
  const target = Number(el.dataset.count);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 1400);
    el.textContent = Math.round((1 - Math.pow(1 - t, 3)) * target);
    if (t < 1) requestAnimationFrame(step);
  };
  reduceMotion ? (el.textContent = target) : requestAnimationFrame(step);
}

// huruf acak yang pelan-pelan "kebuka" jadi teks asli (kesan AI lagi nge-decode)
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#*+";
function decode(el) {
  if (reduceMotion || el.dataset.decoded) return;
  el.dataset.decoded = "1";
  const final = el.textContent;
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 750);
    const done = Math.floor(t * final.length);
    let out = final.slice(0, done);
    for (let i = done; i < final.length; i++) {
      out += final[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (t < 1) requestAnimationFrame(step);
    else el.textContent = final;
  };
  requestAnimationFrame(step);
}

function startReveal() {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      el.classList.add("shown");
      el.querySelectorAll("[data-count]").forEach(countUp);
      (el.matches(".kicker") ? [el] : el.querySelectorAll(".kicker")).forEach(decode);
      observer.unobserve(el);
    }
  }, { threshold: 0.1 });
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}


// ===== 5. Kartu miring 3D + tombol magnet =====
if (hasMouse && !reduceMotion) {
  document.querySelectorAll(".tilt").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      const k = el.dataset.tilt ? Number(el.dataset.tilt) : 10;
      el.style.setProperty("--rx", (0.5 - y) * k + "deg");
      el.style.setProperty("--ry", (x - 0.5) * k * 1.2 + "deg");
      el.style.setProperty("--mx", x * 100 + "%");
      el.style.setProperty("--my", y * 100 + "%");
    });
    el.addEventListener("pointerleave", () => {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });

  document.querySelectorAll(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });
}


// ===== 6. Kartu ID dengan tali LENTUR =====
// Talinya = rantai titik-titik kecil yang saling nyambung (teknik "Verlet").
// Tiap titik kena gravitasi, terus jaraknya dijaga tetap. Hasilnya tali bisa
// melengkung & mantul kayak tali beneran. Kartunya = 2 titik (atas & tengah kartu).
const hanger = document.querySelector(".hanger");
if (hanger) {
  const band = hanger.querySelector(".band");
  const bandEdge = hanger.querySelector(".band-edge");
  const badge = hanger.querySelector(".badge");
  const clip = hanger.querySelector(".clip");

  const SEGMENTS = 14;      // makin banyak = makin lentur
  const GRAVITY = 0.55;
  const DAMPING = 0.992;    // makin dekat ke 1 = ayunan makin lama berhenti
  const ITERATIONS = 24;    // makin banyak = tali makin gak molor

  let anchor, segLen, cardLen, points = [], card, dragging = false, grab = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };

  // ukur panjang tali & posisi paku (dipanggil lagi pas ukuran layar berubah)
  function measure() {
    const strap = parseFloat(css("--strap")) || 220;
    anchor = { x: hanger.clientWidth / 2, y: -60 };
    segLen = (strap + 60) / SEGMENTS;
    cardLen = badge.offsetHeight * 0.5;
  }

  function build() {
    measure();
    // mulai dari posisi miring ke kanan atas, biar pas muncul kartunya "jatuh" & berayun
    points = [];
    for (let i = 0; i <= SEGMENTS; i++) {
      const x = anchor.x + i * segLen * 0.35, y = anchor.y + i * segLen * 0.94;
      points.push({ x, y, px: x, py: y });
    }
    const end = points[SEGMENTS];
    card = { x: end.x + cardLen * 0.45, y: end.y + cardLen * 0.9, px: 0, py: 0 };
    card.px = card.x; card.py = card.y;
    if (reduceMotion) { // langsung diem lurus ke bawah
      points.forEach((p, i) => { p.x = p.px = anchor.x; p.y = p.py = anchor.y + i * segLen; });
      card.x = card.px = anchor.x; card.y = card.py = anchor.y + SEGMENTS * segLen + cardLen;
    }
  }

  // jaga jarak 2 titik tetap "rest". wa/wb = seberapa gampang titik itu digeser
  function keep(a, b, rest, wa, wb) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const diff = (d - rest) / d / (wa + wb);
    a.x += dx * diff * wa; a.y += dy * diff * wa;
    b.x -= dx * diff * wb; b.y -= dy * diff * wb;
  }

  function integrate(p) {
    const vx = (p.x - p.px) * DAMPING;
    const vy = (p.y - p.py) * DAMPING;
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + GRAVITY;
  }

  function step() {
    points.forEach((p, i) => i > 0 && integrate(p));
    integrate(card);

    if (dragging) {
      card.x = pointer.x - grab.x;
      card.y = pointer.y - grab.y;
    } else {
      // kursor lewat cepat di dekat kartu = kartunya ketiup
      const r = hanger.getBoundingClientRect();
      const near = Math.hypot(mouse.x - r.left - card.x, mouse.y - r.top - card.y) < 200;
      if (near) card.x += mouse.vx * 0.12;
      mouse.vx *= 0.7;
    }

    for (let k = 0; k < ITERATIONS; k++) {
      points[0].x = anchor.x; points[0].y = anchor.y; // ujung atas dipaku
      for (let i = 0; i < SEGMENTS; i++) keep(points[i], points[i + 1], segLen, i === 0 ? 0 : 1, 1);
      // kartu lebih berat dari tali, jadi lebih susah digeser
      keep(points[SEGMENTS], card, cardLen, 1, dragging ? 0 : 0.35);
    }
  }

  function render() {
    // tali: garis halus yang lewat semua titik
    let d = `M${points[0].x},${points[0].y}`;
    for (let i = 1; i < SEGMENTS; i++) {
      const mx = (points[i].x + points[i + 1].x) / 2, my = (points[i].y + points[i + 1].y) / 2;
      d += ` Q${points[i].x},${points[i].y} ${mx},${my}`;
    }
    d += ` L${points[SEGMENTS].x},${points[SEGMENTS].y}`;
    band.setAttribute("d", d);
    bandEdge.setAttribute("d", d);

    const end = points[SEGMENTS];
    const angle = -Math.atan2(card.x - end.x, card.y - end.y); // radian
    const swingY = Math.max(-28, Math.min(28, (card.x - card.px) * 2.2)); // kartu "membalik" dikit pas diayun
    badge.style.transform = `translate(${end.x - badge.offsetWidth / 2}px, ${end.y + 6}px) rotate(${angle}rad) perspective(800px) rotateY(${swingY}deg)`;
    clip.style.transform = `translate(${end.x - 17}px, ${end.y - 10}px) rotate(${angle}rad)`;
  }

  // posisi pointer relatif ke .hanger
  function toLocal(e) {
    const r = hanger.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  }
  badge.addEventListener("pointerdown", (e) => {
    toLocal(e);
    dragging = true;
    grab.x = pointer.x - card.x;
    grab.y = pointer.y - card.y;
    badge.classList.add("dragging");
    badge.setPointerCapture(e.pointerId);
  });
  badge.addEventListener("pointermove", (e) => { if (dragging) toLocal(e); });
  const release = () => { dragging = false; badge.classList.remove("dragging"); };
  badge.addEventListener("pointerup", release);
  badge.addEventListener("pointercancel", release);

  build();
  // Di HP, "resize" kepicu tiap address bar muncul/hilang pas scroll.
  // Jadi cukup ukur ulang (talinya nyesuaiin sendiri), jangan reset ayunannya dari awal.
  window.addEventListener("resize", () => {
    if (reduceMotion) { build(); render(); } else measure();
  });

  // langkah fisika tetap 60x/detik biar sama di layar 60Hz maupun 120Hz
  let last = performance.now(), acc = 0;
  function loop(now) {
    acc += Math.min(100, now - last);
    last = now;
    while (acc >= 16.67) { step(); acc -= 16.67; }
    render();
    requestAnimationFrame(loop);
  }
  render();
  if (!reduceMotion) requestAnimationFrame(loop);
}


// ===== 7. Popup experience & sertifikat (experience.html) =====
const EXPERIENCES = {
  bem: {
    title: "Intern Staff, Business & Partnership (Digital Marketing)",
    org: "BEM Fasilkom UI",
    date: "Oct – Dec 2026",
    desc: "Joined BEM Fasilkom UI's Business & Partnership bureau as an intern in the Digital Marketing division. Through the internal class (Sekolah BEM), I learned how student organizations plan campaigns, build partnerships, and present themselves online.",
    skills: ["Digital Marketing", "Content Planning", "Partnership Communication", "Teamwork"],
    photos: [["assets/exp/bem-1.jpg", "Internal class"]],
  },
  openhouse: {
    title: "Business Development Staff",
    org: "Open House Fasilkom UI",
    date: "Aug – Nov 2026",
    desc: "Part of the Business Development team for Open House Fasilkom UI 2026, an event introducing the faculty to prospective students. I helped with merchandise and the team's business side, and was on the ground during the main event.",
    skills: ["Business Development", "Merchandising", "Event Operations", "Public Interaction"],
    photos: [["assets/exp/openhouse-1.jpg", "Main event"], ["assets/exp/openhouse-2.jpg", "Welcoming staff"]],
  },
  uifs: {
    title: "Logistics & Technical Staff",
    org: "UI For School",
    date: "Jul – Dec 2026",
    desc: "Handled logistics and technical needs for UI For School, an event that brings Universitas Indonesia closer to high school students. From preparing equipment to keeping things running on event day.",
    skills: ["Logistics Management", "Live Event Production", "Technical Setup", "Problem Solving"],
    photos: [["assets/exp/uifs-1.jpg", "Main event"], ["assets/exp/uifs-2.jpg", "Welcoming staff"]],
  },
  sospro: {
    title: "Secretary",
    org: "Sospro PMB Fasilkom UI",
    date: "Sep – Oct 2026",
    desc: "Served as secretary for the social project of Fasilkom UI's new student orientation. Our event, \"Eksplorasi Cerdas: Berbagi Ceria, Asah Logika, dan Ukir Cerita\", brought learning and fun activities to children at an orphanage.",
    skills: ["Administration", "Documentation", "Team Coordination", "Community Engagement"],
    photos: [["assets/exp/sospro-2.jpg", "Event day at the orphanage"], ["assets/exp/sospro-1.jpg", "Core team (BPH)"]],
  },
  ristek: {
    title: "Data Science & AI Open Class Student",
    org: "RISTEK Fasilkom UI",
    date: "Nov – Dec 2026",
    desc: "Took part in RISTEK's open class on Data Science and Artificial Intelligence, learning the fundamentals alongside fellow students who share the same curiosity.",
    skills: ["Data Science Fundamentals", "Machine Learning Basics", "Python", "Collaborative Learning"],
    photos: [["assets/exp/ristek-1.jpg", "Closing session"]],
  },

  // ----- Achievements (sertifikat). cert: true = gambar ditampilin utuh, gak dipotong -----
  nsec: {
    cert: true, label: "Skills shown",
    title: "Gold Medal, Chemistry",
    org: "National Smart Education Competition (NSEC) 2025 · MAN 4 Jakarta",
    date: "14 – 15 Jun 2025",
    desc: "NSEC 2025 is a national online academic competition organized by LKP ASTIKOM and Deehati Global Loop, with separate subjects and levels for students across Indonesia. Competing in Chemistry at the high school level, I earned a gold medal.",
    skills: ["Chemistry", "Analytical Thinking", "Problem Solving", "Working Under Time Pressure"],
    photos: [["assets/achievements/nsec.jpg", "Certificate of achievement"]],
  },
  "oba5-national": {
    cert: true, label: "Skills shown",
    title: "Bronze Medal, Grand Final",
    org: "5th National Arabic Language Olympiad (OBA) · MTsN 3 Jakarta Selatan",
    date: "Nov 2022",
    desc: "The Olimpiade Bahasa Arab (OBA) is a national Arabic language olympiad held by Forum MGMP Bahasa Arab se-Indonesia, the national forum of Arabic language teachers. It runs in stages: city, then province, then a national grand final. After winning both the city and provincial rounds, I reached the grand final of the 5th OBA and brought home a bronze medal.",
    skills: ["Arabic Language", "Reading Comprehension", "Consistency Across Rounds", "Competing Nationally"],
    photos: [["assets/achievements/oba5-national.jpg", "Bronze medal certificate"], ["assets/achievements/oba5-national-2.jpg", "Grand finalist certificate"]],
  },
  "oba5-province": {
    cert: true, label: "Skills shown",
    title: "1st Place, Provincial Level",
    org: "5th Arabic Language Olympiad (OBA) · MTsN 3 Jakarta Selatan",
    date: "Sep 2022",
    desc: "Won first place in the provincial round of the 5th OBA, the Arabic language olympiad held by Forum MGMP Bahasa Arab se-Indonesia. This win sent me on to the national grand final.",
    skills: ["Arabic Language", "Grammar & Vocabulary", "Exam Strategy"],
    photos: [["assets/achievements/oba5-province.jpg", "Certificate of achievement"]],
  },
  "oba5-city": {
    cert: true, label: "Skills shown",
    title: "1st Place, City Level",
    org: "5th Arabic Language Olympiad (OBA) · MTsN 3 Jakarta Selatan",
    date: "Aug 2022",
    desc: "First place in the city round of the 5th OBA, the first stage of the olympiad. It was the start of a run that went all the way to the national grand final.",
    skills: ["Arabic Language", "Reading Comprehension", "Self-Study"],
    photos: [["assets/achievements/oba5-city.jpg", "Certificate of achievement"]],
  },
  oba7: {
    cert: true, label: "Skills shown",
    title: "2nd Place, City Level",
    org: "7th Arabic Language Olympiad (OBA) · MAN 4 Jakarta",
    date: "Aug 2024",
    desc: "Came back to the OBA in high school and took second place in the city round of the 7th edition, representing MAN 4 Jakarta.",
    skills: ["Arabic Language", "Grammar & Vocabulary", "Consistency"],
    photos: [["assets/achievements/oba7-city.jpg", "Certificate of achievement"]],
  },
  gemini: {
    cert: true, label: "What it covers",
    title: "Gemini Certified Student",
    org: "Google for Education · University track",
    date: "Issued Sep 2026 · valid until Sep 2029",
    desc: "A certification from Google for Education recognizing the foundational knowledge, skills and competence needed to use Google AI responsibly in an education setting.",
    skills: ["Google Gemini", "Prompting", "AI for Learning", "Responsible AI Use"],
    photos: [["assets/achievements/gemini.jpg", "Certificate"]],
  },
  datathon: {
    cert: true, label: "What I gained",
    title: "Datathon 2026 Workshop Participant",
    org: "RISTEK Fasilkom UI · presented by OpenAI",
    date: "30 Aug 2026",
    desc: "Datathon is RISTEK Fasilkom UI's data science competition, with workshops on technical skills and career advice alongside it. I joined the \"How to Win Data Competitions\" workshop to learn how competitive data science works, from approaching a problem to presenting results.",
    skills: ["Data Science", "Competition Strategy", "Machine Learning Workflow"],
    photos: [["assets/achievements/datathon.jpg", "Certificate of participation"]],
  },
  ddp0: {
    cert: true, label: "What I gained",
    title: "DDP0 2026 Mentee",
    org: "Arung 2025 · Fasilkom UI",
    date: "2026",
    desc: "A mentoring program run by Arung, Fasilkom UI's class of 2025, for incoming students. As a mentee, I got guidance from seniors to prepare for life and studies at Fasilkom.",
    skills: ["Programming Foundations", "Peer Learning", "Adapting to Campus Life"],
    photos: [["assets/achievements/ddp0.jpg", "Certificate of appreciation"]],
  },
};

const dialog = document.getElementById("exp-dialog");
if (dialog) {
  const $ = (sel) => dialog.querySelector(sel);
  const img = $(".g-img");
  const full = $(".dialog-full");
  let photos = [], index = 0;

  function showPhoto(i, animate = true) {
    index = (i + photos.length) % photos.length;
    const [src, caption] = photos[index];
    const swap = () => {
      img.src = src;
      img.alt = caption;
      img.classList.remove("fade");
    };
    if (animate) { img.classList.add("fade"); setTimeout(swap, 180); } else swap();
    $(".g-cap").textContent = caption;
    $(".g-dots").innerHTML = photos.map((_, k) => `<span class="${k === index ? "on" : ""}"></span>`).join("");
    $(".g-prev").hidden = $(".g-next").hidden = photos.length < 2;
    if (full) full.href = src;
  }

  // semua yang punya data-exp (kartu experience, kartu achievement, sertifikat kecil di Education)
  document.querySelectorAll("[data-exp]").forEach((cardEl) => {
    cardEl.addEventListener("click", () => {
      const exp = EXPERIENCES[cardEl.dataset.exp];
      if (!exp) return;
      dialog.classList.toggle("cert", !!exp.cert);
      $(".dialog-label").textContent = exp.label || "What I gained";
      $(".dialog-date").textContent = exp.date;
      $("h2").textContent = exp.title;
      $(".dialog-org").textContent = exp.org;
      $(".dialog-desc").textContent = exp.desc;
      $(".chips").innerHTML = exp.skills.map((s) => `<span class="chip">${s}</span>`).join("");
      if (full) full.hidden = !exp.cert; // "lihat ukuran penuh" cuma buat sertifikat
      photos = exp.photos;
      showPhoto(0, false);
      dialog.showModal();
    });
  });

  $(".g-prev").addEventListener("click", () => showPhoto(index - 1));
  $(".g-next").addEventListener("click", () => showPhoto(index + 1));
  $(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showPhoto(index - 1);
    if (e.key === "ArrowRight") showPhoto(index + 1);
  });
}


// ===== 8. Education: klik sekolah = buka/tutup daftar sertifikat =====
document.querySelectorAll(".edu-head").forEach((head) => {
  head.addEventListener("click", () => {
    const open = head.getAttribute("aria-expanded") !== "true";
    const panel = document.getElementById(head.getAttribute("aria-controls"));
    head.setAttribute("aria-expanded", open);
    head.closest(".edu").classList.toggle("open", open);
    // ukur tinggi isi beneran, animasikan ke situ, lalu lepas jadi "auto" biar gak kepotong
    panel.style.height = (open ? 0 : panel.scrollHeight) + "px";
    panel.offsetHeight; // paksa browser ngitung dulu
    panel.style.height = (open ? panel.scrollHeight : 0) + "px";
    clearTimeout(panel._t);
    if (open) panel._t = setTimeout(() => { panel.style.height = "auto"; }, reduceMotion ? 0 : 480);
  });
});

// kilatan biru di section Achievements biar kelihatan
function flashAchievements() {
  const target = document.getElementById("achievements");
  if (!target) return;
  target.classList.remove("flash");
  void target.offsetWidth; // restart animasi
  target.classList.add("flash");
}
// "View more" -> geser ke section Achievements
document.querySelectorAll(".view-more").forEach((link) => {
  link.addEventListener("click", (e) => {
    const target = document.getElementById("achievements");
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", "#achievements");
    flashAchievements();
  });
});
// datang dari halaman lain lewat link ".../experience.html#achievements"
if (location.hash === "#achievements") setTimeout(flashAchievements, 700);


// ===== 9. Baris "› currently ..." yang ngetik & ngehapus sendiri =====
{
  const el = document.querySelector(".type-text");
  if (el && !reduceMotion) {
    const words = JSON.parse(el.dataset.words);
    let w = 0, i = words[0].length, deleting = true;
    const loop = () => {
      const word = words[w];
      let delay;
      if (deleting) {
        i--;
        delay = 32;
        if (i === 0) { deleting = false; w = (w + 1) % words.length; delay = 380; }
      } else {
        i++;
        delay = 65;
        if (i === words[w].length) { deleting = true; delay = 2000; }
      }
      el.textContent = (deleting ? word : words[w]).slice(0, i);
      setTimeout(loop, delay);
    };
    setTimeout(loop, 3200);
  }
}


// ===== 10. Pernyataan besar: kata-katanya nyala satu per satu ngikutin scroll =====
{
  const box = document.querySelector("[data-words-reveal]");
  if (box) {
    // pecah tiap teks jadi <span class="w"> per kata
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    texts.forEach((node) => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
        const span = document.createElement("span");
        span.className = "w";
        span.textContent = part;
        frag.appendChild(span);
      });
      node.replaceWith(frag);
    });
    const words = [...box.querySelectorAll(".w")];
    const update = () => {
      const r = box.getBoundingClientRect();
      const start = innerHeight * 0.88, end = innerHeight * 0.3;
      const t = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      const lit = Math.round(t * words.length);
      words.forEach((w, k) => w.classList.toggle("on", k < lit));
    };
    if (reduceMotion) words.forEach((w) => w.classList.add("on"));
    else { addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update(); }
  }
}


// ===== 11. Quick chat: pesan muncul satu-satu, lengkap dengan titik "lagi ngetik" =====
{
  const chat = document.querySelector("[data-chat]");
  const replay = document.querySelector(".chat-replay");
  if (chat && !reduceMotion) {
    const items = [...chat.querySelectorAll(".msg, .receipt")];
    chat.classList.add("js");
    let run = 0;
    async function play() {
      const id = ++run;
      items.forEach((m) => { m.classList.remove("shown"); m.querySelector(".typing")?.remove(); });
      await sleep(350);
      for (const m of items) {
        if (id !== run) return; // tombol replay dipencet di tengah jalan
        if (m.classList.contains("me")) {
          const dotsEl = document.createElement("span");
          dotsEl.className = "typing";
          dotsEl.innerHTML = "<i></i><i></i><i></i>";
          m.appendChild(dotsEl);
          await sleep(800 + Math.min(900, m.textContent.length * 10));
          dotsEl.remove();
          if (id !== run) return;
        } else {
          await sleep(m.classList.contains("receipt") ? 450 : 650);
        }
        m.classList.add("shown");
      }
    }
    new IntersectionObserver((entries, obs) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      play();
    }, { threshold: 0.35 }).observe(chat);
    if (replay) replay.addEventListener("click", play);
  } else if (replay) replay.hidden = true;
}


// ===== 12. Toolkit "papan sirkuit": gambar jalur dari tiap kartu tool ke chip =====
{
  const circuit = document.querySelector(".circuit");
  if (circuit) {
    const svg = circuit.querySelector(".traces");
    const chip = circuit.querySelector(".cpu");
    // posisi elemen relatif ke .circuit (pakai offset, jadi gak kepengaruh animasi geser/miring)
    const pos = (el) => {
      let x = 0, y = 0, e = el;
      while (e && e !== circuit) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      return { x, y, w: el.offsetWidth, h: el.offsetHeight };
    };
    // jalur siku ala PCB: datar → turun/naik → datar, dengan sudut membulat
    const route = (sx, sy, mx, ex, ey, r) => {
      const dy = ey - sy;
      if (Math.abs(dy) < 1) return `M${sx},${sy} H${ex}`;
      const rr = Math.min(r, Math.abs(dy) / 2, Math.abs(mx - sx), Math.abs(ex - mx));
      const h1 = Math.sign(mx - sx), v = Math.sign(dy), h2 = Math.sign(ex - mx);
      return `M${sx},${sy} H${mx - h1 * rr} Q${mx},${sy} ${mx},${sy + v * rr} V${ey - v * rr} Q${mx},${ey} ${mx + h2 * rr},${ey} H${ex}`;
    };

    function draw() {
      if (getComputedStyle(svg).display === "none") return; // di HP jalurnya disembunyiin
      const c = pos(chip);
      let paths = "", vias = "", k = 0;
      const add = (d, sx, sy, ex, ey, card) => {
        card.dataset.trace = k;
        paths += `<path class="trace" data-trace="${k}" d="${d}"/>` +
                 `<path class="pulse" pathLength="100" style="animation-delay:${(-Math.random() * 2.8).toFixed(2)}s" d="${d}"/>`;
        vias += `<circle class="via" cx="${sx}" cy="${sy}" r="3.5"/><circle class="pin" cx="${ex}" cy="${ey}" r="2.5"/>`;
        k++;
      };
      for (const side of ["left", "right"]) {
        const cards = [...circuit.querySelectorAll(`.bank.${side} .tool`)];
        const n = cards.length;
        cards.forEach((card, i) => {
          const p = pos(card);
          const sx = side === "left" ? p.x + p.w : p.x, sy = p.y + p.h / 2;
          const ex = side === "left" ? c.x : c.x + c.w, ey = c.y + (c.h * (i + 1)) / (n + 1);
          // kartu paling luar beloknya paling dekat chip, biar jalurnya gak saling potong
          const outer = n > 1 ? Math.abs(i - (n - 1) / 2) / ((n - 1) / 2) : 0;
          const mx = sx + (ex - sx) * (0.3 + 0.45 * outer);
          add(route(sx, sy, mx, ex, ey, 14), sx, sy, ex, ey, card);
        });
      }
      circuit.querySelectorAll(".bank.bottom .tool").forEach((card) => {
        const p = pos(card);
        const sx = p.x + p.w / 2, sy = p.y, ex = c.x + c.w / 2, ey = c.y + c.h;
        const midY = (sy + ey) / 2;
        const d = Math.abs(sx - ex) < 1 ? `M${sx},${sy} V${ey}` : `M${sx},${sy} V${midY} H${ex} V${ey}`;
        add(d, sx, sy, ex, ey, card);
      });
      svg.setAttribute("viewBox", `0 0 ${circuit.offsetWidth} ${circuit.offsetHeight}`);
      svg.innerHTML = `<defs><linearGradient id="pulse-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${circuit.offsetWidth}" y2="0">` +
        `<stop offset="0" class="g1"/><stop offset="1" class="g2"/></linearGradient></defs>${paths}${vias}`;
    }

    // hover kartu = jalurnya nyala
    circuit.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".tool");
      svg.querySelectorAll(".trace.hot").forEach((p) => p.classList.remove("hot"));
      if (card) svg.querySelector(`.trace[data-trace="${card.dataset.trace}"]`)?.classList.add("hot");
    });
    circuit.addEventListener("pointerleave", () => svg.querySelectorAll(".trace.hot").forEach((p) => p.classList.remove("hot")));

    let timer;
    addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(draw, 120); });
    addEventListener("load", draw);
    if (document.fonts) document.fonts.ready.then(draw);
    draw();
  }
}


// ===== 13. Pita berjalan: isinya diulang 4x biar gak pernah bolong =====
document.querySelectorAll(".band-track").forEach((track) => {
  track.innerHTML = track.innerHTML.repeat(4);
});


// ===== 14. Scroll: tombol balik ke atas (+ lingkaran progres) & isi garis timeline =====
{
  const toTop = document.createElement("button");
  toTop.className = "to-top glass";
  toTop.type = "button";
  toTop.setAttribute("aria-label", "Back to top");
  toTop.innerHTML = `<svg viewBox="0 0 50 50" aria-hidden="true"><circle class="track" cx="25" cy="25" r="22"/><circle class="prog" cx="25" cy="25" r="22" pathLength="100"/></svg><span aria-hidden="true">↑</span>`;
  document.body.appendChild(toTop);
  toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  const prog = toTop.querySelector(".prog");
  const timeline = document.querySelector(".timeline");
  const items = timeline ? [...timeline.querySelectorAll(".tl-item")] : [];
  let ticking = false;
  function onScroll() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, scrollY / max) : 0;
    prog.style.strokeDashoffset = String(100 - p * 100);
    toTop.classList.toggle("show", scrollY > 500);
    if (timeline) {
      const line = innerHeight * 0.62; // "garis baca" di 62% tinggi layar
      const r = timeline.getBoundingClientRect();
      timeline.style.setProperty("--tl", Math.min(1, Math.max(0, (line - r.top) / r.height)).toFixed(3));
      items.forEach((it) => {
        const b = it.getBoundingClientRect();
        it.classList.toggle("passed", b.top + b.height / 2 < line);
      });
    }
  }
  addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();
}


// ===== 15. Jam lokal Jakarta (footer & contact) =====
{
  const clocks = document.querySelectorAll("[data-clock]");
  const statusEl = document.querySelector("[data-status]");
  if (clocks.length || statusEl) {
    const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Jakarta" });
    const hourFmt = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" });
    const tick = () => {
      const now = new Date();
      clocks.forEach((c) => { c.textContent = timeFmt.format(now) + " WIB"; });
      if (statusEl) {
        const h = Number(hourFmt.format(now));
        statusEl.textContent =
          h < 6 ? "Probably asleep 😴" :
          h < 8 ? "Probably getting ready" :
          h < 17 ? "Probably in class or a meeting" :
          h < 22 ? "Probably online" : "Probably up late, studying";
      }
    };
    tick();
    setInterval(tick, 20000);
  }
}


// ===== 16. Salin email + notifikasi kecil =====
const toast = (() => {
  let el, timer;
  return (msg) => {
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      el.setAttribute("role", "status");
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove("show"), 2200);
  };
})();
document.querySelectorAll("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const text = btn.dataset.copy;
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) { // cadangan buat browser lama
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    toast("Email copied to clipboard ✓");
  });
});


// ===== 17. Form pesan: gak butuh server, langsung buka aplikasi email pengunjung =====
{
  const form = document.querySelector("[data-mailto]");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = String(data.get("name")).trim();
      const topic = data.get("topic") || "Hello";
      const subject = `[Portfolio] ${topic} from ${name}`;
      const body = `${String(data.get("message")).trim()}\n\n${name}`;
      location.href = `mailto:${form.dataset.mailto}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast("Opening your email app…");
    });
  }
}


// ===== 18. Game "Tebak Angka": komputer nebak angka pengunjung pakai binary search =====
{
  const game = document.querySelector("[data-game]");
  if (game) {
    const MIN = 1, MAX = 1000, LIMIT = 10;
    const $g = (s) => game.querySelector(s);
    const stepEl = $g(".mr-step"), guessEl = $g(".mr-guess"), fill = $g(".mr-fill"),
          mark = $g(".mr-mark"), countEl = $g(".mr-count"), hist = $g(".mr-hist");
    let low, high, guess, count, history;

    const pct = (n) => ((n - MIN) / (MAX - MIN)) * 100;
    function paint() {
      fill.style.left = pct(low) + "%";
      fill.style.right = 100 - pct(high) + "%";
      mark.style.left = pct(guess) + "%";
      hist.innerHTML = history.map((h) => `<span>${h}</span>`).join("");
    }
    function next() {
      if (low > high) { // jawaban pengunjung saling bertentangan
        game.dataset.state = "oops";
        stepEl.textContent = "Hmm, some answers don't add up. Want to try again?";
        guessEl.textContent = "?";
        countEl.textContent = `${count} / ${LIMIT} guesses`;
        return;
      }
      guess = Math.floor((low + high) / 2); // selalu ambil angka tengah
      count++;
      stepEl.textContent = `Guess #${count}. Is your number…`;
      guessEl.textContent = guess;
      guessEl.classList.remove("pop"); void guessEl.offsetWidth; guessEl.classList.add("pop");
      countEl.textContent = `${count} / ${LIMIT} guesses · ${high - low + 1} possibilities left`;
      paint();
    }
    const actions = {
      start() {
        low = MIN; high = MAX; count = 0; history = [];
        game.dataset.state = "play";
        next();
      },
      higher() { history.push(`${guess} ↑`); low = guess + 1; next(); },
      lower() { history.push(`${guess} ↓`); high = guess - 1; next(); },
      yes() {
        game.dataset.state = "won";
        stepEl.textContent = `Got it in ${count} ${count === 1 ? "guess" : "guesses"}! 🎯`;
        countEl.textContent = "Binary search never needs more than 10 guesses here, because 2¹⁰ = 1024 ≥ 1000.";
        history.push(`${guess} ✓`);
        low = high = guess;
        paint();
      },
    };
    game.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (btn) actions[btn.dataset.act]();
    });
  }
}


// ===== 19. Buddy: makhluk kecil yang ngintip di atas menu aktif, matanya ngikutin kursor =====
{
  const nav = document.querySelector(".nav");
  const active = nav && nav.querySelector("a.active");
  if (active) {
    const buddy = document.createElement("span");
    buddy.className = "buddy";
    buddy.setAttribute("aria-hidden", "true");
    buddy.innerHTML = '<i class="eye"><b></b></i><i class="eye"><b></b></i>';
    document.body.appendChild(buddy);
    const place = (link) => {
      const r = link.getBoundingClientRect(), n = nav.getBoundingClientRect();
      buddy.style.left = r.left + r.width / 2 + "px";
      buddy.style.top = n.top + "px";
    };
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("pointerenter", () => place(a)));
    nav.addEventListener("pointerleave", () => place(active));
    addEventListener("resize", () => place(active));
    place(active);
    if (document.fonts) document.fonts.ready.then(() => place(active)); // lebar menu berubah setelah font kebuka

    const pupils = buddy.querySelectorAll(".eye b");
    addEventListener("pointermove", (e) => {
      const r = buddy.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const a = Math.atan2(dy, dx), k = Math.min(1, Math.hypot(dx, dy) / 160);
      pupils.forEach((p) => { p.style.translate = `${Math.cos(a) * 2 * k}px ${Math.sin(a) * 2.2 * k}px`; });
    });
  }
}


// ===== 20. Footer: nama raksasa yang nyala di dekat kursor =====
document.querySelectorAll(".site-footer").forEach((foot) => {
  const big = foot.querySelector(".foot-big");
  if (!big || !hasMouse) return;
  foot.addEventListener("pointermove", (e) => {
    const r = big.getBoundingClientRect();
    big.style.setProperty("--fx", e.clientX - r.left + "px");
    big.style.setProperty("--fy", e.clientY - r.top + "px");
  });
});


// ===== 21. Tombol "Save as PDF" di halaman Resume =====
document.querySelectorAll("[data-print]").forEach((btn) => btn.addEventListener("click", () => print()));


runIntro(startReveal);
