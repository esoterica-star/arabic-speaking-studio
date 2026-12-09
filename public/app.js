/* Arabic Speaking Studio with Tahir — site renderer + password-protected editor */

const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const state = { doc: null, version: -1, draft: null, authed: false, reloading: false };

const ICONS = {
  user: '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"/></svg>',
  group:
    '<svg viewBox="0 0 24 24"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.3 0-6 1.7-6 3.8V19h12v-2.2C15 14.7 12.3 13 9 13zm8.5-2A3.5 3.5 0 1 0 17.5 4a3.5 3.5 0 0 0 0 7zm.5 2c-.7 0-1.4.1-2 .3 1.2 1.1 2 2.5 2 4.2V19h4v-2.1c0-2-1.8-3.9-4-3.9z"/></svg>',
  video:
    '<svg viewBox="0 0 24 24"><path d="M3 6h11a2 2 0 0 1 2 2v1.5l4-2.2v9.4l-4-2.2V16a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M4 3h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4V3zm16 0h-4v14h4V3z"/></svg>',
  chat: '<svg viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.7 2 11.3c0 2.6 1.4 4.9 3.7 6.4L5 21l3.6-1.7c1.1.3 2.2.5 3.4.5 5.5 0 10-3.7 10-8.5S17.5 3 12 3z"/></svg>',
};

/* ------------------------------------------------------------------ rendering */

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

// Tapping a phone number should open a WhatsApp chat, not the dialler.
const WHATSAPP_GREETING = "Assalamu alaikum Tahir, I would like to book an Arabic session.";

function contactLink(...values) {
  for (const value of values) {
    const d = digits(value);
    if (d) return `https://wa.me/${d}?text=${encodeURIComponent(WHATSAPP_GREETING)}`;
  }
  return "#contact";
}

function setText(id, value) {
  const el = $(id);
  if (el) el.textContent = value ?? "";
}

function setHidden(id, hidden) {
  const el = $(id);
  if (el) el.classList.toggle("is-hidden", Boolean(hidden));
}

// Blank sections show this neutral line instead of an invented detail.
function emptyNote(text) {
  return `<p class="empty-note">${esc(text)}</p>`;
}

