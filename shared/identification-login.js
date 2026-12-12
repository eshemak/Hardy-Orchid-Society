(() => {
  const form = document.getElementById("login-form");
  const reset = document.getElementById("reset-form");
  const passwordForm = document.getElementById("password-form");
  const showReset = document.getElementById("show-reset");
  const message = document.getElementById("login-message");
  const root = "/Hardy-Orchid-Society/";
  if (!window.supabase) {
    message.textContent = "The login service could not be loaded. Please try again later.";
    form.querySelector("button").disabled = true;
    showReset.disabled = true;
    return;
  }
  const { url, key } = window.identificationConfig;
  const client = window.supabase.createClient(url, key);

  function show(which) {
    form.hidden = which !== "login";
    showReset.hidden = which !== "login";
    reset.hidden = which !== "reset";
    passwordForm.hidden = which !== "password";
    message.textContent = "";
  }

  function goToPage() {
    const next = new URLSearchParams(location.search).get("next") || "";
    const valid = next === root + "Identification-guide.html" ||
      next === root + "orchid-checklist.html" ||
      /^\/Hardy-Orchid-Society\/orchids\/[a-z0-9-]+\.html$/.test(next);
    location.assign(valid ? next : root + "Identification-guide.html");
  }

  async function status() {
    const result = await client.rpc("identification_admin_status");
    if (result.error) throw result.error;
    return result.data;
  }

  async function finish(password) {
    const result = await client.rpc("finish_identification_password_change", { new_password: password });
    if (result.error) throw result.error;
    return result.data;
  }

  function promptForPassword(recovery) {
    show("password");
    document.getElementById("password-instructions").textContent = recovery
      ? "Choose a new password for your administrator account."
      : "For security, change your temporary password before editing.";
    document.getElementById("new-password").focus();
  }

  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") {
      setTimeout(() => promptForPassword(true), 0);
    }
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    const password = document.getElementById("password").value;
    button.disabled = true;
    message.textContent = "Signing in…";
    try {
      const { error } = await client.auth.signInWithPassword({
        email: document.getElementById("email").value.trim(), password
      });
      if (error) throw error;
      const admin = await status();
      if (admin === "not_admin") {
        const signedOut = await client.auth.signOut();
        if (signedOut.error) throw signedOut.error;
        throw new Error("This account is not an identification guide administrator.");
      }
      if (admin === "password_change_required" && !(await finish(password))) {
        document.getElementById("password").value = "";
        promptForPassword(false);
        return;
      }
      if (admin !== "active" && admin !== "password_change_required") {
        throw new Error("Could not verify administrator status.");
      }
      goToPage();
    } catch (error) {
      message.textContent = error.message || "Sign in failed. Please try again.";
    } finally {
      button.disabled = false;
    }
  });

  showReset.addEventListener("click", () => {
    document.getElementById("reset-email").value = document.getElementById("email").value;
    show("reset");
  });
  document.querySelector(".back-to-login").addEventListener("click", () => show("login"));
  reset.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = reset.querySelector("button");
    button.disabled = true;
    message.textContent = "Sending reset link…";
    try {
      const { error } = await client.auth.resetPasswordForEmail(
        document.getElementById("reset-email").value.trim(),
        { redirectTo: location.origin + root + "login.html?recovery=1" }
      );
      if (error) throw error;
      message.textContent = "If the account exists, a password reset link has been sent. Check your email.";
    } catch (error) {
      message.textContent = error.message || "Could not send the reset link.";
    } finally {
      button.disabled = false;
    }
  });
  passwordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = passwordForm.querySelector("button");
    const password = document.getElementById("new-password").value;
    if (password !== document.getElementById("confirm-password").value) {
      message.textContent = "The passwords do not match.";
      return;
    }
    const symbols = "!@#$%^&*()_+-=[]{};':\"\\|<>?,./`~";
    if (Array.from(password).length < 12 || !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) || !/[0-9]/.test(password) ||
        !Array.from(password).some((character) => symbols.includes(character))) {
      message.textContent = "Use at least 12 characters, including an uppercase letter, a lowercase letter, a number and a special character.";
      return;
    }
    if (new TextEncoder().encode(password).length > 72) {
      message.textContent = "The password must be no more than 72 bytes.";
      return;
    }
    button.disabled = true;
    message.textContent = "Saving password…";
    try {
      const admin = await status();
      if (admin === "not_admin") throw new Error("This account is not an identification guide administrator.");
      if (admin !== "active" && admin !== "password_change_required") {
        throw new Error("Could not verify administrator status.");
      }
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      if (admin === "password_change_required" && !(await finish(password))) {
        throw new Error("Password changed, but setup could not be completed. Sign in again with your new password.");
      }
      document.getElementById("new-password").value = "";
      document.getElementById("confirm-password").value = "";
      goToPage();
    } catch (error) {
      message.textContent = error.message || "Could not change the password.";
    } finally {
      button.disabled = false;
    }
  });
  document.getElementById("cancel-password").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) message.textContent = "Could not sign out: " + error.message;
    else show("login");
  });
})();
