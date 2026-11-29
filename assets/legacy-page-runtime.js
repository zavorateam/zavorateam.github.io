const CONFIG = "/assets/legacy-pages.json";

function el(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = String(value);
  return node;
}

function mountChecker(root, signal) {
  const input = root.querySelector("#urls");
  const button = root.querySelector("#checkButton");
  const progress = root.querySelector("#progressBar");
  const results = root.querySelector("#results");
  const stats = root.querySelector("#stats");
  if (!input || !button || !progress || !results || !stats) return () => {};

  const requests = new Set();
  let destroyed = false;
  let total = 0, checked = 0, working = 0, broken = 0, unknown = 0;

  function update() {
    stats.textContent = "Всего: " + total + " · Работают: " + working +
      " · HTTP-ошибки: " + broken + " · Не проверено (CORS/сеть): " + unknown +
      " · Осталось: " + (total - checked);
    progress.style.width = (total ? checked / total * 100 : 0) + "%";
    if (checked === total) button.disabled = false;
  }

  function validate(raw) {
    let url;
    try { url = new URL(raw); } catch { throw new Error("Некорректный URL"); }
    if (!["http:", "https:"].includes(url.protocol)) throw new Error("Разрешены только HTTP(S)");
    if (url.username || url.password) throw new Error("URL с логином или паролем запрещён");
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
        host === "::1" || host === "[::1]" || host === "0.0.0.0" ||
        host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:")) {
      throw new Error("Локальные адреса не проверяются");
    }
    const match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (match) {
      const octets = match.slice(1).map(Number);
      if (octets.some(x => x > 255) || octets[0] === 10 || octets[0] === 127 || octets[0] === 0 ||
          (octets[0] === 169 && octets[1] === 254) || (octets[0] === 192 && octets[1] === 168) ||
          (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)) {
        throw new Error("Частный IP запрещён");
      }
    }
    return url.href;
  }

  async function check(raw) {
    const row = el("div", "link-item loading");
    const link = el("a", "url-value", raw);
    link.href = raw;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const status = el("span", "status loading", "Проверка…");
    row.append(link, status);
    results.append(row);

    let url;
    try { url = validate(raw); }
    catch (error) {
      checked++; unknown++;
      row.className = "link-item bad";
      status.className = "status bad";
      status.textContent = error.message;
      update();
      return;
    }

    const controller = new AbortController();
    requests.add(controller);
    const abort = () => controller.abort(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, {
        method: "HEAD", mode: "cors", credentials: "omit",
        redirect: "follow", cache: "no-store", signal: controller.signal
      });
      checked++;
      if (response.ok) {
        working++;
        row.className = "link-item good";
        status.className = "status good";
        status.textContent = "HTTP " + response.status;
      } else {
        broken++;
        row.className = "link-item bad";
        status.className = "status bad";
        status.textContent = "HTTP " + response.status;
      }
    } catch (error) {
      if (destroyed || signal.aborted) return;
      checked++; unknown++;
      row.className = "link-item bad";
      status.className = "status bad";
      status.textContent = controller.signal.aborted ? "Тайм-аут" : "CORS/сеть: статус не подтверждён";
    } finally {
      window.clearTimeout(timer);
      requests.delete(controller);
      signal.removeEventListener("abort", abort);
      if (!destroyed && !signal.aborted) update();
    }
  }

  async function run() {
    const values = input.value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (!values.length) { stats.textContent = "Введите URL для проверки."; return; }
    if (values.length > 100) { stats.textContent = "Лимит одного запуска — 100 URL."; return; }
    requests.forEach(controller => controller.abort());
    requests.clear();
    results.replaceChildren();
    total = values.length;
    checked = working = broken = unknown = 0;
    button.disabled = true;
    update();
    let cursor = 0;
    await Promise.all(Array.from({ length: Math.min(4, values.length) }, async () => {
      while (!destroyed && !signal.aborted) {
        const index = cursor++;
        if (index >= values.length) return;
        await check(values[index]);
      }
    }));
    if (!destroyed && !signal.aborted) button.disabled = false;
  }

  button.addEventListener("click", run, { signal });
  return () => {
    destroyed = true;
    requests.forEach(controller => controller.abort());
    requests.clear();
  };
}