function render(doc) {
  state.doc = doc;
  const brand = doc.brand || {};
  const hero = doc.hero || {};
  const socials = doc.socials || {};

  document.title = `${brand.name || "Arabic Speaking Studio"} ${brand.sub ? "— " + brand.sub : ""}`;
  setText("brandName", brand.name);
  setText("brandSub", brand.sub);
  const logo = $("brandLogo");
  if (logo) logo.src = brand.logo || "/assets/logo.webp";

  const tel = String(brand.phone || "").replace(/\s/g, "");
  setText("topPhoneText", brand.phone);
  const topPhone = $("topPhone");
  if (topPhone) {
    topPhone.href = contactLink(brand.whatsapp, brand.phone);
    topPhone.target = "_blank";
    topPhone.rel = "noopener";
    topPhone.setAttribute("aria-label", `Message ${brand.name || "Tahir"} on WhatsApp`);
  }
  setHidden("topPhone", !digits(brand.whatsapp || brand.phone));

  // hero
  setText("heroEyebrow", hero.eyebrow);
  setText("heroT1", hero.title1);
  setText("heroH1", hero.highlight1);
  setText("heroH2", hero.highlight2);
  setText("heroT2", hero.title2);
  setText("heroText", hero.text);
  setText("heroCta1", hero.ctaPrimary);
  setText("heroCta2", hero.ctaSecondary);
  setText("trialTitle", hero.trialTitle);
  setText("trialButton", hero.trialButton || "Send");
  setText("trialNote", hero.trialNote);
  setHidden("heroEyebrow", !hero.eyebrow);
  setHidden("heroText", !hero.text);
  setHidden("heroCta1", !hero.ctaPrimary);
  setHidden("heroCta2", !hero.ctaSecondary);
  setHidden("trialNote", !hero.trialNote);
  const heroImg = $("heroImage");
  if (heroImg) {
    heroImg.src = hero.image || "/assets/hero.jpg";
    heroImg.alt = `${brand.name || "Arabic studio"} — ${brand.tagline || "spoken Arabic classes"}`;
  }

  // features
  const features = doc.features || [];
  $("featuresList").innerHTML = features.length
    ? features
        .map(
          (f) => `<div class="feature">
        <span class="feature-icon">${ICONS[f.icon] || ICONS.book}</span>
        <div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>
      </div>`
        )
        .join("")
    : emptyNote("Learning formats will be listed here once Tahir confirms them.");

  // batches
  const batches = doc.batches || {};
  setText("batchesEyebrow", batches.eyebrow);
  setText("batchesT1", batches.title1);
  setText("batchesH1", batches.highlight);
  setHidden("batchesEyebrow", !batches.eyebrow);
  setHidden("batchesT1", !batches.title1);
  setHidden("batchesH1", !batches.highlight);
  $("batchesList").innerHTML = batches.items && batches.items.length
    ? batches.items
        .map((b) => {
          const timings = (b.timings || []).map((t) => `<li>${esc(t)}</li>`).join("");
          return `<article class="batch">
            <div class="batch-top ${esc(b.theme || "navy")}">
              <span class="batch-badge">${esc(b.batch)}</span>
              <h3>${esc(b.course)}</h3>
              <p>${esc(b.subtitle)}</p>
              <div class="batch-timebox">
                <strong>Timing</strong>
                <ul>${timings || "<li>Timing to be announced</li>"}</ul>
                <p class="batch-status">${esc(b.status)}</p>
              </div>
            </div>
            <div class="batch-body">
              <p class="who">${esc(b.teacher)}</p>
              <p class="name">${esc(b.title)}</p>
              <p class="meta">Awaiting batch details</p>
              <a class="btn btn-outline btn-sm" href="#trial">Reserve a seat</a>
            </div>
          </article>`;
        })
        .join("")
    : emptyNote("New batch dates will be published here soon.");
  // With no batches confirmed yet the whole section and its links stay hidden.
  const hasBatches = Boolean(batches.items && batches.items.length);
  setHidden("batches", !hasBatches);
  setHidden("navBatches", !hasBatches);
  setHidden("packagesAll", !hasBatches);

  // packages
  const packages = doc.packages || {};
  setText("packagesEyebrow", packages.eyebrow);
  setText("packagesT1", packages.title1);
  setText("packagesH1", packages.highlight);
  setHidden("packagesEyebrow", !packages.eyebrow);
  setHidden("packagesT1", !packages.title1);
  setHidden("packagesH1", !packages.highlight);
  $("packagesList").innerHTML = packages.items && packages.items.length
    ? packages.items
        .map(
          (p) => `<article class="package${p.highlight ? " featured" : ""}">
            <div class="package-head">
              <h3>${esc(p.name)}</h3>
              <p>${esc(p.subtitle)}</p>
              <div class="package-price">${esc(p.price)}</div>
            </div>
            <ul>${(p.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
            <a class="btn ${p.highlight ? "btn-gold" : "btn-primary"}" href="#trial">${esc(p.cta)}</a>
          </article>`
        )
        .join("")
    : emptyNote("Package details will appear here once Tahir confirms them.");

  // countries
  const countries = doc.countries || {};
  setText("countriesEyebrow", countries.eyebrow);
  setText("countriesT1", countries.title1);
  setText("countriesH1", countries.highlight);
  setHidden("countriesEyebrow", !countries.eyebrow);
  setHidden("countriesT1", !countries.title1);
  setHidden("countriesH1", !countries.highlight);
  $("countriesList").innerHTML = countries.items && countries.items.length
    ? countries.items
        .map(
          (c) => `<article class="country">
            <h3><span class="flag">${esc(c.code)}</span>${esc(c.name)}</h3>
            <p>${esc(c.text)}</p>
            <a href="${esc(c.link || "#batches")}">See the course →</a>
          </article>`
        )
        .join("")
    : emptyNote("Country selections will appear here once Tahir confirms them.");

  // stats
  const stats = doc.stats || [];
  $("statsList").innerHTML = stats
    .map(
      (s) => `<div class="stat ${esc(s.color || "navy")}">
        <div class="stat-value">${esc(s.value)}</div>
        <div class="stat-label">${esc(s.label)}</div>
      </div>`
    )
    .join("");
  // No nav link points here, so hide the band until real numbers exist.
  setHidden("stats", !stats.length);

  // faq
  const faq = doc.faq || {};
  setText("faqEyebrow", faq.eyebrow);
  setText("faqTitle", faq.title);
  setText("faqSubtitle", faq.subtitle);
  setHidden("faqEyebrow", !faq.eyebrow);
  setHidden("faqTitle", !faq.title);
  setHidden("faqSubtitle", !faq.subtitle);
  const faqImg = $("faqImage");
  if (faqImg) faqImg.src = faq.image || brand.logo || "/assets/logo.webp";
  $("faqList").innerHTML = (faq.items || [])
    .map(
      (item, i) => `<details class="faq-item"${i === 0 ? " open" : ""}>
        <summary>${esc(item.q)}</summary>
        <p>${esc(item.a)}</p>
      </details>`
    )
    .join("");
  if (!faq.items || !faq.items.length) $("faqList").innerHTML = emptyNote("FAQ will appear here once Tahir adds them.");

  // posts
  const posts = doc.posts || {};
  setText("postsT1", posts.title1);
  setText("postsT2", posts.highlight);
  setHidden("postsT1", !posts.title1);
  setHidden("postsT2", !posts.highlight);
  setText("postsLink", posts.linkLabel);
  $("postsList").innerHTML = (posts.items || []).length
    ? posts.items
        .map(
          (p) => `<article class="post">
            <div class="post-art"><img src="${esc(brand.logo || "/assets/logo.webp")}" alt="" /></div>
            <div class="post-body">
              <span class="post-tag">${esc(p.tag)}</span>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.excerpt)}</p>
              <span class="post-meta">${esc(p.date)} · <a href="${esc(p.link || "#blog")}">Read guide →</a></span>
            </div>
          </article>`
        )
        .join("")
    : emptyNote("New guides and updates will appear here soon.");
  // No posts yet, so the Blog section and its nav link stay hidden.
  const hasPosts = Boolean(posts.items && posts.items.length);
  setHidden("blog", !hasPosts);
  setHidden("navBlog", !hasPosts);

  // reviews (heading and form text; the reviews themselves come from the API)
  const reviews = doc.reviews || {};
  setText("reviewsEyebrow", reviews.eyebrow);
  setText("reviewsT1", reviews.title1);
  setText("reviewsH1", reviews.highlight);
  setText("reviewsSubtitle", reviews.subtitle);
  setText("reviewFormTitle", reviews.formTitle);
  setText("reviewSubmit", reviews.submitLabel || "Post review");
  setText("reviewFormNote", reviews.formNote);
  setHidden("reviewsEyebrow", !reviews.eyebrow);
  setHidden("reviewsT1", !reviews.title1);
  setHidden("reviewsH1", !reviews.highlight);
  setHidden("reviewsSubtitle", !reviews.subtitle);
  setHidden("reviewFormNote", !reviews.formNote);

  // footer
  const footer = doc.footer || {};
  setText("footerPhone", brand.phone || brand.whatsapp);
  const footerPhone = $("footerPhone");
  if (footerPhone) {
    footerPhone.href = contactLink(brand.whatsapp, brand.phone);
    footerPhone.target = "_blank";
    footerPhone.rel = "noopener";
  }
  setHidden("rowPhone", !digits(brand.whatsapp || brand.phone));
  setText("footerAddress", brand.address);
  setHidden("rowAddress", !brand.address);
  setText("footerEmail", brand.email);
  const footerEmail = $("footerEmail");
  if (footerEmail) footerEmail.href = `mailto:${brand.email || ""}`;
  setHidden("rowEmail", !brand.email);
  setText("footerHours", brand.hours);
  setHidden("rowHours", !brand.hours);
  setText("footerNote", brand.footerNote);
  setHidden("footerInfoCol", !brand.footerNote);
  setText("footerCopyright", brand.copyright);
  setText("footerTagline", brand.tagline);
  const socialItems = [
    ["instagram", "Instagram", socials.instagram],
    ["youtube", "YouTube", socials.youtube],
    ["facebook", "Facebook", socials.facebook],
  ].filter(([, , url]) => url);
  $("footerSocial").innerHTML = socialItems
    .map(
      ([, label, url]) =>
        `<li><a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a></li>`
    )
    .join("");
  setHidden("footerSocialCol", !socialItems.length);

  const wa = $("whatsappLink");
  if (wa) {
    wa.href = contactLink(brand.whatsapp, brand.phone);
    wa.setAttribute("aria-label", `Chat with ${brand.name || "us"} on WhatsApp`);
  }
  setHidden("whatsappLink", !digits(brand.whatsapp || brand.phone));
}

