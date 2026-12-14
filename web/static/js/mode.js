/* Light / dark mode at page start. Loaded in the <head> of every page, so the
   saved colour mode is used before the page is drawn (no flash). */
document.documentElement.dataset.theme = localStorage.getItem("qa-forge-mode") || "light";
