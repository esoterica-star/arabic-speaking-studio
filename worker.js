/**
 * Arabic Speaking Studio with Tahir
 * Cloudflare Worker: serves the static site and a small JSON API that stores
 * the editable site content in D1, so every edit is live for every visitor.
 */

const COOKIE = "studio_session";
const SESSION_TTL = 60 * 60 * 24 * 7; // 7 days
const MAX_DOC_BYTES = 300 * 1024;

/* ---------------------------------------------------------------- content */

// Bump CONTENT_SCHEMA whenever DEFAULT_CONTENT changes shape or copy: a stored
// draft that still holds old placeholder content is then replaced once.
const CONTENT_SCHEMA = 3;

// Only details Tahir has confirmed belong here, taken from the client brief he
// submitted (06 Dec 2026). Sections he has not answered yet stay blank and show
// a neutral "to be confirmed" note rather than an invented detail.
const DEFAULT_CONTENT = {
  schema: CONTENT_SCHEMA,
  brand: {
    name: "Arabic Speaking Studio",
    sub: "with Tahir",
    tagline: "Learn — Communicate — Grow",
    logo: "/assets/logo.webp",
    phone: "+966 599 814 787",
    email: "reviewedbythesea@gmail.com",
    whatsapp: "+966 599 814 787",
    address: "",
    hours: "",
    footerNote: "",
    copyright: "© 2026 Arabic Speaking Studio with Tahir. All rights reserved.",
  },
  socials: {
    youtube: "",
    facebook: "",
    instagram: "",
  },
  hero: {
    eyebrow: "Arabic Speaking Studio with Tahir",
    title1: "Learn",
    highlight1: "Spoken Gulf",
    title2: "Arabic",
    highlight2: "",
    text: "Online spoken Arabic lessons in the Saudi dialect with Tahir Abdul Hameed — for everyday conversation and for work in Saudi Arabia and the Gulf.",
    ctaPrimary: "Book a session",
    ctaSecondary: "See programmes",
    image: "/assets/hero.jpg",
    trialTitle: "Book a session",
    trialButton: "Send",
    trialNote: "Send your details and Tahir will reply on WhatsApp to arrange your session.",
  },
  features: [
    {
      icon: "user",
      title: "Born and raised in Saudi Arabia",
      text: "Tahir Abdul Hameed grew up in Saudi Arabia, with a strong command of Arabic and a good understanding of the Saudi dialect. He teaches in Arabic, Urdu and English.",
    },
    {
      icon: "chat",
      title: "Practical, spoken Arabic",
      text: "Online classes built around real conversation — from introducing yourself to advanced, industry-specific topics, with the vocabulary and confidence to say what you mean.",
    },
    {
      icon: "group",
      title: "For Urdu and Hindi speakers",
      text: "Especially useful if you are building a career in Saudi Arabia or the Gulf, or already live here and want stronger communication and better career prospects.",
    },
  ],
  batches: {
    eyebrow: "Schedule",
    title1: "Live",
    highlight: "Batches",
    items: [],
  },
  packages: {
    eyebrow: "Programmes",
    title1: "Our",
    highlight: "Packages",
    viewAll: "",
    items: [
      {
        name: "One-to-One Session",
        subtitle: "Online · 45 minutes",
        price: "SAR 25 per session",
        cta: "Book a session",
        highlight: false,
        features: [
          "Personalised one-to-one online session",
          "Focused on speaking Arabic confidently",
          "From self-introductions to advanced, industry-specific topics",
          "Build vocabulary and express your ideas clearly",
          "45 minutes per session",
        ],
      },
      {
        name: "Arabic Fluency Accelerator",
        subtitle: "3-month programme · twice a week · 45 minutes per session",
        price: "SAR 500 full package",
        cta: "Book a session",
        highlight: true,
        features: [
          "Two personalised sessions every week",
          "Structured three-month spoken Arabic programme",
          "Builds vocabulary and conversational skills step by step",
          "Everyday and professional situations",
          "Saudi dialect, online one-to-one",
        ],
      },
    ],
  },
  countries: {
    eyebrow: "",
    title1: "Who This Is",
    highlight: "For",
    items: [
      {
        code: "GCC",
        name: "Moving to the Gulf",
        text: "Learning Arabic before you arrive gives you a valuable advantage when you start work in Saudi Arabia or the Gulf.",
        link: "#packages",
      },
      {
        code: "KSA",
        name: "Living in Saudi Arabia",
        text: "Already here? Strengthen your communication skills, expand your career prospects and improve your chances of better employment.",
        link: "#packages",
      },
      {
        code: "PK",
        name: "Urdu and Hindi speakers",
        text: "Lessons are designed especially for Urdu and Hindi speakers, taught in Arabic, Urdu or English.",
        link: "#packages",
      },
    ],
  },
  stats: [],
  faq: {
    eyebrow: "FAQ",
    title: "Frequently Asked Questions",
    subtitle: "Common questions about lessons and booking.",
    image: "/assets/logo.webp",
    items: [
      {
        q: "Who are the lessons for?",
        a: "They are especially designed for Urdu and Hindi speakers building a career in Saudi Arabia or the Gulf, and for anyone already living there who wants to communicate more confidently.",
      },
      {
        q: "Which dialect do you teach?",
        a: "Spoken Saudi Arabic — the Saudi dialect, as used in everyday conversation and at work.",
      },
      {
        q: "How are the lessons taught?",
        a: "Online, one-to-one. Sessions focus on speaking, and are tailored to your level and the situations you need Arabic for.",
      },
      {
        q: "How long is a session?",
        a: "Each session is 45 minutes. The Arabic Fluency Accelerator programme runs twice a week for three months.",
      },
      {
        q: "What does it cost?",
        a: "SAR 25 per one-to-one session, or SAR 500 for the full three-month Arabic Fluency Accelerator programme.",
      },
      {
        q: "Which languages can I learn in?",
        a: "Tahir teaches in Arabic, Urdu and English, so explanations are always given in a language you understand.",
      },
      {
        q: "Do you offer a free trial lesson?",
        a: "No. Sessions are paid, starting at SAR 25 for a single one-to-one session.",
      },
      {
        q: "How do I book a session?",
        a: "Message Tahir on WhatsApp at +966 599 814 787, or send your details through the form on this page and he will reply to arrange your session.",
      },
    ],
  },
  posts: {
    title1: "Latest",
    highlight: "Updates",
    linkLabel: "",
    items: [],
  },
  reviews: {
    eyebrow: "Student reviews",
    title1: "What Our",
    highlight: "Students Say",
    subtitle: "Reviews written by students who learn with Tahir. Anyone can add one — it appears on this page straight away.",
    formTitle: "Leave a review",
    formNote: "Your name and review are public. Please write about your lessons only.",
    submitLabel: "Post review",
    thanks: "Thank you! Your review is now on this page.",
  },
  footer: {},
};