/* ---------------------------------------------------------------- load site */

async function loadSite() {
  try {
    const res = await fetch("/api/content", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    state.version = data.version;
    render(data.doc);
  } catch (err) {
    console.error("Could not load site content", err);
  }
}

/* --------------------------------------------------------- live-update poll */

function showToast() {
  const toast = $("updateToast");
  if (!toast || state.reloading) return;
  toast.classList.add("show");
  state.reloading = true;
  setTimeout(() => location.reload(), 2600);
}

async function checkVersion() {
  if (state.version < 0 || state.reloading) return;
  if ($("adminPanel").classList.contains("open")) return;
  try {
    const res = await fetch("/api/version", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (data.version !== state.version) showToast();
  } catch {
    /* offline — try again next time */
  }
}

/* ------------------------------------------------------------------- leads */

function bindTrialForm() {
  const form = $("trial");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = $("trialStatus");
    status.className = "trial-status";
    status.textContent = "Sending…";
    const payload = {
      name: $("leadName").value,
      email: $("leadEmail").value,
      phone: $("leadPhone").value,
    };
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send. Please try again.");
      status.className = "trial-status ok";
      status.textContent = "Thank you! Your message has been sent.";
      form.reset();
    } catch (err) {
      status.className = "trial-status err";
      status.textContent = err.message || "Could not send. Please try again.";
    }
  });
}

/* ------------------------------------------------------------------ reviews */

