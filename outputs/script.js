const filters = Array.from(document.querySelectorAll(".filter"));
const searchInput = document.querySelector("#post-search");
const postGrid = document.querySelector("#post-grid");
const bookshelf = document.querySelector(".bookshelf");
const letterForm = document.querySelector(".letter-form");
const formNote = document.querySelector(".form-note");
const languageButtons = Array.from(document.querySelectorAll(".language-button"));
const criticForm = document.querySelector("#critic-form");
const criticList = document.querySelector("#critic-list");
const criticQuote = document.querySelector("#critic-quote");
const criticSource = document.querySelector("#critic-source");
const criticFormNote = document.querySelector(".critic-form-note");
const contactForm = document.querySelector("#contact-form");
const contactFormNote = document.querySelector(".contact-form-note");
const articlePage = document.querySelector("#article-page");

let activeFilter = "all";
let currentLanguage = "en";
let writingItems = [];
let bookItems = [];
let criticItems = [];

const writingSources = [
  { file: "content/blog-posts.json", type: "Blog Posts", typeFa: "وبلاگ" },
  { file: "content/essays.json", type: "Essays", typeFa: "مقاله‌ها" },
  { file: "content/translations.json", type: "Translations", typeFa: "ترجمه‌ها" }
];

const fallbackContent = {
  writing: [
    {
      type: "Blog Posts",
      typeFa: "وبلاگ",
      title_en: "On Keeping a Notebook Open",
      title_fa: "درباره باز نگه داشتن دفترچه",
      date: "2026-06-12",
      excerpt_en: "A meditation on attention, unfinished sentences, and why the best pages often begin as a refusal to explain too quickly.",
      excerpt_fa: "تأملی درباره توجه، جمله‌های ناتمام، و اینکه چرا بهترین صفحه‌ها اغلب با شتاب نکردن در توضیح آغاز می‌شوند.",
      body_en: "A notebook is less a place for certainty than a room where a sentence can hesitate without being corrected too soon.",
      body_fa: "دفترچه کمتر جای یقین است و بیشتر اتاقی است که جمله می‌تواند بی‌آنکه زود اصلاح شود، تردید کند.",
      featured: true
    }
  ],
  books: [
    {
      title_en: "The Orchard Under Snow",
      title_fa: "باغ زیر برف",
      meta_en: "Memoir · Forthcoming",
      meta_fa: "خاطره‌نگاری · در دست انتشار",
      description_en: "A daughter returns to a farm abandoned for twenty years and finds a ledger of debts written in her mother's hand.",
      description_fa: "دختری به مزرعه‌ای بازمی‌گردد که بیست سال رها شده و دفتر بدهی‌هایی را می‌یابد که با دست‌خط مادرش نوشته شده است.",
      link_label_en: "Request updates",
      link_label_fa: "دریافت خبر",
      link_url: "#letter",
      cover_style: "cover-one"
    }
  ],
  critics: []
};

function getLocalized(item, field) {
  return item[`${field}_${currentLanguage}`] || item[`${field}_en`] || "";
}

function formatDate(value) {
  if (!value) {
    return "";
  }

  const locale = currentLanguage === "fa" ? "fa-IR" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(`${value}T00:00:00`));
}

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function textToParagraphs(value) {
  const text = String(value || "").trim();
  if (!text) {
    return "";
  }

  return text
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim())}</p>`)
    .join("");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function fetchJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Could not load ${path}`);
  }

  return response.json();
}

async function loadContent() {
  try {
    const writingGroups = await Promise.all(
      writingSources.map(async (source) => {
        const data = await fetchJson(source.file);
        return (data.items || []).map((item) => ({ ...item, type: source.type, typeFa: source.typeFa }));
      })
    );
    const books = await fetchJson("content/books.json");
    const critics = await fetchJson("content/critics.json");

    writingItems = writingGroups.flat();
    bookItems = books.items || [];
    criticItems = critics.items || [];
  } catch {
    writingItems = fallbackContent.writing;
    bookItems = fallbackContent.books;
    criticItems = fallbackContent.critics;
  }

  writingItems = writingItems
    .map((item) => ({ ...item, slug: slugify(item.slug || item.title_en || item.title_fa) }))
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
}