function mountCountries(root, signal) {
  const tbody = root.querySelector("#countriesTableBody");
  const loading = root.querySelector(".table-container .loading");
  const table = tbody && tbody.closest("table");
  if (!tbody || !table) return () => {};
  fetch("/assets/loaded.xml", { credentials: "same-origin", signal, cache: "force-cache" })
    .then(async response => {
      if (!response.ok) throw new Error("HTTP " + response.status);
      const size = Number(response.headers.get("content-length") || 0);
      if (size > 2 * 1024 * 1024) throw new Error("XML file is too large");
      const source = await response.text();
      if (source.length > 2 * 1024 * 1024) throw new Error("XML file is too large");
      const xml = new DOMParser().parseFromString(source, "application/xml");
      if (xml.querySelector("parsererror")) throw new Error("Invalid XML");
      const records = [...xml.getElementsByTagName("country")];
      if (records.length > 1000) throw new Error("Too many country records");
      const fields = ["name", "fullname", "english", "alpha2", "alpha3", "iso", "location", "location-precise"];
      const fragment = document.createDocumentFragment();
      for (const record of records) {
        const row = el("tr");
        for (const field of fields) {
          const cell = el("td");
          cell.textContent = record.getElementsByTagName(field)[0]?.textContent || "—";
          row.append(cell);
        }
        fragment.append(row);
      }
      tbody.replaceChildren(fragment);
      table.style.display = "table";
      loading?.remove();
    })
    .catch(error => {
      if (!signal.aborted && loading) loading.textContent = "Ошибка загрузки: " + error.message;
    });
  return () => {};
}