function reviewStars(rating) {
  const n = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  return "★★★★★".slice(0, n) + "☆☆☆☆☆".slice(0, 5 - n);
}

function reviewCard(review) {
  const when = review.created_at ? new Date(review.created_at).toLocaleDateString() : "";
  const meta = [review.name, review.country, when].filter(Boolean).join(" · ");
  return `<article class="review-card">
    <p class="review-stars" aria-label="${Number(review.rating) || 5} out of 5">${reviewStars(review.rating)}</p>
    <p class="review-text">${esc(review.text)}</p>
    <p class="review-meta">${esc(meta)}</p>
  </article>`;
}

function renderReviews(list) {
  const box = $("reviewsList");
  if (!box) return;
  box.innerHTML = list && list.length
    ? list.map(reviewCard).join("")
    : emptyNote("No reviews yet. Be the first to write one.");
}

async function loadReviews() {
  try {
    const res = await fetch("/api/reviews", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    renderReviews(data.reviews || []);
  } catch (err) {
    console.error("Could not load reviews", err);
    renderReviews([]);
  }
}

function bindReviewForm() {
  const form = $("reviewForm");
  if (!form) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = $("reviewStatus");
    const name = $("reviewName").value.trim();
    const text = $("reviewText").value.trim();
    status.className = "review-status";

    if (name.length < 2) {
      status.className = "review-status err";
      status.textContent = "Please enter your name.";
      $("reviewName").focus();
      return;
    }
    if (text.length < 10) {
      status.className = "review-status err";
      status.textContent = "Please write at least a few words about your lessons.";
      $("reviewText").focus();
      return;
    }

    status.textContent = "Sending…";
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          country: $("reviewCountry").value.trim(),
          rating: Number($("reviewRating").value),
          text,
          website: $("reviewWebsite").value,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send your review. Please try again.");
      form.reset();
      status.className = "review-status ok";
      status.textContent =
        (state.doc && state.doc.reviews && state.doc.reviews.thanks) ||
        "Thank you! Your review is now on this page.";
      loadReviews();
    } catch (err) {
      status.className = "review-status err";
      status.textContent = err.message || "Could not send your review. Please try again.";
    }
  });
}

