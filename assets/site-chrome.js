(function () {
  "use strict";
  if (document.querySelector("[data-site-chrome-mounted]")) return;
  const script = document.currentScript;
  const showBack = script && script.dataset.back === "true";
  const themeKey = "lumo-theme";
  let theme = "light";
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === "dark" || saved === "light") theme = saved;
  } catch {}

  const style = document.createElement("style");
  style.textContent = [
    ".site-chrome-button{position:fixed;z-index:10000;width:48px;height:48px;border:0;border-radius:50%;",
    "display:grid;place-items:center;background:var(--green-main,#28a745);color:#fff;",
    "box-shadow:0 4px 15px rgba(0,0,0,.24);font:24px/1 Arial,sans-serif;text-decoration:none;cursor:pointer;",
    "transition:transform .16s ease,background .16s ease}",
    ".site-chrome-button:hover{transform:scale(1.05);background:var(--green-hover,#218838)}",
    ".site-chrome-theme{right:24px;bottom:24px}",
    ".site-chrome-back{left:24px;bottom:24px;font-size:26px}",
    "@media(max-width:600px){.site-chrome-button{width:44px;height:44px}.site-chrome-theme{right:12px;bottom:12px}.site-chrome-back{left:12px;bottom:12px}}"
  ].join("");
  document.head.append(style);

  function applyTheme(next) {
    theme = next;
    document.body.dataset.theme = theme;
    document.body.classList.toggle("dark-mode", theme === "dark");
    document.documentElement.classList.toggle("lumo-dark", theme === "dark");
    if (theme === "light") {
      document.documentElement.style.setProperty("--bg-color", "#ffffff");
      document.documentElement.style.setProperty("--text-color", "rgba(18,18,18,1)");
      document.documentElement.style.setProperty("--header-color", "rgba(133,133,133,1)");
    } else {
      document.documentElement.style.setProperty("--bg-color", "rgba(18,18,18,1)");
      document.documentElement.style.setProperty("--text-color", "rgba(230,230,230,1)");
      document.documentElement.style.setProperty("--header-color", "rgba(230,230,230,1)");
    }
    themeButton.textContent = theme === "dark" ? "☾" : "☀";
    themeButton.title = theme === "dark" ? "Тёмная тема" : "Светлая тема";
    themeButton.setAttribute("aria-label", "Переключить тему");
    try { localStorage.setItem(themeKey, theme); } catch {}
  }

  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.className = "site-chrome-button site-chrome-theme";
  themeButton.dataset.siteChromeMounted = "true";
  themeButton.addEventListener("click", () => applyTheme(theme === "dark" ? "light" : "dark"));
  document.body.append(themeButton);
  if (showBack) {
    const back = document.createElement("a");
    back.className = "site-chrome-button site-chrome-back";
    back.href = "/pages/formatters/";
    back.textContent = "←";
    back.title = "Назад к инструментам";
    back.setAttribute("aria-label", "Назад к инструментам");
    document.body.append(back);
  }
  applyTheme(theme);
})();
