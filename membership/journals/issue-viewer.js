(() => {
  const page = new URLSearchParams(window.location.search).get("page");
  if (page === null || window.location.hash) return;

  const target = /^[1-9]\d*$/.test(page) && document.getElementById(`page-${page}`);
  if (!target) {
    document.getElementById("page-message").textContent = "Page not found. Showing the beginning of the issue.";
    return;
  }
  target.scrollIntoView();
})();