async function loadReviewsAdmin() {
  const box = $("reviewsAdmin");
  if (!box) return;
  try {
    const res = await fetch("/api/reviews/admin/list", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load reviews.");
    const data = await res.json();
    const list = data.reviews || [];
    if (!list.length) {
      box.innerHTML = '<p class="admin-note">No reviews yet.</p>';
      return;
    }
    box.innerHTML = list
      .map(
        (r) => `<div class="lead">
          <strong>${esc(r.name)}${r.country ? " · " + esc(r.country) : ""}</strong>
          <span>${reviewStars(r.rating)}</span>
          <span>${esc(r.text)}</span>
          <span>${esc(new Date(r.created_at).toLocaleString())}${r.hidden ? " · hidden" : ""}</span>
          <button class="mini" type="button" data-action="hide-review" data-id="${r.id}" data-hidden="${
          r.hidden ? "0" : "1"
        }">${r.hidden ? "Show" : "Hide"}</button>
          <button class="mini danger" type="button" data-action="delete-review" data-id="${r.id}">Delete</button>
        </div>`
      )
      .join("");
  } catch (err) {
    box.innerHTML = `<p class="admin-msg err">${esc(err.message)}</p>`;
  }
}

/* ------------------------------------------------------------- admin editor */

const SCHEMA = [
  {
    title: "Brand, logo & contact",
    note: "These details appear in the header, footer and floating WhatsApp button.",
    fields: [
      { p: "brand.name", l: "Studio name" },
      { p: "brand.sub", l: "Name under the studio (e.g. with Tahir)" },
      { p: "brand.tagline", l: "Tagline (bottom bar / logo line)" },
      { p: "brand.logo", l: "Logo image path or URL", hint: "Default: /assets/logo.webp" },
      { p: "brand.phone", l: "Phone / WhatsApp number (as shown)" },
      {
        p: "brand.whatsapp",
        l: "WhatsApp number for chat buttons (with country code)",
        hint: "Used by the header, footer and floating WhatsApp buttons.",
      },
      { p: "brand.email", l: "Email address" },
      { p: "brand.address", l: "City / address" },
      { p: "brand.hours", l: "Teaching hours" },
      { p: "brand.copyright", l: "Copyright line (footer bar)" },
      { p: "brand.footerNote", l: "Studio info line (footer)" },
    ],
  },
  {
    title: "Social links",
    fields: [
      { p: "socials.instagram", l: "Instagram URL" },
      { p: "socials.youtube", l: "YouTube URL" },
      { p: "socials.facebook", l: "Facebook URL" },
    ],
  },
  {
    title: "Hero (top of the page)",
    fields: [
      { p: "hero.eyebrow", l: "Small line above the headline" },
      { p: "hero.title1", l: "Headline — first word(s)" },
      { p: "hero.highlight1", l: "Headline — gold word(s) 1" },
      { p: "hero.highlight2", l: "Headline — gold word(s) 2" },
      { p: "hero.title2", l: "Headline — last word(s)" },
      { p: "hero.text", l: "Intro paragraph", t: "textarea" },
      { p: "hero.ctaPrimary", l: "Main button text" },
      { p: "hero.ctaSecondary", l: "Second button text" },
      { p: "hero.image", l: "Hero image path or URL", hint: "Default: /assets/hero.jpg" },
      { p: "hero.trialTitle", l: "Trial form heading" },
      { p: "hero.trialButton", l: "Trial form button text" },
      { p: "hero.trialNote", l: "Small note under the trial form" },
    ],
  },
  {
    title: "Learning formats (3 cards)",
    type: "list",
    p: "features",
    item: "format",
    blank: { icon: "book", title: "", text: "" },
    fields: [
      { k: "icon", l: "Icon", t: "select", options: ["user", "group", "video", "book", "chat"] },
      { k: "title", l: "Title" },
      { k: "text", l: "Description", t: "textarea" },
    ],
  },
  {
    title: "Live batches",
    fields: [
      { p: "batches.eyebrow", l: "Small line above the heading" },
      { p: "batches.title1", l: "Heading — plain part" },
      { p: "batches.highlight", l: "Heading — gold part" },
    ],
    type: "list",
    p: "batches.items",
    item: "batch",
    blank: {
      theme: "navy",
      batch: "",
      course: "",
      subtitle: "",
      timings: [],
      status: "",
      teacher: "Tahir",
      title: "",
    },
    fields: [
      { k: "theme", l: "Card colour", t: "select", options: ["navy", "brown", "green", "teal", "plum"] },
      { k: "batch", l: "Batch label" },
      { k: "course", l: "Course name" },
      { k: "subtitle", l: "Subtitle" },
      { k: "timings", l: "Timings (one per line)", t: "lines" },
      { k: "status", l: "Status line (e.g. Admissions open)" },
      { k: "teacher", l: "Teacher name" },
      { k: "title", l: "Card title" },
    ],
  },
  {
    title: "Packages",
    fields: [
      { p: "packages.eyebrow", l: "Small line above the heading" },
      { p: "packages.title1", l: "Heading — plain part" },
      { p: "packages.highlight", l: "Heading — gold part" },
      { p: "packages.viewAll", l: "Top-right button text" },
    ],
    type: "list",
    p: "packages.items",
    item: "package",
    blank: {
      name: "",
      subtitle: "",
      price: "",
      cta: "Enquire",
      highlight: false,
      features: [],
    },
    fields: [
      { k: "name", l: "Package name" },
      { k: "subtitle", l: "Subtitle" },
      { k: "price", l: "Price (include currency)" },
      { k: "cta", l: "Button text" },
      { k: "highlight", l: "Highlight this card", t: "select", options: ["false", "true"] },
      { k: "features", l: "What's included (one per line)", t: "lines" },
    ],
  },
  {
    title: "Countries",
    fields: [
      { p: "countries.eyebrow", l: "Small line above the heading" },
      { p: "countries.title1", l: "Heading — plain part" },
      { p: "countries.highlight", l: "Heading — gold part" },
    ],
    type: "list",
    p: "countries.items",
    item: "country",
    blank: { code: "", name: "", text: "", link: "#contact" },
    fields: [
      { k: "code", l: "Country code (2 letters)" },
      { k: "name", l: "Country name" },
      { k: "text", l: "Description", t: "textarea" },
      { k: "link", l: "Link (e.g. #batches)" },
    ],
  },
  {
    title: "Numbers / stats",
    type: "list",
    p: "stats",
    item: "stat",
    blank: { value: "", label: "", color: "navy" },
    fields: [
      { k: "value", l: "Number (e.g. 120+)" },
      { k: "label", l: "Label" },
      { k: "color", l: "Colour", t: "select", options: ["navy", "teal", "gold", "plum"] },
    ],
  },
  {
    title: "FAQ",
    fields: [
      { p: "faq.eyebrow", l: "Small line above the heading" },
      { p: "faq.title", l: "Heading" },
      { p: "faq.subtitle", l: "Subtitle", t: "textarea" },
      { p: "faq.image", l: "Image next to the FAQ (path or URL)" },
    ],
    type: "list",
    p: "faq.items",
    item: "question",
    blank: { q: "", a: "" },
    fields: [
      { k: "q", l: "Question" },
      { k: "a", l: "Answer", t: "textarea" },
    ],
  },
  {
    title: "Blog posts",
    fields: [
      { p: "posts.title1", l: "Heading — gold part" },
      { p: "posts.highlight", l: "Heading — plain part" },
      { p: "posts.linkLabel", l: "Top-right link text" },
    ],
    type: "list",
    p: "posts.items",
    item: "post",
    blank: {
      tag: "",
      title: "",
      excerpt: "",
      date: "",
      link: "#blog",
    },
    fields: [
      { k: "tag", l: "Category tag" },
      { k: "title", l: "Title" },
      { k: "excerpt", l: "Excerpt", t: "textarea" },
      { k: "date", l: "Date" },
      { k: "link", l: "Link" },
    ],
  },
  {
    title: "Reviews section",
    note: "Students add their own reviews on the page. These fields control the heading and the form text.",
    fields: [
      { p: "reviews.eyebrow", l: "Small line above the heading" },
      { p: "reviews.title1", l: "Heading — plain part" },
      { p: "reviews.highlight", l: "Heading — gold part" },
      { p: "reviews.subtitle", l: "Intro line", t: "textarea" },
      { p: "reviews.formTitle", l: "Review form heading" },
      { p: "reviews.formNote", l: "Small note under the form" },
      { p: "reviews.submitLabel", l: "Review button text" },
      { p: "reviews.thanks", l: "Message shown after a review is sent" },
    ],
  },
];

function getPath(obj, path) {
  return path.split(".").reduce((acc, key) => (acc == null ? acc : acc[key]), obj);
}

function setPath(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    if (cur[key] == null) cur[key] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    cur = cur[key];
  }
  cur[keys[keys.length - 1]] = value;
}

