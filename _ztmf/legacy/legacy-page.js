import { mountLegacyPage } from "/assets/legacy-page-runtime.js";

export default Object.freeze({
  apiVersion: 1,
  root: "section",
  props: { page: { type: "string", required: true } },
  events: {},
  create(context) {
    const root = document.createElement("section");
    root.className = "legacy-page-root";
    root.style.display = "block";
    root.style.minHeight = "100vh";
    const controller = new AbortController();
    const abort = () => controller.abort(context.signal.reason);
    context.signal.addEventListener("abort", abort, { once: true });
    let cleanup = () => {};

    mountLegacyPage(root, context.props.page, controller.signal).then((dispose) => {
      cleanup = dispose;
      if (controller.signal.aborted) cleanup();
    }).catch((error) => {
      if (!controller.signal.aborted) {
        const message = document.createElement("p");
        message.className = "legacy-page-error";
        message.textContent = "Не удалось открыть страницу: " + error.message;
        root.replaceChildren(message);
      }
    });

    return {
      root,
      destroy() {
        controller.abort();
        context.signal.removeEventListener("abort", abort);
        cleanup();
        root.replaceChildren();
      }
    };
  }
});
