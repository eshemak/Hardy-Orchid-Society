(() => {
  const root = "/Hardy-Orchid-Society/";
  const main = document.querySelector("main");
  const hero = document.querySelector("body > .hero");
  const breadcrumb = main.querySelector("#site-breadcrumbs");
  const page = location.pathname.slice(root.length);
  const bar = document.createElement("div");
  bar.className = "cms-bar";
  bar.hidden = true;
  bar.setAttribute("aria-label", "Identification guide administration");
  bar.innerHTML = `
    <button class="cms-edit" type="button" aria-label="Edit this page" title="Edit this page" hidden>✎ Edit page</button>
    <button class="cms-logout" type="button" hidden>Sign out</button>
    <a class="cms-guide" href="/Hardy-Orchid-Society/admin-guide.html" hidden>Editing guide</a>
    <button class="cms-bold" type="button" hidden>Bold</button>
    <button class="cms-italic" type="button" hidden>Italic</button>
    <label class="cms-upload-label" hidden>Image or document <input class="cms-file" type="file" accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"></label>
    <label class="cms-description-label" hidden>Description <input class="cms-description" type="text" placeholder="Image description or document title"></label>
    <button class="cms-upload" type="button" hidden>Upload and insert</button>
    <button class="cms-save" type="button" hidden>Save</button>
    <button class="cms-cancel" type="button" hidden>Cancel</button>
    <span class="cms-message" role="status" aria-live="polite"></span>`;
  document.body.prepend(bar);
  const $ = (selector) => bar.querySelector(selector);
  const message = (text) => {
    $(".cms-message").textContent = text;
    if (text) bar.hidden = false;
  };
  if (!window.supabase) {
    message("The editing service could not be loaded; the original page is shown.");
    return;
  }
  const config = window.identificationConfig;
  const client = window.supabase.createClient(config.url, config.key);
  const editingControls = [".cms-bold", ".cms-italic", ".cms-upload-label", ".cms-description-label", ".cms-upload", ".cms-save", ".cms-cancel"];
  const tags = new Set("a b blockquote br div dl dt dd em figure figcaption h1 h2 h3 h4 hr i img li ol p section span strong table tbody td th thead tr u ul".split(" "));
  const attrs = new Set("alt aria-label aria-labelledby class data-caption data-credit data-index height href id loading rel scope src target title width".split(" "));
  let version = null;
  let editing = false;
  let dirty = false;
  let savedRange = null;

  function safeUrl(value, image) {
    try {
      const url = new URL(value, location.href);
      return (url.protocol === "https:" || url.protocol === "http:" ||
        (!image && (url.protocol === "mailto:" || url.protocol === "tel:"))) ? value : null;
    } catch {
      return null;
    }
  }

  function sanitize(html) {
    const parsed = new DOMParser().parseFromString(html, "text/html");
    const clean = document.createElement("div");
    function copy(node, parent) {
      if (node.nodeType === Node.TEXT_NODE) {
        parent.append(document.createTextNode(node.textContent));
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || !tags.has(node.localName)) return;
      const element = document.createElement(node.localName);
      for (const attr of node.attributes) {
        if (!attrs.has(attr.name)) continue;
        if ((attr.name === "href" || attr.name === "src") && !safeUrl(attr.value, attr.name === "src")) continue;
        element.setAttribute(attr.name, attr.value);
      }
      if (element.localName === "a" && element.getAttribute("target") === "_blank") {
        element.setAttribute("rel", "noopener noreferrer");
      }
      parent.append(element);
      for (const child of node.childNodes) copy(child, element);
    }
    for (const child of parsed.body.childNodes) copy(child, clean);
    return clean.innerHTML;
  }

  function contents() {
    const clone = main.cloneNode(true);
    clone.querySelector("#site-breadcrumbs")?.remove();
    clone.querySelectorAll("#gallery figure").forEach((figure) => {
      const link = figure.querySelector("a[data-index]");
      if (!link) return;
      const caption = figure.querySelector(".gallery-caption strong");
      const credit = figure.querySelector(".gallery-caption .credit");
      if (caption) link.dataset.caption = caption.textContent;
      if (credit) link.dataset.credit = credit.textContent;
    });
    const result = { main: sanitize(clone.innerHTML) };
    if (hero) result.hero = sanitize(hero.innerHTML);
    return result;
  }

  const original = contents();
  function render(content) {
    if (!content || typeof content.main !== "string" ||
        (hero && typeof content.hero !== "string")) {
      throw new Error("The saved page has an invalid format.");
    }
    const fragment = document.createElement("template");
    fragment.innerHTML = sanitize(content.main);
    main.replaceChildren(...(breadcrumb ? [breadcrumb] : []), fragment.content);
    if (hero) hero.innerHTML = sanitize(content.hero);
    document.dispatchEvent(new Event("identification-content-updated"));
  }

  async function readPage() {
    const { data, error } = await client.from("identification_pages")
      .select("content,updated_at").eq("path", page).maybeSingle();
    if (error) throw error;
    version = data ? data.updated_at : null;
    return data ? data.content : original;
  }

  function setEditing(value) {
    editing = value;
    document.body.classList.toggle("cms-editing", value);
    main.contentEditable = value ? "true" : "false";
    if (breadcrumb) breadcrumb.contentEditable = "false";
    if (hero) hero.contentEditable = value ? "true" : "false";
    editingControls.forEach((selector) => { $(selector).hidden = !value; });
    $(".cms-edit").hidden = value;
    $(".cms-logout").hidden = value;
    if (!value) {
      dirty = false;
      savedRange = null;
    }
  }

  async function initialize() {
    try {
      render(await readPage());
    } catch (error) {
      message("Could not load published edits; the original page is shown. " + error.message);
      return;
    }
    try {
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      if (!data.session) return;
      const admin = await client.rpc("is_identification_admin");
      if (admin.error) throw admin.error;
      if (!admin.data) {
        const status = await client.rpc("identification_admin_status");
        if (status.error) throw status.error;
        message(status.data === "password_change_required"
          ? "Change your temporary password before editing. Use Admin login in the footer."
          : "This account is not an identification guide administrator.");
        return;
      }
      $(".cms-edit").hidden = false;
      $(".cms-logout").hidden = false;
      $(".cms-guide").hidden = false;
      bar.hidden = false;
    } catch (error) {
      message("Could not check administrator access: " + error.message);
    }
  }

  $(".cms-edit").addEventListener("click", async () => {
    $(".cms-edit").disabled = true;
    try {
      render(await readPage());
      setEditing(true);
      message("Edit the page directly. Uploads are public; press Save to publish your changes.");
    } catch (error) {
      message("Could not load the latest page for editing: " + error.message);
    } finally {
      $(".cms-edit").disabled = false;
    }
  });
  $(".cms-logout").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) message("Could not sign out: " + error.message);
    else location.reload();
  });
  main.addEventListener("input", () => { if (editing) dirty = true; });
  hero?.addEventListener("input", () => { if (editing) dirty = true; });
  document.addEventListener("paste", (event) => {
    if (!editing || !(main.contains(event.target) || hero?.contains(event.target))) return;
    event.preventDefault();
    document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
  });
  document.addEventListener("click", (event) => {
    if (editing && event.target.closest("a") && (main.contains(event.target) || hero?.contains(event.target))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  document.addEventListener("selectionchange", () => {
    const selection = document.getSelection();
    if (!editing || !selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    const inMain = main.contains(range.startContainer) && main.contains(range.endContainer) &&
      (!breadcrumb || !range.intersectsNode(breadcrumb));
    const inHero = hero && hero.contains(range.startContainer) && hero.contains(range.endContainer);
    if (inMain || inHero) savedRange = range.cloneRange();
  });
  function restoreSelection() {
    const selection = document.getSelection();
    selection.removeAllRanges();
    if (savedRange && savedRange.startContainer.isConnected) selection.addRange(savedRange);
    else {
      const range = document.createRange();
      range.selectNodeContents(main);
      range.collapse(false);
      selection.addRange(range);
    }
  }
  for (const format of ["bold", "italic"]) {
    $(".cms-" + format).addEventListener("click", () => {
      restoreSelection();
      document.execCommand(format);
      dirty = true;
    });
  }
  $(".cms-upload").addEventListener("click", async () => {
    const file = $(".cms-file").files[0];
    const description = $(".cms-description").value.trim();
    const types = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
    if (!file || !description || !types.includes(file.type) || file.size > 10 * 1024 * 1024) {
      message("Choose a JPEG, PNG, GIF, WebP or PDF up to 10 MB and enter a description.");
      return;
    }
    $(".cms-upload").disabled = true;
    $(".cms-save").disabled = true;
    $(".cms-cancel").disabled = true;
    try {
      const extension = { "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "application/pdf": "pdf" }[file.type];
      const path = crypto.randomUUID() + "." + extension;
      const { error } = await client.storage.from(config.bucket).upload(path, file, { contentType: file.type });
      if (error) throw error;
      const url = client.storage.from(config.bucket).getPublicUrl(path).data.publicUrl;
      const element = document.createElement(file.type.startsWith("image/") ? "img" : "a");
      if (element.localName === "img") {
        element.src = url;
        element.alt = description;
      } else {
        element.href = url;
        element.textContent = description;
      }
      restoreSelection();
      const range = document.getSelection().getRangeAt(0);
      range.deleteContents();
      range.insertNode(element);
      range.setStartAfter(element);
      range.collapse(true);
      savedRange = range.cloneRange();
      dirty = true;
      $(".cms-file").value = "";
      $(".cms-description").value = "";
      message("File uploaded and inserted. Press Save to publish the page.");
    } catch (error) {
      message("Upload failed: " + error.message);
    } finally {
      $(".cms-upload").disabled = false;
      $(".cms-save").disabled = false;
      $(".cms-cancel").disabled = false;
    }
  });
  $(".cms-save").addEventListener("click", async () => {
    $(".cms-save").disabled = true;
    $(".cms-upload").disabled = true;
    $(".cms-cancel").disabled = true;
    $(".cms-bold").disabled = true;
    $(".cms-italic").disabled = true;
    main.contentEditable = "false";
    if (hero) hero.contentEditable = "false";
    try {
      const content = contents();
      const result = version
        ? await client.from("identification_pages").update({ content }).eq("path", page).eq("updated_at", version).select("updated_at").maybeSingle()
        : await client.from("identification_pages").insert({ path: page, content }).select("updated_at").single();
      if (result.error) throw result.error;
      if (!result.data) throw new Error("Another administrator changed this page. Copy your changes before cancelling and reloading.");
      version = result.data.updated_at;
      render(content);
      setEditing(false);
      message("Changes saved and published.");
    } catch (error) {
      main.contentEditable = "true";
      if (hero) hero.contentEditable = "true";
      message("Could not save: " + error.message);
    } finally {
      $(".cms-save").disabled = false;
      $(".cms-upload").disabled = false;
      $(".cms-cancel").disabled = false;
      $(".cms-bold").disabled = false;
      $(".cms-italic").disabled = false;
    }
  });
  $(".cms-cancel").addEventListener("click", async () => {
    if (dirty && !confirm("Discard unsaved page changes? Uploaded files will remain in storage.")) return;
    try {
      render(await readPage());
      setEditing(false);
      message("Editing cancelled.");
    } catch (error) {
      message("Could not reload the published page: " + error.message);
    }
  });
  window.addEventListener("beforeunload", (event) => {
    if (editing && dirty) event.preventDefault();
  });
  initialize();
})();