function fieldHtml(path, label, type, value, hint, options) {
  const id = "f_" + path.replace(/[^a-z0-9]/gi, "_");
  if (type === "textarea") {
    return `<div class="field"><label for="${id}">${esc(label)}</label>
      <textarea id="${id}" data-path="${esc(path)}">${esc(value)}</textarea>
      ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}</div>`;
  }
  if (type === "lines") {
    const text = Array.isArray(value) ? value.join("\n") : String(value ?? "");
    return `<div class="field"><label for="${id}">${esc(label)}</label>
      <textarea id="${id}" data-path="${esc(path)}" data-kind="lines">${esc(text)}</textarea>
      ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}</div>`;
  }
  if (type === "select") {
    return `<div class="field"><label for="${id}">${esc(label)}</label>
      <select id="${id}" data-path="${esc(path)}" data-kind="select">
        ${(options || [])
          .map((o) => `<option value="${esc(o)}"${String(value) === o ? " selected" : ""}>${esc(o)}</option>`)
          .join("")}
      </select></div>`;
  }
  return `<div class="field"><label for="${id}">${esc(label)}</label>
    <input id="${id}" type="text" data-path="${esc(path)}" value="${esc(value)}" />
    ${hint ? `<div class="hint">${esc(hint)}</div>` : ""}</div>`;
}

function sectionHtml(section, index) {
  let body = "";
  (section.fields || []).forEach((f) => {
    if (!f.p) return;
    body += fieldHtml(f.p, f.l, f.t, getPath(state.draft, f.p), f.hint, f.options);
  });

  if (section.type === "list") {
    const list = getPath(state.draft, section.p) || [];
    body += list
      .map((item, i) => {
        const fields = section.fields
          .map((f) => {
            const path = `${section.p}.${i}.${f.k}`;
            return fieldHtml(path, f.l, f.t, getPath(state.draft, path), f.hint, f.options);
          })
          .join("");
        return `<div class="item-card">
          <div class="item-head">
            <span>${esc(section.item)} ${i + 1}</span>
            <span>
              <button class="mini" type="button" data-action="up" data-list="${esc(section.p)}" data-index="${i}" title="Move up">↑</button>
              <button class="mini" type="button" data-action="down" data-list="${esc(section.p)}" data-index="${i}" title="Move down">↓</button>
              <button class="mini danger" type="button" data-action="remove" data-list="${esc(section.p)}" data-index="${i}" title="Delete">✕</button>
            </span>
          </div>
          ${fields}
        </div>`;
      })
      .join("");
    body += `<button class="mini" type="button" data-action="add" data-list="${esc(section.p)}">+ Add ${esc(
      section.item
    )}</button>`;
  }

  return `<details class="admin-group"${index < 2 ? " open" : ""}>
    <summary>${esc(section.title)}</summary>
    ${section.note ? `<p class="admin-note">${esc(section.note)}</p>` : ""}
    ${body}
  </details>`;
}

