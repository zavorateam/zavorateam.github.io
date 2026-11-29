(function () {
  "use strict";
  const file = new URLSearchParams(location.search).get("file");
  if (!file) return;
  const routes = {
    "anycraft.ztmf": "/pages/formatters/", "boring.ztmf": "/pages/links/",
    "menu.ztmf": "/pages/learning/", "accums.ztmf": "/pages/accumulators/",
    "mod.ztmf": "/pages/mods/", "checker.ztmf": "/pages/link-checker/",
    "country.ztmf": "/pages/countries/", "favgen.ztmf": "/pages/favicon-generator/",
    "textovod.ztmf": "/pages/textovod/", "index.ztmf": "/"
  };
  location.replace(routes[file] || "/");
})();
