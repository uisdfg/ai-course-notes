(() => {
  "use strict";

  const STORAGE_KEY = "paper-ai-course-notes-v1";
  const PAPER_NAMES = {
    ruled: "横线纸",
    grid: "方格纸",
    dots: "点阵纸",
    blank: "空白纸",
    warm: "米色学术纸",
    dark: "深色夜读纸",
  };
  const DEFAULT_PAPER_COLORS = {
    ruled: "#fffdf8",
    grid: "#fffdf8",
    dots: "#fffdf8",
    blank: "#ffffff",
    warm: "#fbf2dd",
    dark: "#25312e",
  };
  const DEFAULT_APPEARANCE = {
    paper: "ruled",
    paperColor: "",
    font: '"SimSun", "Songti SC", serif',
    customFont: "",
    fontSize: 18,
    lineHeight: 1.9,
    pageWidth: 820,
  };
  const DEFAULT_CATEGORIES = [
    { name: "机器学习", color: "#d78961" },
    { name: "深度学习", color: "#5f8d7c" },
    { name: "自然语言处理", color: "#6f90b3" },
    { name: "计算机视觉", color: "#b48b64" },
    { name: "强化学习", color: "#8980a8" },
    { name: "数学基础", color: "#b76e72" },
    { name: "论文阅读", color: "#7a936a" },
    { name: "项目实践", color: "#8a8b69" },
    { name: "学习指南", color: "#c6955d" },
    { name: "其他", color: "#8b8d87" },
  ];
  const CATEGORY_COLORS = [
    "#cf845c",
    "#5d8d7b",
    "#738fb0",
    "#a57962",
    "#8e83a7",
    "#b06e70",
    "#7e9369",
    "#b48f52",
    "#708c91",
  ];
  const ALLOWED_PAPERS = new Set(Object.keys(PAPER_NAMES));

  const elements = {
    sidebar: document.querySelector("#sidebar"),
    sidebarScrim: document.querySelector("#sidebarScrim"),
    menuButton: document.querySelector("#menuButton"),
    closeSidebarButton: document.querySelector("#closeSidebarButton"),
    newNoteButton: document.querySelector("#newNoteButton"),
    searchInput: document.querySelector("#searchInput"),
    allCount: document.querySelector("#allCount"),
    favoriteCount: document.querySelector("#favoriteCount"),
    noteTotal: document.querySelector("#noteTotal"),
    categoryList: document.querySelector("#categoryList"),
    notesList: document.querySelector("#notesList"),
    noteCardTemplate: document.querySelector("#noteCardTemplate"),
    manageCategoriesButton: document.querySelector("#manageCategoriesButton"),
    exportAllButton: document.querySelector("#exportAllButton"),
    importButton: document.querySelector("#importButton"),
    importInput: document.querySelector("#importInput"),
    breadcrumbCategory: document.querySelector("#breadcrumbCategory"),
    breadcrumbTitle: document.querySelector("#breadcrumbTitle"),
    saveStatus: document.querySelector("#saveStatus"),
    appearanceButton: document.querySelector("#appearanceButton"),
    favoriteButton: document.querySelector("#favoriteButton"),
    printButton: document.querySelector("#printButton"),
    moreButton: document.querySelector("#moreButton"),
    moreMenu: document.querySelector("#moreMenu"),
    duplicateButton: document.querySelector("#duplicateButton"),
    downloadNoteButton: document.querySelector("#downloadNoteButton"),
    deleteNoteButton: document.querySelector("#deleteNoteButton"),
    editorToolbar: document.querySelector("#editorToolbar"),
    blockFormat: document.querySelector("#blockFormat"),
    paperStage: document.querySelector("#paperStage"),
    notebookPage: document.querySelector("#notebookPage"),
    categorySelect: document.querySelector("#categorySelect"),
    noteDate: document.querySelector("#noteDate"),
    noteTitle: document.querySelector("#noteTitle"),
    tagsInput: document.querySelector("#tagsInput"),
    editorContent: document.querySelector("#editorContent"),
    wordCount: document.querySelector("#wordCount"),
    lastEdited: document.querySelector("#lastEdited"),
    appearanceScrim: document.querySelector("#appearanceScrim"),
    appearancePanel: document.querySelector("#appearancePanel"),
    closeAppearanceButton: document.querySelector("#closeAppearanceButton"),
    paperOptions: document.querySelector("#paperOptions"),
    paperName: document.querySelector("#paperName"),
    paperColorInput: document.querySelector("#paperColorInput"),
    paperColorHex: document.querySelector("#paperColorHex"),
    resetPaperColorButton: document.querySelector("#resetPaperColorButton"),
    fontSelect: document.querySelector("#fontSelect"),
    fontPreview: document.querySelector("#fontPreview"),
    customFontInput: document.querySelector("#customFontInput"),
    fontSizeInput: document.querySelector("#fontSizeInput"),
    fontSizeOutput: document.querySelector("#fontSizeOutput"),
    lineHeightInput: document.querySelector("#lineHeightInput"),
    lineHeightOutput: document.querySelector("#lineHeightOutput"),
    pageWidthInput: document.querySelector("#pageWidthInput"),
    pageWidthOutput: document.querySelector("#pageWidthOutput"),
    stylePresets: document.querySelector(".style-presets"),
    modalBackdrop: document.querySelector("#modalBackdrop"),
    modal: document.querySelector("#modal"),
    modalTitle: document.querySelector("#modalTitle"),
    modalMessage: document.querySelector("#modalMessage"),
    modalActions: document.querySelector("#modalActions"),
    toastRegion: document.querySelector("#toastRegion"),
  };

  const state = {
    notes: [],
    categories: [],
    currentId: null,
    filterMode: "all",
    filterValue: "all",
    searchQuery: "",
    saveTimer: null,
    listTimer: null,
    customFontTimer: null,
    activeModal: null,
    savedRange: null,
    lastSavedAt: null,
    lastStorageErrorAt: 0,
  };

  function uid(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return `${prefix}-${window.crypto.randomUUID()}`;
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(Number(value) || min, min), max);
  }

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function isHexColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "");
  }

  function plainTextFromHTML(html) {
    if (!html) return "";
    const container = document.createElement("div");
    container.innerHTML = sanitizeHTML(html);
    return (container.textContent || "").replace(/\s+/g, " ").trim();
  }

  function countCharacters(text) {
    const normalized = String(text || "").replace(/\s+/g, "");
    return Array.from(normalized).length;
  }

  function sanitizeFontName(value) {
    return String(value || "")
      .replace(/["'\\<>;{}]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  }

  function sanitizeHTML(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(String(html || ""), "text/html");
    const allowedTags = new Set([
      "P",
      "DIV",
      "BR",
      "STRONG",
      "B",
      "EM",
      "I",
      "U",
      "S",
      "STRIKE",
      "H1",
      "H2",
      "H3",
      "UL",
      "OL",
      "LI",
      "BLOCKQUOTE",
      "PRE",
      "CODE",
      "A",
      "MARK",
      "SPAN",
    ]);
    const droppedTags = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "SVG", "MATH", "TEMPLATE"]);
    const allowedStyleProps = new Set([
      "color",
      "background-color",
      "text-align",
      "font-weight",
      "font-style",
      "text-decoration",
    ]);

    for (const node of [...doc.body.querySelectorAll("*")]) {
      if (droppedTags.has(node.tagName)) {
        node.remove();
        continue;
      }
      if (!allowedTags.has(node.tagName)) {
        node.replaceWith(...node.childNodes);
        continue;
      }

      for (const attribute of [...node.attributes]) {
        const name = attribute.name.toLowerCase();
        const isLinkAttribute = node.tagName === "A" && ["href", "title", "target", "rel"].includes(name);
        const isSafeStyle = name === "style";
        if (!isLinkAttribute && !isSafeStyle) {
          node.removeAttribute(attribute.name);
        }
      }

      if (node.tagName === "A") {
        const href = node.getAttribute("href") || "";
        if (!/^(https?:|mailto:|#)/i.test(href)) {
          node.removeAttribute("href");
        } else if (/^https?:/i.test(href)) {
          node.setAttribute("target", "_blank");
          node.setAttribute("rel", "noopener noreferrer");
        }
      }

      if (node.hasAttribute("style")) {
        const safeDeclarations = [];
        for (const property of allowedStyleProps) {
          const value = node.style.getPropertyValue(property).trim();
          if (value && !/url\s*\(|expression|javascript:/i.test(value)) {
            safeDeclarations.push(`${property}: ${value}`);
          }
        }
        if (safeDeclarations.length) {
          node.setAttribute("style", safeDeclarations.join("; "));
        } else {
          node.removeAttribute("style");
        }
      }
    }

    return doc.body.innerHTML;
  }

  function normalizeAppearance(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    return {
      paper: ALLOWED_PAPERS.has(source.paper) ? source.paper : DEFAULT_APPEARANCE.paper,
      paperColor: isHexColor(source.paperColor) ? source.paperColor.toLowerCase() : "",
      font:
        typeof source.font === "string" && source.font.trim()
          ? source.font.slice(0, 180)
          : DEFAULT_APPEARANCE.font,
      customFont: sanitizeFontName(source.customFont),
      fontSize: clamp(source.fontSize || DEFAULT_APPEARANCE.fontSize, 14, 28),
      lineHeight: clamp(source.lineHeight || DEFAULT_APPEARANCE.lineHeight, 1.4, 2.5),
      pageWidth: clamp(source.pageWidth || DEFAULT_APPEARANCE.pageWidth, 640, 1080),
    };
  }

  function normalizeTags(raw) {
    const values = Array.isArray(raw) ? raw : String(raw || "").split(/[,，]/);
    return [...new Set(values.map((tag) => String(tag).trim()).filter(Boolean))]
      .slice(0, 12)
      .map((tag) => tag.slice(0, 32));
  }

  function normalizeNote(raw, fallbackCategory = "其他") {
    const now = new Date().toISOString();
    const created = Date.parse(raw?.createdAt || "");
    const updated = Date.parse(raw?.updatedAt || "");
    return {
      id: typeof raw?.id === "string" && raw.id ? raw.id : uid("note"),
      title: String(raw?.title || "").slice(0, 120),
      category: String(raw?.category || fallbackCategory).slice(0, 40),
      tags: normalizeTags(raw?.tags),
      content: sanitizeHTML(String(raw?.content || "")),
      favorite: Boolean(raw?.favorite),
      createdAt: Number.isFinite(created) ? new Date(created).toISOString() : now,
      updatedAt: Number.isFinite(updated) ? new Date(updated).toISOString() : now,
      appearance: normalizeAppearance(raw?.appearance),
    };
  }

  function normalizeCategories(rawCategories) {
    const source = Array.isArray(rawCategories) ? rawCategories : DEFAULT_CATEGORIES;
    const result = [];
    for (const raw of source) {
      const name =
        typeof raw === "string" ? raw.trim() : String(raw?.name || "").trim();
      if (!name || result.some((item) => item.name === name)) continue;
      const color =
        typeof raw?.color === "string" && /^#[0-9a-f]{6}$/i.test(raw.color)
          ? raw.color
          : CATEGORY_COLORS[result.length % CATEGORY_COLORS.length];
      result.push({ name: name.slice(0, 40), color });
    }
    if (!result.some((item) => item.name === "其他")) {
      result.push({ name: "其他", color: "#8b8d87" });
    }
    return result;
  }

  function createStarterNotes() {
    const now = Date.now();
    return [
      {
        id: uid("note"),
        title: "欢迎来到 Paper AI",
        category: "学习指南",
        tags: ["开始使用", "课程笔记"],
        favorite: true,
        createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 4).toISOString(),
        appearance: { ...DEFAULT_APPEARANCE },
        content: `
          <p>这里是一张属于你的 AI 课程纸页。内容会自动保存在当前浏览器中，你可以把每节课、每个实验和每个想法都留在这里。</p>
          <h2>从这三件事开始</h2>
          <ul>
            <li>点击左侧的<strong>新建课程笔记</strong>，记录下一堂课。</li>
            <li>打开右上角的<strong>纸张与字体</strong>，选择喜欢的纸面、底色和本机字体。</li>
            <li>定期使用左侧底部的<strong>备份</strong>，把笔记导出为 JSON 文件。</li>
          </ul>
          <blockquote>好笔记不只收藏答案，也保留问题、推导过程和下一次继续思考的入口。</blockquote>
          <p>提示：选中文字后使用上方工具栏，可以添加标题、重点、引用、列表和代码块。</p>
        `,
      },
      {
        id: uid("note"),
        title: "机器学习 · 第 01 讲",
        category: "机器学习",
        tags: ["监督学习", "机器学习基础"],
        favorite: false,
        createdAt: new Date(now - 1000 * 60 * 60 * 24 * 2).toISOString(),
        updatedAt: new Date(now - 1000 * 60 * 75).toISOString(),
        appearance: {
          ...DEFAULT_APPEARANCE,
          paper: "warm",
          fontSize: 19,
          lineHeight: 1.95,
        },
        content: `
          <p><strong>本讲问题：</strong>如何从数据中学习一个能够处理新样本的映射函数？</p>
          <h2>核心概念</h2>
          <ul>
            <li><strong>样本与特征：</strong>输入对象以及描述它的属性。</li>
            <li><strong>假设空间：</strong>模型所有可能形式的集合。</li>
            <li><strong>损失函数：</strong>衡量预测结果与真实目标之间的差距。</li>
            <li><strong>泛化：</strong>模型在未见数据上的表现。</li>
          </ul>
          <h2>我的理解</h2>
          <p>训练不是单纯让损失下降，而是在模型复杂度与数据量之间找到平衡，避免只记住训练集。</p>
          <blockquote>待复习：偏差—方差权衡与正则化之间的关系。</blockquote>
        `,
      },
    ];
  }

  function loadInitialState() {
    let payload = null;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) payload = JSON.parse(raw);
    } catch (error) {
      console.warn("无法读取本地笔记，将使用初始内容。", error);
    }

    state.categories = normalizeCategories(payload?.categories);
    const existingNotes = Array.isArray(payload?.notes) ? payload.notes : [];
    state.notes = existingNotes.length
      ? existingNotes.map((note) => normalizeNote(note, state.categories.at(-1)?.name || "其他"))
      : createStarterNotes().map((note) => normalizeNote(note));

    for (const note of state.notes) {
      if (!state.categories.some((category) => category.name === note.category)) {
        state.categories.push({
          name: note.category,
          color: CATEGORY_COLORS[state.categories.length % CATEGORY_COLORS.length],
        });
      }
    }

    state.currentId = state.notes.some((note) => note.id === payload?.selectedId)
      ? payload.selectedId
      : sortedNotes()[0]?.id || state.notes[0]?.id || null;
  }

  function sortedNotes() {
    return [...state.notes].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  }

  function currentNote() {
    return state.notes.find((note) => note.id === state.currentId) || null;
  }

  function saveState() {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 1,
          app: "Paper AI",
          savedAt: new Date().toISOString(),
          selectedId: state.currentId,
          categories: state.categories,
          notes: state.notes,
        }),
      );
      state.lastSavedAt = new Date();
      renderSaveStatus("saved");
    } catch (error) {
      console.error("保存失败", error);
      renderSaveStatus("error");
      const now = Date.now();
      if (now - state.lastStorageErrorAt > 5000) {
        state.lastStorageErrorAt = now;
        showToast("本地存储写入失败，请先导出备份。", true);
      }
    }
  }

  function scheduleSave() {
    renderSaveStatus("saving");
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(saveState, 450);
  }

  function markDirty({ updateList = false } = {}) {
    const note = currentNote();
    if (!note) return;
    note.updatedAt = new Date().toISOString();
    scheduleSave();
    updateCurrentMeta();
    if (updateList) {
      clearTimeout(state.listTimer);
      state.listTimer = setTimeout(() => {
        renderNotesList();
        renderHeader();
      }, 180);
    }
  }

  function renderSaveStatus(mode) {
    if (mode === "saving") {
      elements.saveStatus.textContent = "正在保存…";
      elements.saveStatus.classList.add("is-saving");
      return;
    }
    elements.saveStatus.classList.remove("is-saving");
    if (mode === "error") {
      elements.saveStatus.textContent = "保存失败";
      return;
    }
    const timestamp = state.lastSavedAt || new Date();
    elements.saveStatus.textContent = `已保存 ${timestamp.toLocaleTimeString("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }

  function formatFullDate(dateValue) {
    const date = new Date(dateValue);
    if (Number.isNaN(date.getTime())) return "";
    const formatted = new Intl.DateTimeFormat("zh-CN", {
      year: "numeric",
      month: "long",
      day: "numeric",
      weekday: "short",
    }).format(date);
    return formatted.replace(/\//g, " · ");
  }

  function formatRelative(dateValue) {
    const timestamp = new Date(dateValue).getTime();
    if (!Number.isFinite(timestamp)) return "";
    const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (seconds < 60) return "刚刚编辑";
    if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前编辑`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前编辑`;
    if (seconds < 86400 * 7) return `${Math.floor(seconds / 86400)} 天前编辑`;
    return new Date(timestamp).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function formatListDate(dateValue) {
    const date = new Date(dateValue);
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const dayDiff = Math.round((startOfToday - startOfDate) / 86400000);
    if (dayDiff === 0) return "今天";
    if (dayDiff === 1) return "昨天";
    if (date.getFullYear() === now.getFullYear()) {
      return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
    }
    return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
  }

  function renderHeader() {
    const note = currentNote();
    elements.breadcrumbCategory.textContent = note?.category || "课程笔记";
    elements.breadcrumbTitle.textContent = note?.title || "未命名笔记";
    elements.favoriteButton.classList.toggle("is-active", Boolean(note?.favorite));
    elements.favoriteButton.setAttribute("aria-label", note?.favorite ? "取消收藏" : "收藏笔记");
    document.title = note?.title ? `${note.title} · Paper AI` : "Paper AI · 人工智能课程笔记";
  }

  function renderFilters() {
    elements.allCount.textContent = String(state.notes.length);
    elements.favoriteCount.textContent = String(state.notes.filter((note) => note.favorite).length);
    elements.noteTotal.textContent = `${state.notes.length} 篇`;

    document.querySelectorAll(".filter-button").forEach((button) => {
      button.classList.toggle(
        "is-active",
        state.filterMode === button.dataset.filter && state.filterMode !== "category",
      );
    });
  }

  function renderCategories() {
    const fragment = document.createDocumentFragment();
    for (const category of state.categories) {
      const count = state.notes.filter((note) => note.category === category.name).length;
      const button = document.createElement("button");
      button.className = "category-button";
      button.dataset.category = category.name;
      button.classList.toggle(
        "is-active",
        state.filterMode === "category" && state.filterValue === category.name,
      );

      const dot = document.createElement("span");
      dot.className = "category-dot";
      dot.style.backgroundColor = category.color;
      const label = document.createElement("span");
      label.textContent = category.name;
      const countElement = document.createElement("span");
      countElement.className = "category-count";
      countElement.textContent = String(count);
      button.append(dot, label, countElement);
      fragment.append(button);
    }
    elements.categoryList.replaceChildren(fragment);
  }

  function renderCategorySelects() {
    const previousValue = elements.categorySelect.value;
    const note = currentNote();
    const fragment = document.createDocumentFragment();
    for (const category of state.categories) {
      const option = document.createElement("option");
      option.value = category.name;
      option.textContent = category.name;
      fragment.append(option);
    }
    elements.categorySelect.replaceChildren(fragment);
    if (note) {
      elements.categorySelect.value = note.category;
    } else if (previousValue) {
      elements.categorySelect.value = previousValue;
    }
  }

  function filteredNotes() {
    const query = state.searchQuery.toLocaleLowerCase("zh-CN");
    return sortedNotes().filter((note) => {
      if (state.filterMode === "favorite" && !note.favorite) return false;
      if (state.filterMode === "category" && note.category !== state.filterValue) return false;
      if (!query) return true;
      const haystack = [
        note.title,
        note.category,
        note.tags.join(" "),
        plainTextFromHTML(note.content),
      ]
        .join(" ")
        .toLocaleLowerCase("zh-CN");
      return haystack.includes(query);
    });
  }

  function renderNotesList() {
    const notes = filteredNotes();
    if (!notes.length) {
      const empty = document.createElement("div");
      empty.className = "notes-empty";
      empty.textContent = state.searchQuery
        ? `没有找到与“${state.searchQuery}”有关的笔记`
        : "这里还没有笔记";
      elements.notesList.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const note of notes) {
      const card = elements.noteCardTemplate.content.firstElementChild.cloneNode(true);
      const title = note.title || "未命名笔记";
      const text = plainTextFromHTML(note.content) || "还没有写下正文内容";
      card.dataset.noteId = note.id;
      card.classList.toggle("is-active", note.id === state.currentId);
      card.classList.toggle("is-favorite", note.favorite);
      card.querySelector(".note-card-category").textContent = note.category;
      card.querySelector(".note-card-title").textContent = title;
      card.querySelector(".note-card-excerpt").textContent = text;
      card.querySelector(".note-card-date").textContent = formatListDate(note.updatedAt);
      card.querySelector(".note-card-words").textContent =
        `${countCharacters(plainTextFromHTML(note.content))} 字`;
      card.setAttribute("aria-label", `打开笔记：${title}`);
      fragment.append(card);
    }
    elements.notesList.replaceChildren(fragment);
  }

  function updateCurrentMeta() {
    const note = currentNote();
    if (!note) return;
    const text = plainTextFromHTML(note.content);
    elements.wordCount.textContent = `${countCharacters(text).toLocaleString("zh-CN")} 字`;
    elements.lastEdited.textContent = formatRelative(note.updatedAt);
    elements.noteDate.textContent = formatFullDate(note.createdAt);
  }

  function setEditorContent(note) {
    elements.editorContent.innerHTML = sanitizeHTML(note?.content || "");
    elements.noteTitle.value = note?.title || "";
    elements.tagsInput.value = note?.tags?.join(", ") || "";
    elements.categorySelect.value = note?.category || state.categories[0]?.name || "其他";
    elements.blockFormat.value = "p";
  }

  function applyAppearance() {
    const note = currentNote();
    const appearance = normalizeAppearance(note?.appearance);
    if (note) note.appearance = appearance;

    elements.notebookPage.dataset.paper = appearance.paper;
    elements.notebookPage.style.setProperty("--page-width", `${appearance.pageWidth}px`);
    elements.notebookPage.style.setProperty("--page-size", `${appearance.fontSize}px`);
    elements.notebookPage.style.setProperty("--page-leading", String(appearance.lineHeight));
    elements.notebookPage.style.setProperty(
      "--rule-gap",
      `${Math.max(26, Math.round(appearance.fontSize * appearance.lineHeight))}px`,
    );
    elements.notebookPage.style.setProperty(
      "--grid-size",
      `${Math.max(22, Math.round(appearance.fontSize * 1.42))}px`,
    );

    const pageColor = appearance.paperColor || DEFAULT_PAPER_COLORS[appearance.paper];
    const darkPage = appearance.paper === "dark" || colorIsDark(pageColor);
    elements.notebookPage.style.setProperty("--page-bg", pageColor);
    elements.notebookPage.style.setProperty("--page-ink", darkPage ? "#e8ece5" : "#26342f");
    elements.notebookPage.style.setProperty("--page-muted", darkPage ? "#94a299" : "#85867f");
    elements.notebookPage.style.setProperty(
      "--paper-line",
      darkPage ? "rgb(207 223 212 / 9%)" : "rgb(93 126 137 / 14%)",
    );
    elements.notebookPage.style.setProperty(
      "--paper-margin",
      darkPage ? "rgb(224 147 103 / 18%)" : "rgb(187 96 75 / 15%)",
    );
    const fontFamily = appearance.customFont
      ? `"${appearance.customFont}", "Microsoft YaHei", serif`
      : appearance.font;
    elements.notebookPage.style.setProperty("--page-font", fontFamily);
  }

  function colorIsDark(hex) {
    if (!isHexColor(hex)) return false;
    const red = parseInt(hex.slice(1, 3), 16);
    const green = parseInt(hex.slice(3, 5), 16);
    const blue = parseInt(hex.slice(5, 7), 16);
    return (red * 299 + green * 587 + blue * 114) / 1000 < 118;
  }

  function syncAppearancePanel() {
    const appearance = normalizeAppearance(currentNote()?.appearance);
    const color = appearance.paperColor || DEFAULT_PAPER_COLORS[appearance.paper];
    elements.paperName.textContent = PAPER_NAMES[appearance.paper] || "横线纸";
    elements.paperColorInput.value = color;
    elements.paperColorHex.textContent = color.toUpperCase();
    elements.fontSizeInput.value = String(appearance.fontSize);
    elements.fontSizeOutput.textContent = `${appearance.fontSize} px`;
    elements.lineHeightInput.value = String(appearance.lineHeight);
    elements.lineHeightOutput.textContent = appearance.lineHeight.toFixed(2).replace(/0$/, "");
    elements.pageWidthInput.value = String(appearance.pageWidth);
    elements.pageWidthOutput.textContent = `${appearance.pageWidth} px`;
    elements.customFontInput.value = appearance.customFont || "";

    let fontOptionFound = false;
    for (const option of elements.fontSelect.options) {
      if (!appearance.customFont && option.value === appearance.font) {
        elements.fontSelect.value = option.value;
        fontOptionFound = true;
        break;
      }
    }
    if (!fontOptionFound) elements.fontSelect.selectedIndex = -1;

    const fontFamily = appearance.customFont
      ? `"${appearance.customFont}", "Microsoft YaHei", serif`
      : appearance.font;
    elements.fontPreview.style.fontFamily = fontFamily;
    elements.fontSelect.style.fontFamily = fontFamily;

    elements.paperOptions.querySelectorAll(".paper-option").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.paper === appearance.paper);
    });
  }

  function updateAppearance(patch) {
    const note = currentNote();
    if (!note) return;
    note.appearance = normalizeAppearance({ ...note.appearance, ...patch });
    note.updatedAt = new Date().toISOString();
    applyAppearance();
    syncAppearancePanel();
    scheduleSave();
  }

  function renderAll() {
    renderFilters();
    renderCategories();
    renderCategorySelects();
    renderNotesList();
    renderHeader();
    updateCurrentMeta();
    syncAppearancePanel();
  }

  function selectNote(id, { closeSidebar = true } = {}) {
    const note = state.notes.find((item) => item.id === id);
    if (!note) return;
    state.currentId = id;
    setEditorContent(note);
    applyAppearance();
    syncAppearancePanel();
    renderNotesList();
    renderHeader();
    updateCurrentMeta();
    elements.paperStage.querySelector(".paper-scroll").scrollTop = 0;
    saveState();
    if (closeSidebar) closeMobileSidebar();
  }

  function createNote() {
    const previous = currentNote();
    const note = normalizeNote(
      {
        id: uid("note"),
        title: "",
        category:
          state.filterMode === "category" ? state.filterValue : state.categories[0]?.name || "其他",
        tags: [],
        content: "",
        favorite: false,
        appearance: previous?.appearance || DEFAULT_APPEARANCE,
      },
      state.categories[0]?.name || "其他",
    );
    state.notes.unshift(note);
    state.filterMode = "all";
    state.searchQuery = "";
    elements.searchInput.value = "";
    state.currentId = note.id;
    renderFilters();
    renderCategories();
    renderCategorySelects();
    renderNotesList();
    renderHeader();
    setEditorContent(note);
    applyAppearance();
    syncAppearancePanel();
    updateCurrentMeta();
    saveState();
    closeMobileSidebar();
    elements.paperStage.querySelector(".paper-scroll").scrollTop = 0;
    setTimeout(() => elements.noteTitle.focus(), 30);
  }

  async function deleteCurrentNote() {
    const note = currentNote();
    if (!note) return;
    const confirmed = await showModal({
      title: "删除这篇笔记？",
      message: `“${note.title || "未命名笔记"}”删除后无法恢复。建议先导出备份。`,
      confirmText: "确认删除",
      cancelText: "取消",
      danger: true,
    });
    if (!confirmed) return;

    const deletedTitle = note.title || "未命名笔记";
    state.notes = state.notes.filter((item) => item.id !== note.id);
    if (!state.notes.length) {
      state.currentId = null;
      saveState();
      createNote();
    } else {
      state.currentId = filteredNotes().find((item) => item.id !== note.id)?.id || sortedNotes()[0].id;
      const next = currentNote() || sortedNotes()[0];
      state.currentId = next.id;
      setEditorContent(next);
      applyAppearance();
      syncAppearancePanel();
      renderAll();
      saveState();
    }
    showToast(`“${deletedTitle}”已删除`);
  }

  function duplicateCurrentNote() {
    const note = currentNote();
    if (!note) return;
    const now = new Date().toISOString();
    const copy = {
      ...structuredClone(note),
      id: uid("note"),
      title: `${note.title || "未命名笔记"} · 副本`,
      favorite: false,
      createdAt: now,
      updatedAt: now,
    };
    state.notes.unshift(copy);
    state.currentId = copy.id;
    state.filterMode = "all";
    state.searchQuery = "";
    elements.searchInput.value = "";
    setEditorContent(copy);
    applyAppearance();
    syncAppearancePanel();
    renderAll();
    saveState();
    closeMoreMenu();
    showToast("已创建笔记副本");
  }

  function toggleFavorite() {
    const note = currentNote();
    if (!note) return;
    note.favorite = !note.favorite;
    note.updatedAt = new Date().toISOString();
    renderFilters();
    renderNotesList();
    renderHeader();
    scheduleSave();
    showToast(note.favorite ? "已加入重点收藏" : "已取消收藏");
  }

  function openAppearancePanel() {
    syncAppearancePanel();
    elements.appearancePanel.classList.add("is-open");
    elements.appearancePanel.setAttribute("aria-hidden", "false");
    elements.appearanceScrim.classList.add("is-visible");
  }

  function closeAppearancePanel() {
    elements.appearancePanel.classList.remove("is-open");
    elements.appearancePanel.setAttribute("aria-hidden", "true");
    elements.appearanceScrim.classList.remove("is-visible");
  }

  function openMobileSidebar() {
    document.body.classList.add("sidebar-open");
  }

  function closeMobileSidebar() {
    document.body.classList.remove("sidebar-open");
  }

  function toggleMoreMenu(force) {
    const shouldOpen =
      typeof force === "boolean" ? force : elements.moreMenu.hidden;
    elements.moreMenu.hidden = !shouldOpen;
    elements.moreButton.setAttribute("aria-expanded", String(shouldOpen));
  }

  function closeMoreMenu() {
    toggleMoreMenu(false);
  }

  function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " is-error" : ""}`;
    toast.textContent = message;
    elements.toastRegion.append(toast);
    setTimeout(() => {
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 180);
    }, 2600);
  }

  function showModal({
    title,
    message,
    confirmText = "确定",
    cancelText = "取消",
    danger = false,
    input = null,
  } = {}) {
    if (state.activeModal) {
      state.activeModal.finish(null);
    }

    elements.modalTitle.textContent = title || "提示";
    elements.modalMessage.textContent = message || "";
    elements.modalActions.replaceChildren();
    elements.modalBackdrop.hidden = false;

    let inputElement = null;
    if (input) {
      inputElement = document.createElement("input");
      inputElement.className = "modal-input";
      inputElement.type = "text";
      inputElement.placeholder = input.placeholder || "";
      inputElement.maxLength = input.maxLength || 120;
      elements.modalMessage.after(inputElement);
    }

    return new Promise((resolve) => {
      const finish = (value) => {
        if (!inputElement) {
          inputElement = null;
        } else {
          inputElement.remove();
        }
        elements.modalBackdrop.hidden = true;
        elements.modalActions.replaceChildren();
        state.activeModal = null;
        resolve(value);
      };

      const cancelButton = document.createElement("button");
      cancelButton.type = "button";
      cancelButton.textContent = cancelText;
      cancelButton.addEventListener("click", () => finish(null));

      const confirmButton = document.createElement("button");
      confirmButton.type = "button";
      confirmButton.className = danger ? "modal-danger" : "modal-primary";
      confirmButton.textContent = confirmText;
      confirmButton.addEventListener("click", () =>
        finish(inputElement ? inputElement.value.trim() : true),
      );

      elements.modalActions.append(cancelButton, confirmButton);
      state.activeModal = { finish };
      setTimeout(() => {
        if (inputElement) {
          inputElement.focus();
        } else {
          confirmButton.focus();
        }
      }, 30);
    });
  }

  async function addCategory() {
    const name = await showModal({
      title: "新建课程分类",
      message: "给新课程取一个简短的名字，之后可以在分类中快速筛选笔记。",
      confirmText: "创建分类",
      cancelText: "取消",
      input: { placeholder: "例如：生成模型 / 多模态学习", maxLength: 40 },
    });
    if (!name) return;
    if (state.categories.some((category) => category.name === name)) {
      showToast("这个分类已经存在", true);
      return;
    }
    state.categories.push({
      name,
      color: CATEGORY_COLORS[state.categories.length % CATEGORY_COLORS.length],
    });
    renderCategories();
    renderCategorySelects();
    saveState();
    showToast(`已创建分类“${name}”`);
  }

  function saveEditorSelection() {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (
      elements.editorContent.contains(range.commonAncestorContainer) ||
      range.commonAncestorContainer === elements.editorContent
    ) {
      state.savedRange = range.cloneRange();
    }
  }

  function restoreEditorSelection() {
    elements.editorContent.focus({ preventScroll: true });
    const selection = window.getSelection();
    if (!selection) return;
    if (state.savedRange) {
      selection.removeAllRanges();
      selection.addRange(state.savedRange);
      return;
    }
    const range = document.createRange();
    range.selectNodeContents(elements.editorContent);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function updateToolbarState() {
    const commands = ["bold", "italic", "underline", "strikeThrough", "insertUnorderedList", "insertOrderedList"];
    for (const command of commands) {
      const button = elements.editorToolbar.querySelector(`[data-command="${command}"]`);
      if (!button) continue;
      try {
        button.classList.toggle("is-active", document.queryCommandState(command));
      } catch {
        button.classList.remove("is-active");
      }
    }

    let block = "p";
    const selection = window.getSelection();
    if (selection?.anchorNode) {
      const element =
        selection.anchorNode.nodeType === Node.ELEMENT_NODE
          ? selection.anchorNode
          : selection.anchorNode.parentElement;
      const heading = element?.closest("h1, h2, h3");
      if (heading) block = heading.tagName.toLowerCase();
    }
    elements.blockFormat.value = block;
  }

  function handleToolbarCommand(button) {
    restoreEditorSelection();
    const command = button.dataset.command;
    const value = button.dataset.value || null;
    try {
      document.execCommand("styleWithCSS", false, true);
      document.execCommand(command, false, value);
      const note = currentNote();
      if (note) {
        note.content = elements.editorContent.innerHTML;
        markDirty({ updateList: true });
      }
      updateToolbarState();
    } catch (error) {
      console.warn("格式命令执行失败", error);
    }
  }

  function createLink() {
    restoreEditorSelection();
    const url = window.prompt("输入链接地址", "https://");
    if (!url || url === "https://") return;
    try {
      document.execCommand("createLink", false, url);
      const note = currentNote();
      if (note) {
        note.content = sanitizeHTML(elements.editorContent.innerHTML);
        elements.editorContent.innerHTML = note.content;
        markDirty({ updateList: true });
      }
    } catch {
      showToast("链接插入失败", true);
    }
  }

  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 800);
  }

  function safeFilePart(value) {
    return String(value || "笔记")
      .replace(/[\\/:*?"<>|]/g, "-")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
  }

  function dateFilePart() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  function buildExport(notes) {
    return {
      version: 1,
      app: "Paper AI",
      exportedAt: new Date().toISOString(),
      selectedId: state.currentId,
      categories: state.categories,
      notes,
    };
  }

  function exportAllNotes() {
    const payload = buildExport(state.notes);
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `Paper-AI-课程笔记备份-${dateFilePart()}.json`,
      "application/json;charset=utf-8",
    );
    showToast(`已导出 ${state.notes.length} 篇笔记`);
  }

  function exportCurrentNote() {
    const note = currentNote();
    if (!note) return;
    const payload = buildExport([note]);
    downloadBlob(
      JSON.stringify(payload, null, 2),
      `Paper-AI-${safeFilePart(note.title || "未命名笔记")}-${dateFilePart()}.json`,
      "application/json;charset=utf-8",
    );
    closeMoreMenu();
    showToast("本篇笔记已导出");
  }

  async function importNotes(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const incomingRaw = Array.isArray(payload)
        ? payload
        : Array.isArray(payload.notes)
          ? payload.notes
          : payload?.id
            ? [payload]
            : null;
      if (!incomingRaw?.length) throw new Error("文件中没有可识别的笔记");

      const confirmed = await showModal({
        title: "导入笔记备份？",
        message: `检测到 ${incomingRaw.length} 篇笔记。相同 ID 的笔记会更新，其他笔记会追加到当前列表。`,
        confirmText: "开始导入",
        cancelText: "取消",
      });
      if (!confirmed) return;

      if (Array.isArray(payload.categories)) {
        for (const category of normalizeCategories(payload.categories)) {
          if (!state.categories.some((item) => item.name === category.name)) {
            state.categories.push(category);
          }
        }
      }

      let imported = 0;
      for (const raw of incomingRaw) {
        if (!raw || typeof raw !== "object") continue;
        const note = normalizeNote(raw);
        if (!state.categories.some((category) => category.name === note.category)) {
          state.categories.push({
            name: note.category,
            color: CATEGORY_COLORS[state.categories.length % CATEGORY_COLORS.length],
          });
        }
        const existingIndex = state.notes.findIndex((item) => item.id === note.id);
        if (existingIndex >= 0) {
          state.notes[existingIndex] = note;
        } else {
          state.notes.push(note);
        }
        imported += 1;
      }

      if (!imported) throw new Error("没有找到有效的笔记");
      state.currentId = incomingRaw[0]?.id || state.currentId;
      const chosen = currentNote() || sortedNotes()[0];
      state.currentId = chosen.id;
      state.filterMode = "all";
      state.searchQuery = "";
      elements.searchInput.value = "";
      setEditorContent(chosen);
      applyAppearance();
      syncAppearancePanel();
      renderAll();
      saveState();
      showToast(`成功导入 ${imported} 篇笔记`);
    } catch (error) {
      console.error(error);
      showToast(error.message || "导入失败，请检查备份文件", true);
    } finally {
      elements.importInput.value = "";
    }
  }

  function printCurrentNote() {
    saveState();
    const note = currentNote();
    if (!note) return;
    const previousTitle = document.title;
    document.title = `${note.title || "未命名笔记"} · Paper AI`;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = previousTitle;
      },
      { once: true },
    );
    closeMoreMenu();
    setTimeout(() => window.print(), 80);
  }

  function applyStylePreset(name) {
    const presets = {
      classic: {
        paper: "warm",
        paperColor: "",
        font: '"SimSun", "Songti SC", serif',
        customFont: "",
        fontSize: 19,
        lineHeight: 1.95,
        pageWidth: 820,
      },
      lab: {
        paper: "dots",
        paperColor: "#f7f8f2",
        font: '"JetBrains Mono", "Cascadia Code", "SFMono-Regular", monospace',
        customFont: "",
        fontSize: 16,
        lineHeight: 1.85,
        pageWidth: 1000,
      },
      night: {
        paper: "dark",
        paperColor: "",
        font: '"Noto Serif SC", "Source Han Serif SC", "SimSun", serif',
        customFont: "",
        fontSize: 18,
        lineHeight: 1.95,
        pageWidth: 780,
      },
    };
    if (!presets[name]) return;
    updateAppearance(presets[name]);
    const labels = { classic: "课堂手记", lab: "算法实验", night: "深夜阅读" };
    showToast(`已切换为“${labels[name]}”风格`);
  }

  function bindEvents() {
    elements.newNoteButton.addEventListener("click", createNote);
    elements.menuButton.addEventListener("click", openMobileSidebar);
    elements.closeSidebarButton.addEventListener("click", closeMobileSidebar);
    elements.sidebarScrim.addEventListener("click", closeMobileSidebar);

    document.querySelectorAll(".filter-button").forEach((button) => {
      button.addEventListener("click", () => {
        state.filterMode = button.dataset.filter;
        state.filterValue = button.dataset.filter;
        renderFilters();
        renderCategories();
        renderNotesList();
        closeMobileSidebar();
      });
    });

    elements.categoryList.addEventListener("click", (event) => {
      const button = event.target.closest(".category-button");
      if (!button) return;
      state.filterMode = "category";
      state.filterValue = button.dataset.category;
      renderFilters();
      renderCategories();
      renderNotesList();
      closeMobileSidebar();
    });

    elements.notesList.addEventListener("click", (event) => {
      const card = event.target.closest(".note-card");
      if (card?.dataset.noteId) selectNote(card.dataset.noteId);
    });

    elements.searchInput.addEventListener("input", () => {
      state.searchQuery = elements.searchInput.value.trim();
      renderNotesList();
    });

    elements.manageCategoriesButton.addEventListener("click", addCategory);

    elements.noteTitle.addEventListener("input", () => {
      const note = currentNote();
      if (!note) return;
      note.title = elements.noteTitle.value.slice(0, 120);
      markDirty({ updateList: true });
      elements.breadcrumbTitle.textContent = note.title || "未命名笔记";
    });

    elements.tagsInput.addEventListener("input", () => {
      const note = currentNote();
      if (!note) return;
      note.tags = normalizeTags(elements.tagsInput.value);
      markDirty({ updateList: true });
    });

    elements.categorySelect.addEventListener("change", () => {
      const note = currentNote();
      if (!note) return;
      note.category = elements.categorySelect.value;
      markDirty();
      renderCategories();
      renderFilters();
      renderNotesList();
      renderHeader();
    });

    elements.editorContent.addEventListener("input", () => {
      const note = currentNote();
      if (!note) return;
      note.content = elements.editorContent.innerHTML;
      markDirty({ updateList: true });
    });

    elements.editorContent.addEventListener("keyup", () => {
      saveEditorSelection();
      updateToolbarState();
    });
    elements.editorContent.addEventListener("mouseup", () => {
      saveEditorSelection();
      updateToolbarState();
    });
    elements.editorContent.addEventListener("blur", saveEditorSelection);

    document.addEventListener("selectionchange", () => {
      saveEditorSelection();
      if (document.activeElement === elements.editorContent) updateToolbarState();
    });

    elements.editorContent.addEventListener("paste", (event) => {
      event.preventDefault();
      const html = event.clipboardData?.getData("text/html");
      const text = event.clipboardData?.getData("text/plain") || "";
      if (html) {
        document.execCommand("insertHTML", false, sanitizeHTML(html));
      } else {
        document.execCommand("insertText", false, text);
      }
    });

    elements.editorContent.addEventListener("drop", (event) => {
      if (!event.dataTransfer?.files?.length) return;
      event.preventDefault();
      showToast("暂不支持直接插入图片，请使用文字或代码记笔记", true);
    });

    elements.editorToolbar.addEventListener("mousedown", (event) => {
      if (event.target.closest("button")) event.preventDefault();
    });

    elements.editorToolbar.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.action === "createLink") {
        createLink();
      } else if (button.dataset.command) {
        handleToolbarCommand(button);
      }
    });

    elements.blockFormat.addEventListener("change", () => {
      restoreEditorSelection();
      document.execCommand("formatBlock", false, `<${elements.blockFormat.value}>`);
      const note = currentNote();
      if (note) {
        note.content = elements.editorContent.innerHTML;
        markDirty({ updateList: true });
      }
    });

    elements.favoriteButton.addEventListener("click", toggleFavorite);
    elements.printButton.addEventListener("click", printCurrentNote);
    elements.duplicateButton.addEventListener("click", duplicateCurrentNote);
    elements.downloadNoteButton.addEventListener("click", exportCurrentNote);
    elements.deleteNoteButton.addEventListener("click", () => {
      closeMoreMenu();
      deleteCurrentNote();
    });

    elements.moreButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleMoreMenu();
    });
    elements.moreMenu.addEventListener("click", (event) => event.stopPropagation());
    document.addEventListener("click", closeMoreMenu);

    elements.appearanceButton.addEventListener("click", openAppearancePanel);
    elements.closeAppearanceButton.addEventListener("click", closeAppearancePanel);
    elements.appearanceScrim.addEventListener("click", closeAppearancePanel);

    elements.paperOptions.addEventListener("click", (event) => {
      const button = event.target.closest(".paper-option");
      if (!button) return;
      updateAppearance({ paper: button.dataset.paper, paperColor: "" });
    });

    elements.paperColorInput.addEventListener("input", () => {
      updateAppearance({ paperColor: elements.paperColorInput.value });
    });

    elements.resetPaperColorButton.addEventListener("click", () => {
      updateAppearance({ paperColor: "" });
    });

    elements.fontSelect.addEventListener("change", () => {
      if (elements.fontSelect.selectedIndex < 0) return;
      updateAppearance({
        font: elements.fontSelect.value,
        customFont: "",
      });
    });

    elements.customFontInput.addEventListener("input", () => {
      clearTimeout(state.customFontTimer);
      state.customFontTimer = setTimeout(() => {
        updateAppearance({ customFont: sanitizeFontName(elements.customFontInput.value) });
      }, 250);
    });

    elements.fontSizeInput.addEventListener("input", () => {
      updateAppearance({ fontSize: clamp(elements.fontSizeInput.value, 14, 28) });
    });
    elements.lineHeightInput.addEventListener("input", () => {
      updateAppearance({ lineHeight: clamp(elements.lineHeightInput.value, 1.4, 2.5) });
    });
    elements.pageWidthInput.addEventListener("input", () => {
      updateAppearance({ pageWidth: clamp(elements.pageWidthInput.value, 640, 1080) });
    });

    elements.stylePresets.addEventListener("click", (event) => {
      const button = event.target.closest("[data-preset]");
      if (button) applyStylePreset(button.dataset.preset);
    });

    elements.exportAllButton.addEventListener("click", exportAllNotes);
    elements.importButton.addEventListener("click", () => elements.importInput.click());
    elements.importInput.addEventListener("change", () => importNotes(elements.importInput.files?.[0]));

    elements.modalBackdrop.addEventListener("click", (event) => {
      if (event.target === elements.modalBackdrop && state.activeModal) {
        state.activeModal.finish(null);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        if (state.activeModal) {
          state.activeModal.finish(null);
          return;
        }
        closeAppearancePanel();
        closeMoreMenu();
        closeMobileSidebar();
      }

      if (state.activeModal) {
        if (event.key === "Enter" && event.target.matches(".modal-input")) {
          event.preventDefault();
          elements.modalActions.querySelector(".modal-primary, .modal-danger")?.click();
        }
        return;
      }

      const isTyping = event.target.matches(
        "input, textarea, select, [contenteditable='true']",
      );
      const modifier = event.ctrlKey || event.metaKey;

      if (modifier && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveState();
        showToast("笔记已保存");
        return;
      }

      if (modifier && event.key.toLowerCase() === "k") {
        event.preventDefault();
        elements.searchInput.focus();
        elements.searchInput.select();
        return;
      }

      if (!isTyping && event.key === "/") {
        event.preventDefault();
        elements.searchInput.focus();
        return;
      }

      if (!isTyping && !modifier && event.key.toLowerCase() === "n") {
        event.preventDefault();
        createNote();
      }
    });

    window.addEventListener("beforeunload", saveState);
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMobileSidebar();
    });

    setInterval(() => {
      updateCurrentMeta();
      const now = state.lastSavedAt || new Date();
      if (!state.saveTimer) {
        elements.saveStatus.textContent = `已保存 ${now.toLocaleTimeString("zh-CN", {
          hour: "2-digit",
          minute: "2-digit",
        })}`;
      }
    }, 60000);
  }

  function initialize() {
    loadInitialState();
    bindEvents();
    const note = currentNote();
    if (note) {
      setEditorContent(note);
      applyAppearance();
    }
    renderAll();
    renderSaveStatus("saved");
    try {
      document.execCommand("defaultParagraphSeparator", false, "p");
    } catch {
      // The editor still works with the browser's default paragraph separator.
    }
    saveState();

    if (location.hash === "#appearance") {
      openAppearancePanel();
    }

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch((error) => {
        console.warn("离线缓存注册失败", error);
      });
    }
  }

  initialize();
})();