function renderEditor() {
  const body = $("adminBody");
  const draft = state.draft || state.doc || {};
  state.draft = draft;
  body.innerHTML = `
    <p class="admin-note">
      Edit any field and press <strong>Save changes</strong>. The public page updates for
      everyone as soon as they reload — no re-publishing needed.
    </p>
    ${SCHEMA.map((s, i) => sectionHtml(s, i)).join("")}

    <details class="admin-group">
      <summary>Enquiries (free trial form)</summary>
      <div id="leadsList"><p class="admin-note">Loading…</p></div>
    </details>

    <details class="admin-group">
      <summary>Reviews from students</summary>
      <p class="admin-note">Reviews appear on the page as soon as a student sends one. Hide or delete any review here.</p>
      <div id="reviewsAdmin"><p class="admin-note">Loading…</p></div>
    </details>

    <details class="admin-group">
      <summary>Admin password</summary>
      <div class="field"><label for="pwCurrent">Current password</label>
        <input id="pwCurrent" type="password" autocomplete="current-password" /></div>
      <div class="field"><label for="pwNext">New password (8+ characters)</label>
        <input id="pwNext" type="password" autocomplete="new-password" /></div>
      <button class="mini" type="button" data-action="password">Update password</button>
      <p class="admin-msg" id="pwMsg"></p>
    </details>

    <div class="admin-actions">
      <button class="btn btn-primary" type="button" data-action="save">Save changes</button>
      <button class="btn btn-outline" type="button" data-action="logout">Sign out</button>
    </div>
    <p class="admin-msg" id="saveMsg"></p>
  `;
  $("adminStatus").textContent = "Signed in — edits go live for everyone";
  loadLeads();
  loadReviewsAdmin();
}

function renderLogin(configured) {
  $("adminStatus").textContent = "Password required";
  $("adminBody").innerHTML = `
    <p class="admin-note">
      ${
        configured
          ? "Enter the site password to edit every section of this page."
          : "No admin password is configured on the server yet. Set the ADMIN_PASSWORD secret, then try again."
      }
    </p>
    <form id="loginForm">
      <div class="field"><label for="loginPw">Password</label>
        <input id="loginPw" type="password" autocomplete="current-password" required />
      </div>
      <button class="btn btn-primary" type="submit">Unlock editor</button>
    </form>
    <p class="admin-msg" id="loginMsg"></p>
  `;
  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const msg = $("loginMsg");
    msg.className = "admin-msg";
    msg.textContent = "Checking…";
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: $("loginPw").value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not sign in.");
      state.authed = true;
      const content = await fetch("/api/content", { cache: "no-store" }).then((r) => r.json());
      state.draft = structuredClone(content.doc);
      renderEditor();
    } catch (err) {
      msg.className = "admin-msg err";
      msg.textContent = err.message;
    }
  });
}

async function loadLeads() {
  const box = $("leadsList");
  if (!box) return;
  try {
    const res = await fetch("/api/leads", { cache: "no-store" });
    if (!res.ok) throw new Error("Could not load enquiries.");
    const data = await res.json();
    if (!data.leads || !data.leads.length) {
      box.innerHTML = '<p class="admin-note">No free trial enquiries yet.</p>';
      return;
    }
    box.innerHTML = data.leads
      .map(
        (lead) => `<div class="lead">
          <strong>${esc(lead.name)}</strong>
          <span>${esc(lead.email)}</span>
          <span>${esc(lead.phone)}</span>
          <span>${esc(new Date(lead.created_at).toLocaleString())}</span>
          <button class="mini danger" type="button" data-action="delete-lead" data-id="${lead.id}">Delete</button>
        </div>`
      )
      .join("");
  } catch (err) {
    box.innerHTML = `<p class="admin-msg err">${esc(err.message)}</p>`;
  }
}

async function openAdmin() {
  $("adminPanel").classList.add("open");
  $("adminPanel").setAttribute("aria-hidden", "false");
  $("adminScrim").hidden = false;
  $("adminBody").innerHTML = '<p class="admin-note">Loading…</p>';
  try {
    const session = await fetch("/api/session", { cache: "no-store" }).then((r) => r.json());
    state.authed = Boolean(session.authed);
    if (!state.authed) return renderLogin(Boolean(session.configured));
    const content = await fetch("/api/content", { cache: "no-store" }).then((r) => r.json());
    state.draft = structuredClone(content.doc);
    renderEditor();
  } catch {
    $("adminBody").innerHTML =
      '<p class="admin-msg err">Could not reach the server. Please try again.</p>';
  }
}

function closeAdmin() {
  $("adminPanel").classList.remove("open");
  $("adminPanel").setAttribute("aria-hidden", "true");
  $("adminScrim").hidden = true;
}

