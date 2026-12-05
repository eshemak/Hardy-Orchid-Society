(() => {
  const frame = document.getElementById("issue-pdf");
  const page = new URLSearchParams(window.location.search).get("page");
  if (page === null) return;

  if (!/^[1-9]\d*$/.test(page) || Number(page) > Number(frame.dataset.pages)) {
    document.getElementById("page-message").textContent = "Page not found. Showing the beginning of the issue.";
    return;
  }
  frame.src = `${frame.getAttribute("src")}#page=${page}`;
})();
