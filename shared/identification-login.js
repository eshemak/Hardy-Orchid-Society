(() => {
  const form = document.getElementById("login-form");
  const message = document.getElementById("login-message");
  if (!window.supabase) {
    message.textContent = "The login service could not be loaded. Please try again later.";
    form.querySelector("button").disabled = true;
    return;
  }
  const { url, key } = window.identificationConfig;
  const client = window.supabase.createClient(url, key);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    message.textContent = "Signing in…";
    try {
      const { error } = await client.auth.signInWithPassword({
        email: document.getElementById("email").value.trim(),
        password: document.getElementById("password").value
      });
      if (error) throw error;
      const admin = await client.rpc("is_identification_admin");
      if (admin.error) throw admin.error;
      if (!admin.data) {
        const signedOut = await client.auth.signOut();
        if (signedOut.error) throw signedOut.error;
        throw new Error("This account is not an identification guide administrator.");
      }
      const root = "/Hardy-Orchid-Society/";
      const next = new URLSearchParams(location.search).get("next") || "";
      const valid = next === root + "Identification-guide.html" ||
        next === root + "orchid-checklist.html" ||
        /^\/Hardy-Orchid-Society\/orchids\/[a-z0-9-]+\.html$/.test(next);
      location.assign(valid ? next : root + "Identification-guide.html");
    } catch (error) {
      message.textContent = error.message || "Sign in failed. Please try again.";
      button.disabled = false;
    }
  });
})();