function bindAdmin() {
  $("adminOpen").addEventListener("click", openAdmin);
  $("adminClose").addEventListener("click", closeAdmin);
  $("adminScrim").addEventListener("click", closeAdmin);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAdmin();
  });

  const body = $("adminBody");

  body.addEventListener("input", (event) => {
    const el = event.target;
    const path = el.dataset && el.dataset.path;
    if (!path || !state.draft) return;
    let value = el.value;
    if (el.dataset.kind === "lines") value = el.value.split("\n").map((s) => s.trim()).filter(Boolean);
    if (el.dataset.kind === "select" && (value === "true" || value === "false")) value = value === "true";
    setPath(state.draft, path, value);
  });
  body.addEventListener("change", (event) => {
    const el = event.target;
    if (el.tagName === "SELECT" && el.dataset.path && state.draft) {
      let value = el.value;
      if (value === "true" || value === "false") value = value === "true";
      setPath(state.draft, el.dataset.path, value);
    }
  });

  body.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;

    if (action === "add" || action === "remove" || action === "up" || action === "down") {
      const listPath = btn.dataset.list;
      const list = getPath(state.draft, listPath);
      if (!Array.isArray(list)) return;
      const index = Number(btn.dataset.index);
      const section = SCHEMA.find((s) => s.p === listPath);
      if (action === "add") {
        list.push(structuredClone(section && section.blank ? section.blank : {}));
      } else if (action === "remove") {
        if (!confirm("Delete this item?")) return;
        list.splice(index, 1);
      } else if (action === "up" && index > 0) {
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
      } else if (action === "down" && index < list.length - 1) {
        [list[index + 1], list[index]] = [list[index], list[index + 1]];
      }
      const scroll = body.scrollTop;
      renderEditor();
      body.scrollTop = scroll;
      return;
    }

    if (action === "save") {
      const msg = $("saveMsg");
      msg.className = "admin-msg";
      msg.textContent = "Saving…";
      try {
        const res = await fetch("/api/content", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(state.draft),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not save.");
        state.version = data.version;
        state.doc = structuredClone(state.draft);
        render(state.doc);
        msg.className = "admin-msg ok";
        msg.textContent = "Saved. The live page now shows these changes — visitors get them on reload.";
      } catch (err) {
        msg.className = "admin-msg err";
        msg.textContent = err.message;
      }
      return;
    }

    if (action === "logout") {
      await fetch("/api/logout", { method: "POST" });
      state.authed = false;
      state.draft = null;
      renderLogin(true);
      return;
    }

    if (action === "delete-lead") {
      await fetch("/api/leads/" + btn.dataset.id, { method: "DELETE" });
      loadLeads();
      return;
    }

    if (action === "delete-review") {
      if (!confirm("Delete this review?")) return;
      await fetch("/api/reviews/" + btn.dataset.id, { method: "DELETE" });
      loadReviewsAdmin();
      loadReviews();
      return;
    }

    if (action === "hide-review") {
      await fetch("/api/reviews/admin/hide", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: Number(btn.dataset.id), hidden: btn.dataset.hidden === "1" }),
      });
      loadReviewsAdmin();
      loadReviews();
      return;
    }

    if (action === "password") {
      const msg = $("pwMsg");
      msg.className = "admin-msg";
      msg.textContent = "Updating…";
      try {
        const res = await fetch("/api/password", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ current: $("pwCurrent").value, next: $("pwNext").value }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Could not update the password.");
        msg.className = "admin-msg ok";
        msg.textContent = "Password updated. Use the new one next time.";
        $("pwCurrent").value = "";
        $("pwNext").value = "";
      } catch (err) {
        msg.className = "admin-msg err";
        msg.textContent = err.message;
      }
    }
  });
}

/* --------------------------------------------------------------------- init */

/* Keep in-page anchors clear of the sticky header, and make every
   "Book a session" button land on the form with the first field focused. */
function measureAnchorOffset() {
  const bar = document.querySelector(".topbar");
  const height = bar ? bar.getBoundingClientRect().height : 0;
  document.documentElement.style.setProperty("--anchor-offset", `${Math.round(height + 16)}px`);
}

function promptTrialForm() {
  const card = $("trial");
  if (!card) return;
  card.scrollIntoView({ block: "center" });
  const first = $("leadName");
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 320);
  card.classList.remove("is-prompted");
  void card.offsetWidth;
  card.classList.add("is-prompted");
}

function bindAnchors() {
  measureAnchorOffset();
  window.addEventListener("resize", measureAnchorOffset);
  document.addEventListener("click", (event) => {
    const link = event.target.closest && event.target.closest('a[href^="#"]');
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    // Sections hidden for lack of content must not be scrolled to.
    if (target.closest(".is-hidden")) {
      event.preventDefault();
      return;
    }
    if (id === "trial") {
      event.preventDefault();
      promptTrialForm();
      history.replaceState(null, "", "#trial");
    }
  });
}

function bindMenu() {
  const btn = $("menuBtn");
  const nav = $("nav");
  if (!btn || !nav) return;
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  nav.addEventListener("click", (event) => {
    if (event.target.tagName === "A") {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    }
  });
}

$("refreshNow").addEventListener("click", () => location.reload());

bindMenu();
bindAnchors();
bindTrialForm();
bindReviewForm();
bindAdmin();
loadReviews();
loadSite().then(() => {
  setTimeout(checkVersion, 8000);
  setInterval(checkVersion, 20000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkVersion();
  });
});