/* --------------------------------------------------------- discovery forms */

// Each form is data only, so a new client form can be added here later without
// touching the worker routes, the public page or the admin dashboard.
const DISCOVERY_FORMS = {
  "arabic-academy": {
    title: "Arabic Academy Website — Information Form",
    intro:
      "Hi! To help me build your website accurately, please fill in the details below. If you're unsure about anything, you can leave it blank and we can discuss it later.",
    sections: [
      {
        id: "business",
        title: "Business information",
        questions: [
          { id: "academyName", label: "Academy / business name", type: "text", required: true },
          {
            id: "yourName",
            label: "Your name (as you'd like it displayed on the website)",
            type: "text",
            required: true,
          },
          {
            id: "intro",
            label: "Short introduction about yourself and your experience teaching Arabic",
            type: "textarea",
            help: "A few lines is perfect — this is often reused as your About section.",
          },
          {
            id: "languages",
            label: "Which languages do you speak?",
            type: "text",
            placeholder: "Arabic, Urdu, English…",
          },
          { id: "location", label: "Where are you based?", type: "text" },
          {
            id: "audience",
            label: "Who are your lessons designed for?",
            type: "textarea",
            help: "Expats, beginners, professionals, travellers, people living in the Gulf…",
          },
        ],
      },
      {
        id: "contact",
        title: "Contact information",
        note: "Please provide the exact details you want customers to use.",
        questions: [
          {
            id: "whatsapp",
            label: "WhatsApp number (including country code)",
            type: "tel",
            required: true,
            placeholder: "+971 50 123 4567",
          },
          { id: "phone", label: "Phone number, if different", type: "tel" },
          {
            id: "email",
            label: "Business email",
            type: "email",
            required: true,
            placeholder: "you@example.com",
          },
          {
            id: "address",
            label: "Location or business address, if you want it displayed",
            type: "text",
          },
        ],
      },
      {
        id: "social",
        title: "Social media links",
        note: "Please paste the full links to the accounts you want displayed on your website. Leave blank anything you don't use.",
        questions: [
          { id: "instagram", label: "Instagram", type: "url", placeholder: "https://instagram.com/…" },
          { id: "facebook", label: "Facebook", type: "url", placeholder: "https://facebook.com/…" },
          { id: "tiktok", label: "TikTok", type: "url", placeholder: "https://tiktok.com/@…" },
          { id: "youtube", label: "YouTube", type: "url", placeholder: "https://youtube.com/@…" },
          { id: "linkedin", label: "LinkedIn", type: "url", placeholder: "https://linkedin.com/in/…" },
          { id: "other", label: "Other", type: "text", placeholder: "Any other link or handle" },
        ],
      },
      {
        id: "programmes",
        title: "Arabic programmes / courses",
        note: "Please list every programme you currently offer. You can add as many as you need.",
        repeat: {
          itemLabel: "Programme",
          addLabel: "Add another programme",
          fields: [
            { id: "name", label: "Programme name", type: "text", required: true },
            {
              id: "audience",
              label: "Who is it for?",
              type: "text",
              help: "Complete beginners, people moving to Saudi Arabia, professionals, travellers…",
            },
            { id: "learnings", label: "What will students learn?", type: "textarea", help: "" },
            { id: "difference", label: "What makes this programme different?", type: "textarea", help: "" },
            {
              id: "teaching",
              label: "How are lessons taught?",
              type: "text",
              help: "Private conversations, group sessions, practical scenarios…",
            },
            { id: "format", label: "Lesson format", type: "text", help: "Online, in person, live sessions…" },
            { id: "duration", label: "Programme duration", type: "text", help: "e.g. 3 months / 12 weeks" },
            { id: "frequency", label: "Lesson frequency and length", type: "text", help: "e.g. twice a week, 60 minutes" },
            { id: "price", label: "Price / available packages", type: "text" },
            { id: "notes", label: "Any other important details", type: "textarea" },
          ],
        },
        footer:
          "You can also send any existing course descriptions, brochures or notes. They don't need to be professionally written.",
      },
      {
        id: "booking",
        title: "Class booking & enquiries",
        note: "I understand that students will arrange their classes through WhatsApp.",
        questions: [
          {
            id: "directWhatsapp",
            label: "Should customers contact you directly through WhatsApp to book classes?",
            type: "select",
            options: ["Yes", "No", "Not sure yet"],
          },
          {
            id: "websiteForm",
            label: "Would you like a website form where customers first select their preferred programme and submit their details before being directed to WhatsApp?",
            type: "select",
            options: ["Yes", "No", "Not sure yet"],
          },
          {
            id: "formInfo",
            label: "If yes, what information should the form collect?",
            type: "textarea",
            help: "Name, country, selected programme, Arabic level, preferred schedule, questions…",
          },
          {
            id: "trial",
            label: "Do you offer free trial lessons or introductory sessions?",
            type: "select",
            options: ["Yes", "No", "Not sure yet"],
          },
          {
            id: "availability",
            label: "Are there particular days or times when you are available?",
            type: "textarea",
          },
        ],
      },
      {
        id: "branding",
        title: "Website content & branding",
        questions: [
          {
            id: "logo",
            label: "Do you already have a logo?",
            type: "select",
            options: ["Yes — I can send it", "No — I need one designed", "Not sure"],
          },
          { id: "colors", label: "Do you have preferred website colours?", type: "text", placeholder: "e.g. deep green and gold" },
          {
            id: "photos",
            label: "Do you have professional photos of yourself that you'd like to use?",
            type: "select",
            options: ["Yes", "No", "Maybe later"],
          },
          {
            id: "testimonials",
            label: "Do you have any student reviews or testimonials?",
            type: "select",
            options: ["Yes", "No", "I can collect some"],
          },
          {
            id: "likedSites",
            label: "Are there any websites you like besides the reference website you shared?",
            type: "textarea",
            placeholder: "Paste one or two links",
          },
          {
            id: "referenceNotes",
            label: "Is there anything from the reference website you specifically want included or avoided?",
            type: "textarea",
          },
        ],
      },
      {
        id: "final",
        title: "Final details",
        questions: [
          {
            id: "mainGoal",
            label: "What is the main thing you want visitors to do after viewing your website?",
            type: "textarea",
            required: true,
          },
          {
            id: "anythingElse",
            label: "Is there anything else you want customers to know about your teaching style, experience or programmes?",
            type: "textarea",
          },
        ],
      },
    ],
    closing:
      "Thank you! This information will help me organise your programmes clearly and create a website that makes it easy for potential students to understand their options and get in touch.",
  },
};

