(() => {
  const form = document.getElementById("archive-search");
  const input = document.getElementById("archive-query");
  const status = document.getElementById("search-status");
  const results = document.getElementById("search-results");
  let data;
  let searchId = 0;

  const normalize = (text) => text.toLocaleLowerCase().replace(/-\s+/g, "").replace(/\s+/g, " ");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const currentSearch = ++searchId;
    const query = normalize(input.value.trim());
    if (!query) {
      status.textContent = "Enter a search term.";
      results.replaceChildren();
      return;
    }

    status.textContent = "Searching…";
    results.replaceChildren();
    try {
      if (!data) {
        const response = await fetch("search-data.json?v=2");
        if (!response.ok) throw new Error(`Search data returned ${response.status}`);
        data = await response.json();
      }
      if (currentSearch !== searchId) return;

      const words = query.split(" ");
      let count = 0;
      for (const issue of data) {
        const issueText = normalize(`${issue.title} ${issue.date}`);
        const issueMatches = words.every((word) => issueText.includes(word));
        const matches = [];
        issue.pages.forEach((text, index) => {
          const normalized = normalize(text);
          if (words.every((word) => normalized.includes(word)) ||
              (!issueMatches && words.every((word) => `${issueText} ${normalized}`.includes(word)))) {
            matches.push(index + 1);
          }
        });
        if (!issueMatches && matches.length === 0) continue;

        const section = document.createElement("section");
        const heading = document.createElement("h2");
        const link = document.createElement("a");
        link.href = issue.viewer;
        link.textContent = `${issue.title} – ${issue.date}`;
        heading.append(link);
        section.append(heading);
        if (issueMatches) {
          const description = document.createElement("p");
          description.textContent = "Issue title or date matches.";
          section.append(description);
          count++;
        }
        if (matches.length) {
          const list = document.createElement("ul");
          for (const page of matches) {
            const item = document.createElement("li");
            const pageLink = document.createElement("a");
            pageLink.href = `${issue.viewer}#page-${page}`;
            pageLink.textContent = `Page ${page}`;
            item.append(pageLink);
            list.append(item);
            count++;
          }
          section.append(list);
        }
        results.append(section);
      }
      status.textContent = count ? `${count} result${count === 1 ? "" : "s"} found.` : "No results found.";
    } catch (error) {
      if (currentSearch !== searchId) return;
      console.error("Unable to search the journal archive:", error);
      status.textContent = "The search data could not be loaded. Please try again.";
    }
  });
})();