function applyStaticLanguage() {
  document.documentElement.lang = currentLanguage === "fa" ? "fa" : "en";
  document.documentElement.dir = currentLanguage === "fa" ? "rtl" : "ltr";

  document.querySelectorAll("[data-en][data-fa]").forEach((item) => {
    item.textContent = item.dataset[currentLanguage];
  });

  document.querySelectorAll("[data-placeholder-en][data-placeholder-fa]").forEach((item) => {
    item.placeholder = item.dataset[`placeholder${currentLanguage === "fa" ? "Fa" : "En"}`];
  });

  languageButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.language === currentLanguage);
  });
}

function setLanguage(language) {
  currentLanguage = language;
  applyStaticLanguage();
  renderAll();
}

function updatePosts() {
  const query = (searchInput?.value || "").trim().toLowerCase();

  document.querySelectorAll(".post-card").forEach((post) => {
    const categoryMatches = activeFilter === "all" || post.dataset.category === activeFilter;
    const textMatches = post.textContent.toLowerCase().includes(query);
    post.hidden = !(categoryMatches && textMatches);
  });
}

function renderWriting() {
  if (!postGrid) {
    return;
  }

  if (!writingItems.length) {
    postGrid.innerHTML = `<p class="empty-state">${currentLanguage === "fa" ? "هنوز نوشته‌ای افزوده نشده است." : "No writings have been added yet."}</p>`;
    return;
  }

  postGrid.innerHTML = writingItems
    .map((item) => {
      const title = getLocalized(item, "title");
      const category = currentLanguage === "fa" ? item.typeFa : item.type;
      const href = `article.html?slug=${encodeURIComponent(item.slug)}`;
      const classes = item.featured ? "post-card featured" : "post-card";

      return `
        <article class="${classes}" data-category="${escapeHtml(item.type)}">
          <div>
            <p class="post-meta">${escapeHtml(category)} · ${escapeHtml(formatDate(item.date))}</p>
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(getLocalized(item, "excerpt"))}</p>
          </div>
          <a href="${href}" aria-label="${escapeHtml(title)}">${currentLanguage === "fa" ? "خواندن" : "Read"}</a>
        </article>
      `;
    })
    .join("");

  updatePosts();
}

function coverTitle(title) {
  const words = String(title || "").split(" ");
  const midpoint = Math.ceil(words.length / 2);
  return `${escapeHtml(words.slice(0, midpoint).join(" "))}<br />${escapeHtml(words.slice(midpoint).join(" "))}`;
}