/* ------------------------------------------------------------------- utils */

const enc = new TextEncoder();
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

function hexToBytes(h) {
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.substr(i * 2, 2), 16);
  return out;
}

function randomHex(bytes = 16) {
  return hex(crypto.getRandomValues(new Uint8Array(bytes)));
}

function sameString(a, b) {
  const x = String(a ?? "");
  const y = String(b ?? "");
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

async function pbkdf2(password, saltHex, iterations = 100000) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations, hash: "SHA-256" },
    key,
    256
  );
  return hex(bits);
}

async function hmac(data, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function readCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

function cookieHeader(request, value, maxAge) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function sameOrigin(request) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return false;
    } catch {
      return false;
    }
  }
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  return true;
}

/* ----------------------------------------------------------------- database */

let schemaReady = null;
const loginAttempts = new Map();

async function db(env) {
  if (!env.DB) return null;
  if (!schemaReady || schemaReady.__failed) {
    schemaReady = env.DB.batch([
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS content (id TEXT PRIMARY KEY, doc TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL)"
      ),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)"),
      env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL)"
      ),
      env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS discovery_submissions (
           id TEXT PRIMARY KEY,
           form_id TEXT NOT NULL,
           form_title TEXT NOT NULL,
           client_name TEXT NOT NULL,
           email TEXT,
           phone TEXT,
           answers TEXT NOT NULL,
           submitted_at TEXT NOT NULL,
           status TEXT NOT NULL DEFAULT 'new'
         )`
      ),
      env.DB.prepare(
        "CREATE INDEX IF NOT EXISTS discovery_submissions_submitted_at ON discovery_submissions(submitted_at DESC)"
      ),
      env.DB.prepare(
        `CREATE TABLE IF NOT EXISTS reviews (
           id INTEGER PRIMARY KEY AUTOINCREMENT,
           name TEXT NOT NULL,
           country TEXT,
           rating INTEGER NOT NULL DEFAULT 5,
           text TEXT NOT NULL,
           hidden INTEGER NOT NULL DEFAULT 0,
           created_at TEXT NOT NULL
         )`
      ),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS reviews_created_at ON reviews(created_at DESC)"),
    ])
      .then(() => undefined)
      .catch((err) => {
        schemaReady = { __failed: true };
        throw err;
      });
  }
  await schemaReady;
  return env.DB;
}

async function getSetting(env, key) {
  const database = await db(env);
  if (!database) return null;
  const row = await database.prepare("SELECT value FROM settings WHERE key = ?").bind(key).first();
  return row ? row.value : null;
}

async function putSetting(env, key, value) {
  const database = await db(env);
  if (!database) return;
  await database
    .prepare("INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(key, value)
    .run();
}

async function sessionSecret(env) {
  let secret = await getSetting(env, "session_secret");
  if (!secret) {
    secret = randomHex(32);
    await putSetting(env, "session_secret", secret);
  }
  return secret;
}

function mergeDeep(base, patch) {
  if (Array.isArray(patch)) return patch;
  if (patch && typeof patch === "object") {
    const safeBase =
      base && typeof base === "object" && !Array.isArray(base) ? base : {};
    const out = { ...safeBase };
    for (const [key, value] of Object.entries(patch)) out[key] = mergeDeep(out[key], value);
    return out;
  }
  return patch === undefined ? base : patch;
}

async function getContent(env) {
  const database = await db(env);
  if (!database) return { version: 0, doc: DEFAULT_CONTENT };
  const row = await database
    .prepare("SELECT doc, version FROM content WHERE id = 'site'")
    .first();
  if (!row) return { version: 0, doc: DEFAULT_CONTENT };
  let doc = null;
  try {
    doc = JSON.parse(row.doc);
  } catch {
    doc = null;
  }
  // A document saved before CONTENT_SCHEMA still holds the invented placeholder
  // content. Replace it once with the blanks above and bump the version so any
  // visitor with the old page open reloads onto the cleaned copy.
  if (!doc || doc.schema !== CONTENT_SCHEMA) {
    await database
      .prepare("UPDATE content SET doc = ?, version = version + 1, updated_at = ? WHERE id = 'site'")
      .bind(JSON.stringify(DEFAULT_CONTENT), new Date().toISOString())
      .run();
    const fresh = await database
      .prepare("SELECT version FROM content WHERE id = 'site'")
      .first();
    return { version: fresh ? fresh.version : row.version + 1, doc: DEFAULT_CONTENT };
  }
  return { version: row.version, doc: mergeDeep(DEFAULT_CONTENT, doc) };
}

async function isAuthed(request, env) {
  const token = readCookie(request, COOKIE);
  if (!token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig) return false;
  if (Number(exp) * 1000 < Date.now()) return false;
  const secret = await sessionSecret(env);
  const expected = await hmac(`admin.${exp}`, secret);
  return sameString(sig, expected);
}

async function sha256(text) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

async function passwordRecord(env) {
  const raw = await getSetting(env, "password");
  // The ADMIN_PASSWORD secret is the source of truth: changing it in the
  // dashboard replaces the stored hash, so a forgotten password can be reset
  // without database access.
  const tag = env.ADMIN_PASSWORD ? await sha256(env.ADMIN_PASSWORD) : "";
  if (raw) {
    try {
      const rec = JSON.parse(raw);
      // Cloudflare crypto only supports PBKDF2 up to 100k iterations, so an
      // older record with more iterations is unusable and is rebuilt below.
      if (rec && rec.salt && rec.hash && Number(rec.iter) <= 100000) {
        if (!tag || rec.tag === tag) return rec;
      }
    } catch {
      /* fall through and rebuild */
    }
  }
  if (!env.ADMIN_PASSWORD) return null;
  const salt = randomHex(16);
  const iter = 100000;
  const rec = { salt, iter, tag, hash: await pbkdf2(env.ADMIN_PASSWORD, salt, iter) };
  await putSetting(env, "password", JSON.stringify(rec));
  return rec;
}

/* -------------------------------------------------------- discovery utils */

const DISCOVERY_MAX_BYTES = 120 * 1024;
const DISCOVERY_MAX_REPEAT = 12;
const DISCOVERY_MIN_FILL_MS = 3000;

function cleanText(value, max = 4000) {
  if (value === undefined || value === null) return "";
  return String(value).replace(/\r\n/g, "\n").trim().slice(0, max);
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
}

function normaliseUrl(value) {
  const raw = cleanText(value, 400);
  if (!raw) return "";
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, "")}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) return null;
    return url.toString().slice(0, 400);
  } catch {
    return null;
  }
}

/** Validate and normalise a submission against the form definition. */
function validateAnswers(form, raw) {
  const errors = {};
  const answers = {};
  const input = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};

  for (const section of form.sections) {
    const sectionInput = input[section.id];

    if (section.repeat) {
      const rows = Array.isArray(sectionInput) ? sectionInput.slice(0, DISCOVERY_MAX_REPEAT) : [];
      const cleanedRows = [];
      for (const row of rows) {
        const out = {};
        let hasValue = false;
        for (const field of section.repeat.fields) {
          const value = cleanText(row ? row[field.id] : "", field.type === "textarea" ? 4000 : 400);
          out[field.id] = value;
          if (value) hasValue = true;
        }
        if (hasValue) cleanedRows.push(out);
      }

      cleanedRows.forEach((row, index) => {
        if (!row.name) errors[`${section.id}.${index}.name`] = "Please add the programme name.";
      });
      answers[section.id] = cleanedRows;
      continue;
    }

    const valueBag = sectionInput && typeof sectionInput === "object" ? sectionInput : {};
    const out = {};
    for (const question of section.questions) {
      const key = `${section.id}.${question.id}`;
      let value = cleanText(valueBag[question.id], question.type === "textarea" ? 4000 : 400);

      if (question.type === "email" && value && !isEmail(value)) {
        errors[key] = "Please enter a valid email address.";
      }
      if (question.type === "url" && value) {
        const url = normaliseUrl(value);
        if (url === null) errors[key] = "Please enter a full link, e.g. https://instagram.com/yourname";
        else value = url;
      }
      if (question.type === "tel" && value && value.replace(/\D/g, "").length < 6) {
        errors[key] = "Please include the full number with country code.";
      }
      if (question.type === "select" && value && !question.options.includes(value)) {
        errors[key] = "Please choose one of the listed options.";
      }
      if (question.required && !value) {
        errors[key] = "This field is required.";
      }
      out[question.id] = value;
    }
    answers[section.id] = out;
  }

  return { answers, errors, ok: Object.keys(errors).length === 0 };
}

function discoverySummary(form, answers) {
  const business = answers.business || {};
  const contact = answers.contact || {};
  const clientName = business.yourName || business.academyName || "Unnamed client";
  return {
    clientName,
    businessName: business.academyName || "",
    email: contact.email || "",
    phone: contact.whatsapp || contact.phone || "",
  };
}

function tooManyAttempts(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const hits = (loginAttempts.get(ip) || []).filter((t) => now - t < windowMs);
  if (hits.length >= 8) return true;
  hits.push(now);
  loginAttempts.set(ip, hits);
  return false;
}

/* ---------------------------------------------------------- WhatsApp notify */

// Sends a business-initiated template message via the WhatsApp Cloud API.
// Only runs when WHATSAPP_TOKEN / WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_TO are set.
// Failures are logged but never fail the submission: the DB row is the source of truth.
async function sendWhatsAppNotification(env, payload) {
  const token = env.WHATSAPP_TOKEN;
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
  const toRaw = env.WHATSAPP_TO;
  if (!token || !phoneNumberId || !toRaw) {
    return { ok: false, skipped: true, reason: "whatsapp not configured" };
  }
  const templateName = env.WHATSAPP_TEMPLATE_NAME || "new_client_discovery";
  const languageCode = env.WHATSAPP_TEMPLATE_LANG || "en_US";
  const to = String(toRaw).replace(/^\+/, "").replace(/\s+/g, "");
  const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`;
  const body = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: String(payload.clientName || "Unnamed client").slice(0, 256) },
            { type: "text", text: String(payload.formTitle || "Discovery form").slice(0, 256) },
            { type: "text", text: String(payload.reference || "").slice(0, 64) },
            { type: "text", text: String(payload.dashboardUrl || "").slice(0, 512) },
          ],
        },
      ],
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error("WhatsApp notification failed:", res.status, text);
    return { ok: false, status: res.status, body: text };
  }
  console.log("WhatsApp notification sent:", text);
  return { ok: true, body: text };
}