function mountFavgen(root, signal) {
  const fileInput = root.querySelector("#imageInput");
  const uploadArea = root.querySelector("#uploadArea");
  const button = root.querySelector("#generateButton");
  const preview = root.querySelector("#previewContainer");
  const htmlCode = root.querySelector("#htmlCode");
  const jsonCode = root.querySelector("#manifestCode");
  if (!fileInput || !uploadArea || !button || !preview || !htmlCode || !jsonCode) return () => {};

  const sizes = [16, 32, 48, 180, 192, 512].map(size => ({
    size,
    name: size === 180 ? "apple-touch-icon.png" :
      size === 192 ? "android-chrome-192x192.png" :
      size === 512 ? "android-chrome-512x512.png" : "favicon-" + size + "x" + size + ".png"
  }));
  const urls = new Set();
  const timers = new Set();
  let bitmap = null;
  let destroyed = false;

  function showMessage(message) {
    if (destroyed) return;
    let status = root.querySelector(".favicon-status");
    if (!status) { status = el("p", "favicon-status"); preview.before(status); }
    status.textContent = message;
  }

  function renderPreview(image) {
    preview.replaceChildren();
    for (const item of sizes) {
      const canvas = document.createElement("canvas");
      canvas.width = item.size;
      canvas.height = item.size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D недоступен");
      ctx.drawImage(image, 0, 0, item.size, item.size);
      const tile = el("div", "icon-preview");
      const img = el("img");
      img.alt = item.name;
      img.width = item.size;
      img.height = item.size;
      img.src = canvas.toDataURL("image/png");
      tile.append(img, el("p", "", item.size + "×" + item.size), el("small", "", item.name));
      preview.append(tile);
    }
  }

  async function load(file) {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      showMessage("Поддерживаются только PNG, JPEG и WebP. SVG запрещён.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showMessage("Файл превышает лимит 10 МиБ.");
      return;
    }
    try {
      const next = await createImageBitmap(file);
      if (destroyed || signal.aborted) { next.close(); return; }
      if (next.width > 4096 || next.height > 4096 || next.width * next.height > 16000000) {
        next.close();
        showMessage("Размер превышает 4096×4096 или 16 Мп.");
        return;
      }
      bitmap?.close();
      bitmap = next;
      renderPreview(bitmap);
      button.disabled = false;
      htmlCode.textContent = [
        '<link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png">',
        '<link rel="icon" type="image/png" sizes="16x16" href="favicon-16x16.png">',
        '<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">',
        '<link rel="manifest" href="manifest.json">'
      ].join("\n");
      jsonCode.textContent = JSON.stringify({
        name: "Моё приложение", short_name: "Приложение",
        icons: [
          { src: "android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "android-chrome-512x512.png", sizes: "512x512", type: "image/png" }
        ],
        theme_color: "#ffffff", background_color: "#ffffff", display: "standalone"
      }, null, 2);
    } catch (error) {
      showMessage("Не удалось прочитать изображение: " + error.message);
    }
  }

  async function generate() {
    if (!bitmap) return;
    button.disabled = true;
    try {
      for (const item of sizes) {
        if (destroyed || signal.aborted) return;
        const canvas = document.createElement("canvas");
        canvas.width = item.size;
        canvas.height = item.size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D недоступен");
        ctx.drawImage(bitmap, 0, 0, item.size, item.size);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("Ошибка PNG");
        const url = URL.createObjectURL(blob);
        urls.add(url);
        const link = el("a");
        link.href = url;
        link.download = item.name;
        root.append(link);
        link.click();
        link.remove();
        const timer = window.setTimeout(() => {
          URL.revokeObjectURL(url);
          urls.delete(url);
          timers.delete(timer);
        }, 2000);
        timers.add(timer);
      }
      showMessage("Подготовлено 6 PNG-файлов.");
    } catch (error) {
      showMessage("Ошибка генерации: " + error.message);
    } finally {
      if (!destroyed && !signal.aborted) button.disabled = !bitmap;
    }
  }

  async function copy(id) {
    const target = id === "htmlCode" ? htmlCode : jsonCode;
    try {
      await navigator.clipboard.writeText(target.textContent);
      showMessage("Скопировано.");
    } catch {
      const range = document.createRange();
      range.selectNodeContents(target);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      showMessage("Выделите текст и скопируйте вручную.");
    }
  }

  fileInput.addEventListener("change", () => load(fileInput.files && fileInput.files[0]), { signal });
  uploadArea.addEventListener("click", () => fileInput.click(), { signal });
  uploadArea.addEventListener("dragover", event => {
    event.preventDefault();
    uploadArea.classList.add("dragover");
  }, { signal });
  uploadArea.addEventListener("dragleave", () => uploadArea.classList.remove("dragover"), { signal });
  uploadArea.addEventListener("drop", event => {
    event.preventDefault();
    uploadArea.classList.remove("dragover");
    load(event.dataTransfer && event.dataTransfer.files[0]);
  }, { signal });
  button.addEventListener("click", generate, { signal });
  root.querySelector('[data-legacy-action="copy-htmlCode"]')?.addEventListener("click", () => copy("htmlCode"), { signal });
  root.querySelector('[data-legacy-action="copy-manifestCode"]')?.addEventListener("click", () => copy("manifestCode"), { signal });

  return () => {
    destroyed = true;
    bitmap?.close();
    timers.forEach(window.clearTimeout);
    urls.forEach(URL.revokeObjectURL);
    timers.clear();
    urls.clear();
  };
}

export async function mountLegacyPage(root, pageId, signal) {
  const response = await fetch("/assets/legacy-pages.json", {
    credentials: "same-origin",
    cache: "force-cache",
    signal
  });
  if (!response.ok) throw new Error("Не удалось загрузить конфигурацию: HTTP " + response.status);
  const length = Number(response.headers.get("content-length") || 0);
  if (length > 2 * 1024 * 1024) throw new Error("Конфигурация превышает 2 МиБ");
  const source = await response.text();
  if (source.length > 2 * 1024 * 1024) throw new Error("Конфигурация превышает 2 МиБ");
  const page = JSON.parse(source)[pageId];
  if (!page) throw new Error("Страница не найдена: " + pageId);
  if (signal.aborted) return () => {};
  if (/<script\b|\son[a-z]+\s*=|javascript:/i.test(page.html)) throw new Error("Запрещённая HTML-конструкция");
  const safeCss = String(page.css || "").replace(/\/\*[\s\S]*?\*\//g, "");
  if (/@import\b|\burl\s*\(|\bexpression\s*\(|(^|[;{]\s*)behavior\s*:|-moz-binding\s*:/i.test(safeCss)) {
    throw new Error("Запрещённая CSS-зависимость");
  }

  root.innerHTML = page.html;
  document.title = page.title || "ZavoraTeam";
  let commonLink = null;
  let styleNode = null;
  let newIcon = null;
  if (page.commonStyles && !document.querySelector('link[data-legacy-common-styles]')) {
    commonLink = document.createElement("link");
    commonLink.rel = "stylesheet";
    commonLink.href = "/assets/common_styles.css";
    commonLink.dataset.legacyCommonStyles = "true";
    document.head.append(commonLink);
  }
  if (String(page.css || "").trim()) {
    styleNode = document.createElement("style");
    styleNode.dataset.legacyPageStyle = pageId;
    styleNode.textContent = page.css;
    document.head.append(styleNode);
  }
  if (page.favicon) {
    let icon = document.querySelector('link[rel="icon"]');
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      newIcon = icon;
      document.head.append(icon);
    }
    icon.href = page.favicon;
  }

  let cleanup = () => {};
  if (page.tool === "checker") cleanup = mountChecker(root, signal);
  else if (page.tool === "countries") cleanup = mountCountries(root, signal);
  else if (page.tool === "favgen") cleanup = mountFavgen(root, signal);

  return () => {
    cleanup();
    styleNode?.remove();
    commonLink?.remove();
    newIcon?.remove();
  };
}