function renderBooks() {
  if (!bookshelf) {
    return;
  }

  if (!bookItems.length) {
    bookshelf.innerHTML = `<p class="empty-state">${currentLanguage === "fa" ? "هنوز کتابی افزوده نشده است." : "No books have been added yet."}</p>`;
    return;
  }

  bookshelf.innerHTML = bookItems
    .map((book) => {
      const title = getLocalized(book, "title");
      const cover = book.cover_image
        ? `<img src="${escapeHtml(book.cover_image)}" alt="${escapeHtml(title)}" />`
        : `<span>${coverTitle(title)}</span>`;

      return `
        <article class="book">
          <div class="book-cover ${escapeHtml(book.cover_style || "cover-one")}">
            ${cover}
          </div>
          <div class="book-copy">
            <p class="post-meta">${escapeHtml(getLocalized(book, "meta"))}</p>
            <h3>${escapeHtml(title)}</h3>
            <p>${escapeHtml(getLocalized(book, "description"))}</p>
            <a class="text-link" href="${escapeHtml(book.link_url || "#letter")}">${escapeHtml(getLocalized(book, "link_label") || (currentLanguage === "fa" ? "بیشتر" : "More"))}</a>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderCritics() {
  if (!criticList) {
    return;
  }

  if (!criticItems.length) {
    criticList.innerHTML =
      currentLanguage === "fa"
        ? `
          <div class="empty-state critic-empty">
            <h3>مقاله‌های انتقادی و پژوهشی</h3>
            <p>برای نقدهای بلند، مقاله‌های ادبی، پژوهش‌ها و فایل‌های PDF.</p>
          </div>
        `
        : `
          <div class="empty-state critic-empty">
            <h3>Critical Essays & Research</h3>
            <p>For longer criticism, literary essays, research papers, and PDF uploads.</p>
          </div>
        `;
    return;
  }

  criticList.innerHTML = criticItems
    .map((item) => {
      const title = getLocalized(item, "title") || getLocalized(item, "quote");
      const type = getLocalized(item, "type") || (currentLanguage === "fa" ? "نقد" : "Review");
      const summary = getLocalized(item, "summary");
      const quote = getLocalized(item, "quote");
      const source = item.critic_name || getLocalized(item, "source");
      const date = formatDate(item.date);
      const link = item.document || item.link_url;
      const linkText = currentLanguage === "fa" ? "خواندن متن کامل" : "Read full text";

      return `
        <article class="critic-card">
          <p class="critic-type">${escapeHtml(type)}${date ? ` · ${escapeHtml(date)}` : ""}</p>
          <h3>${escapeHtml(title)}</h3>
          ${source ? `<p class="critic-source">${escapeHtml(source)}</p>` : ""}
          ${summary ? `<p class="critic-summary">${escapeHtml(summary)}</p>` : ""}
          ${quote ? `<blockquote>${escapeHtml(quote)}</blockquote>` : ""}
          ${link ? `<a class="text-link" href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer">${linkText}</a>` : ""}
        </article>
      `;
    })
    .join("");
}

function renderArticlePage() {
  if (!articlePage) {
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug");
  const article = writingItems.find((item) => item.slug === slug) || writingItems[0];

  if (!article) {
    articlePage.innerHTML = `<p class="empty-state">${currentLanguage === "fa" ? "نوشته‌ای پیدا نشد." : "Article not found."}</p>`;
    return;
  }

  const category = currentLanguage === "fa" ? article.typeFa : article.type;
  articlePage.innerHTML = `
    <article class="article-reader">
      <a class="text-link" href="index.html#books">${currentLanguage === "fa" ? "بازگشت به صفحه اصلی" : "Back to home"}</a>
      <p class="post-meta">${escapeHtml(category)} · ${escapeHtml(formatDate(article.date))}</p>
      <h1>${escapeHtml(getLocalized(article, "title"))}</h1>
      <div class="article-body">${textToParagraphs(getLocalized(article, "body"))}</div>
    </article>
  `;
}

function renderAll() {
  renderWriting();
  renderBooks();
  renderCritics();
  renderArticlePage();
}

filters.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filters.forEach((item) => item.classList.toggle("active", item === button));
    updatePosts();
  });
});

if (searchInput) {
  searchInput.addEventListener("input", updatePosts);
}

languageButtons.forEach((button) => {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
});

if (criticForm) {
  criticForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const quote = criticQuote.value.trim();
    const source = criticSource.value.trim();

    if (!quote || !source) {
      return;
    }

    if (window.location.protocol !== "file:") {
      const formData = new FormData(criticForm);
      await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(formData).toString()
      });
    }

    criticForm.reset();
    criticFormNote.textContent =
      currentLanguage === "fa"
        ? "سپاسگزاریم. یادداشت شما برای بررسی ارسال شد."
        : "Thank you. Your note has been submitted for review.";
  });
}

if (letterForm) {
  letterForm.addEventListener("submit", (event) => {
    event.preventDefault();
    formNote.textContent =
      currentLanguage === "fa"
        ? "سپاسگزاریم. این فرم نمایشی آماده اتصال به سرویس خبرنامه است."
        : "Thank you. This demo form is ready to connect to a mailing list service.";
    letterForm.reset();
  });
}

if (contactForm) {
  contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (window.location.protocol !== "file:") {
    const formData = new FormData(contactForm);
    await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(formData).toString()
    });
  }
  contactFormNote.textContent =
    currentLanguage === "fa"
      ? "سپاسگزاریم. پیام شما ارسال شد."
      : "Thank you. Your message has been sent.";
  contactForm.reset();
  });
}

if (window.netlifyIdentity) {
  window.netlifyIdentity.on("init", (user) => {
    if (!user && window.location.hash === "#invite_token") {
      window.netlifyIdentity.open();
    }
  });

  window.netlifyIdentity.on("login", () => {
    document.location.href = "/admin/";
  });
}

loadContent().then(() => {
  applyStaticLanguage();
  renderAll();
});