/* ---------------------------------------------------------------- API routes */

async function handleApi(request, env, url, ctx) {
  const path = url.pathname.replace(/\/+$/, "");
  const method = request.method;

  if (path === "/api/version" && method === "GET") {
    const { version } = await getContent(env);
    return json({ version });
  }

  if (path === "/api/content" && method === "GET") {
    const { version, doc } = await getContent(env);
    return json({ version, doc });
  }

  if (path === "/api/session" && method === "GET") {
    return json({
      authed: await isAuthed(request, env),
      configured: Boolean((await getSetting(env, "password")) || env.ADMIN_PASSWORD),
    });
  }

  if (path === "/api/login" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    const ip = request.headers.get("cf-connecting-ip") || "local";
    if (tooManyAttempts(ip)) return json({ error: "Too many attempts. Try again in 10 minutes." }, 429);

    const rec = await passwordRecord(env);
    if (!rec) return json({ error: "Admin password is not configured on the server." }, 503);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const password = String(body.password || "");
    if (!password) return json({ error: "Enter the password." }, 400);

    await new Promise((r) => setTimeout(r, 250));
    const hash = await pbkdf2(password, rec.salt, rec.iter || 100000);
    if (!sameString(hash, rec.hash)) return json({ error: "Wrong password." }, 401);

    const exp = Math.floor(Date.now() / 1000) + SESSION_TTL;
    const secret = await sessionSecret(env);
    const sig = await hmac(`admin.${exp}`, secret);
    return json({ ok: true }, 200, {
      "set-cookie": cookieHeader(request, `${exp}.${sig}`, SESSION_TTL),
    });
  }

  if (path === "/api/logout" && method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": cookieHeader(request, "", 0) });
  }

  if (path === "/api/password" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const current = String(body.current || "");
    const next = String(body.next || "");
    if (next.length < 8) return json({ error: "Use at least 8 characters." }, 400);
    const rec = await passwordRecord(env);
    if (!rec) return json({ error: "No password configured." }, 503);
    const hash = await pbkdf2(current, rec.salt, rec.iter || 100000);
    if (!sameString(hash, rec.hash)) return json({ error: "Current password is wrong." }, 401);
    const salt = randomHex(16);
    const iter = 100000;
    const tag = env.ADMIN_PASSWORD ? await sha256(env.ADMIN_PASSWORD) : "";
    await putSetting(env, "password", JSON.stringify({ salt, iter, tag, hash: await pbkdf2(next, salt, iter) }));
    return json({ ok: true });
  }

  if (path === "/api/content" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (!database) return json({ error: "Database is not connected." }, 503);

    const raw = await request.text();
    if (raw.length > MAX_DOC_BYTES) return json({ error: "Content is too large." }, 413);
    let doc;
    try {
      doc = JSON.parse(raw);
    } catch {
      return json({ error: "Invalid JSON." }, 400);
    }
    if (!doc || typeof doc !== "object" || Array.isArray(doc)) {
      return json({ error: "Invalid content." }, 400);
    }

    const merged = mergeDeep(DEFAULT_CONTENT, doc);
    merged.schema = CONTENT_SCHEMA;
    await database
      .prepare(
        `INSERT INTO content(id, doc, version, updated_at) VALUES('site', ?, 1, ?)
         ON CONFLICT(id) DO UPDATE SET doc = excluded.doc, version = content.version + 1, updated_at = excluded.updated_at`
      )
      .bind(JSON.stringify(merged), new Date().toISOString())
      .run();
    const row = await database.prepare("SELECT version FROM content WHERE id = 'site'").first();
    return json({ ok: true, version: row ? row.version : 1 });
  }

  if (path === "/api/leads" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    const database = await db(env);
    if (!database) return json({ error: "Enquiries are not available right now." }, 503);
    const ip = request.headers.get("cf-connecting-ip") || "local";
    const hits = loginAttempts.get(`lead:${ip}`) || [];
    const now = Date.now();
    const recent = hits.filter((t) => now - t < 60 * 60 * 1000);
    if (recent.length >= 10) return json({ error: "Too many submissions. Please message us on WhatsApp." }, 429);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().slice(0, 200);
    const phone = String(body.phone || "").trim().slice(0, 60);
    const note = String(body.note || "").trim().slice(0, 1000);
    if (name.length < 2) return json({ error: "Please enter your full name." }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: "Please enter a valid email address." }, 400);
    if (phone.replace(/\D/g, "").length < 6) return json({ error: "Please enter a valid phone number." }, 400);

    recent.push(now);
    loginAttempts.set(`lead:${ip}`, recent);
    await database
      .prepare("INSERT INTO leads(name, email, phone, note, created_at) VALUES(?, ?, ?, ?, ?)")
      .bind(name, email, phone, note, new Date().toISOString())
      .run();
    return json({ ok: true });
  }

  if (path === "/api/leads" && method === "GET") {
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (!database) return json({ leads: [] });
    const rows = await database
      .prepare("SELECT id, name, email, phone, note, created_at FROM leads ORDER BY id DESC LIMIT 200")
      .all();
    return json({ leads: rows.results || [] });
  }

  /* ----------------------------------------------------------- reviews */
  // Students post their own reviews. New reviews are public at once; the
  // signed-in editor can hide or delete any of them.

  if (path === "/api/reviews" && method === "GET") {
    const database = await db(env);
    if (!database) return json({ reviews: [] });
    const rows = await database
      .prepare(
        "SELECT id, name, country, rating, text, created_at FROM reviews WHERE hidden = 0 ORDER BY id DESC LIMIT 60"
      )
      .all();
    return json({ reviews: rows.results || [] });
  }

  if (path === "/api/reviews" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    const database = await db(env);
    if (!database) return json({ error: "Reviews are not available right now." }, 503);

    const ip = request.headers.get("cf-connecting-ip") || "local";
    const key = `review:${ip}`;
    const now = Date.now();
    const recent = (loginAttempts.get(key) || []).filter((t) => now - t < 60 * 60 * 1000);
    if (recent.length >= 5) {
      return json({ error: "Too many reviews from this connection. Please try again later." }, 429);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }

    // Hidden honeypot field: bots fill it, people cannot see it.
    if (cleanText(body.website, 200)) return json({ error: "Invalid request." }, 400);

    const name = cleanText(body.name, 60);
    const country = cleanText(body.country, 40);
    const text = cleanText(body.text, 800);
    const rating = Math.round(Number(body.rating));

    if (name.length < 2) return json({ error: "Please enter your name." }, 400);
    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return json({ error: "Please choose a rating from 1 to 5." }, 400);
    }
    if (text.length < 10) return json({ error: "Please write at least a few words about your lessons." }, 400);

    recent.push(now);
    loginAttempts.set(key, recent);

    const createdAt = new Date().toISOString();
    await database
      .prepare("INSERT INTO reviews(name, country, rating, text, hidden, created_at) VALUES(?, ?, ?, ?, 0, ?)")
      .bind(name, country, rating, text, createdAt)
      .run();
    const row = await database
      .prepare("SELECT id, name, country, rating, text, created_at FROM reviews ORDER BY id DESC LIMIT 1")
      .first();
    return json({ ok: true, review: row || null });
  }

  if (path === "/api/reviews/admin/list" && method === "GET") {
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (!database) return json({ reviews: [] });
    const rows = await database
      .prepare("SELECT id, name, country, rating, text, hidden, created_at FROM reviews ORDER BY id DESC LIMIT 300")
      .all();
    return json({ reviews: rows.results || [] });
  }

  if (path === "/api/reviews/admin/hide" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const id = Number(body.id);
    if (!Number.isInteger(id) || id < 1) return json({ error: "Invalid request." }, 400);
    const database = await db(env);
    if (!database) return json({ error: "Database is not connected." }, 503);
    await database.prepare("UPDATE reviews SET hidden = ? WHERE id = ?").bind(body.hidden ? 1 : 0, id).run();
    return json({ ok: true });
  }

  const reviewId = path.match(/^\/api\/reviews\/(\d+)$/);
  if (reviewId && method === "DELETE") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (database) {
      await database.prepare("DELETE FROM reviews WHERE id = ?").bind(Number(reviewId[1])).run();
    }
    return json({ ok: true });
  }

  /* ------------------------------------- discovery archive (internal only) */
  // The public questionnaire was removed before launch. These routes only
  // serve the signed-in archive at /admin/discovery for past submissions.

  if (path === "/api/discovery/form" || (path === "/api/discovery" && method === "POST")) {
    return json({ error: "Not found." }, 404);
  }

  if (path === "/api/discovery/admin/list" && method === "GET") {
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (!database) return json({ submissions: [] });
    const rows = await database
      .prepare(
        `SELECT id, form_id, client_name, phone, email, submitted_at, status
           FROM discovery_submissions ORDER BY submitted_at DESC LIMIT 300`
      )
      .all();
    return json({ submissions: rows.results || [], form: DISCOVERY_FORMS["arabic-academy"] });
  }

  if (path === "/api/discovery/admin/item" && method === "GET") {
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (!database) return json({ error: "Database is not connected." }, 503);
    const row = await database
      .prepare("SELECT * FROM discovery_submissions WHERE id = ?")
      .bind(cleanText(url.searchParams.get("id"), 64))
      .first();
    if (!row) return json({ error: "Submission not found." }, 404);
    let answers = {};
    try {
      answers = JSON.parse(row.answers);
    } catch {
      answers = {};
    }
    const form = DISCOVERY_FORMS[row.form_id] || DISCOVERY_FORMS["arabic-academy"];
    return json({
      submission: {
        id: row.id,
        formId: row.form_id,
        formTitle: row.form_title,
        clientName: row.client_name,
        email: row.email,
        phone: row.phone,
        submittedAt: row.submitted_at,
        status: row.status,
        answers,
      },
      form,
    });
  }

  if (path === "/api/discovery/admin/status" && method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid request." }, 400);
    }
    const id = cleanText(body.id, 64);
    const status = ["new", "in-progress", "done"].includes(body.status) ? body.status : null;
    if (!id || !status) return json({ error: "Invalid request." }, 400);
    const database = await db(env);
    if (!database) return json({ error: "Database is not connected." }, 503);
    await database.prepare("UPDATE discovery_submissions SET status = ? WHERE id = ?").bind(status, id).run();
    return json({ ok: true });
  }

  if (path === "/api/discovery/admin/item" && method === "DELETE") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const id = cleanText(url.searchParams.get("id"), 64);
    if (!id) return json({ error: "Missing id." }, 400);
    const database = await db(env);
    if (!database) return json({ error: "Database is not connected." }, 503);
    await database.prepare("DELETE FROM discovery_submissions WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  const leadId = path.match(/^\/api\/leads\/(\d+)$/);
  if (leadId && method === "DELETE") {
    if (!sameOrigin(request)) return json({ error: "Invalid origin." }, 403);
    if (!(await isAuthed(request, env))) return json({ error: "Not signed in." }, 401);
    const database = await db(env);
    if (database) {
      await database.prepare("DELETE FROM leads WHERE id = ?").bind(Number(leadId[1])).run();
    }
    return json({ ok: true });
  }

  return json({ error: "Not found." }, 404);
}

/* ------------------------------------------------------------------ worker */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url, ctx);
      } catch (err) {
        return json({ error: "Server error: " + (err && err.message ? err.message : "unknown") }, 500);
      }
    }

    if (env.ASSETS) {
      const response = await env.ASSETS.fetch(request);
      if (response.status !== 404) return response;
      return env.ASSETS.fetch(new Request(new URL("/index.html", url), request));
    }

    return new Response("Assets are not configured.", { status: 500 });
  },
};
