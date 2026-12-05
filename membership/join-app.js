/* Hardy Orchid Society – membership join page logic
 * Edit RATES below when subscription prices change.
 * Also update the matching options on the PayPal hosted button.
 */
const RATES = {
  annual: {
    UK: { Single: 17, Family: 20 },
    Europe: { Single: 20, Family: 23 },
    Other: { Single: 25, Family: 28 }
  },
  joining: {
    UK: { Single: 5, Family: 5 },
    Europe: { Single: 5, Family: 5 },
    Other: { Single: 5, Family: 5 }
  }
};

function totalDue(r, t) {
  return RATES.annual[r][t] + RATES.joining[r][t];
}
function formatGBP(n) {
  return "£" + n.toFixed(2);
}

function buildRatesTable() {
  const w = document.getElementById("rates-table-wrap");
  if (!w) return;
  const rows = [
    ["Single Annual", formatGBP(RATES.annual.UK.Single), formatGBP(RATES.annual.Europe.Single), "€25", formatGBP(RATES.annual.Other.Single), "$40"],
    ["Enrolment Fee", formatGBP(RATES.joining.UK.Single), formatGBP(RATES.joining.Europe.Single), "€5", formatGBP(RATES.joining.Other.Single), "$10"],
    ["Total enrolment", formatGBP(totalDue("UK", "Single")), formatGBP(totalDue("Europe", "Single")), "€30", formatGBP(totalDue("Other", "Single")), "$50"],
    ["Family Annual", formatGBP(RATES.annual.UK.Family), formatGBP(RATES.annual.Europe.Family), "€30", formatGBP(RATES.annual.Other.Family), "$45"],
    ["Enrolment Fee", formatGBP(RATES.joining.UK.Family), formatGBP(RATES.joining.Europe.Family), "€5", formatGBP(RATES.joining.Other.Family), "$10"],
    ["Total enrolment", formatGBP(totalDue("UK", "Family")), formatGBP(totalDue("Europe", "Family")), "€35", formatGBP(totalDue("Other", "Family")), "$55"]
  ];
  let h = '<table class="rates-table"><thead><tr><th rowspan="2"></th><th rowspan="2">UK</th><th colspan="2">Europe</th><th colspan="2">Rest of world</th></tr><tr><th>£</th><th>Payment by cash only in euros</th><th>£</th><th>Payment by cash only in dollars</th></tr></thead><tbody>';
  rows.forEach(function (r, i) {
    h += '<tr class="' + (i % 3 === 2 ? "total-row" : "") + '">';
    r.forEach(function (c) { h += "<td>" + c + "</td>"; });
    h += "</tr>";
  });
  h += "</tbody></table>";
  w.innerHTML = h;
}

(function () {
  var SECRETARY = "moira.tarrant@outlook.com";
  var STORAGE = "hos_join_v1";
  var API_BASE = "https://hos-membership-api-hardyorchidscoiety.vercel.app";

  var form = document.getElementById("hos-join-form");
  if (!form) return;
  var os0 = document.getElementById("os0");
  var base = location.href.split("?")[0].split("#")[0];
  var ret = document.getElementById("paypal-return");
  var can = document.getElementById("paypal-cancel");
  if (ret) ret.value = base + "?paid=1";
  if (can) can.value = base;

  buildRatesTable();

  var opts = [
    ["UK Single", "UK", "Single", "UK Single"],
    ["UK Family", "UK", "Family", "UK Family"],
    ["Rest of Europe Single", "Europe", "Single", "Europe Single"],
    ["Rest of Europe Family", "Europe", "Family", "Europe Family"],
    ["Other Country Single", "Other", "Single", "Rest of world Single"],
    ["Other Country Family", "Other", "Family", "Rest of world Family"]
  ];
  if (os0) {
    os0.innerHTML = opts.map(function (o) {
      return '<option value="' + o[0] + '">' + o[3] + " " + formatGBP(totalDue(o[1], o[2])) + " GBP</option>";
    }).join("");
  }

  function sync() {
    var type = (form.querySelector('input[name="membershipType"]:checked') || {}).value || "Single";
    var region = form.region ? form.region.value : "UK";
    var map = {
      UK: { Single: "UK Single", Family: "UK Family" },
      Europe: { Single: "Rest of Europe Single", Family: "Rest of Europe Family" },
      Other: { Single: "Other Country Single", Family: "Other Country Family" }
    };
    if (os0 && map[region] && map[region][type]) {
      os0.value = map[region][type];
    }
    var hint = document.getElementById("price-hint");
    if (hint) {
      hint.textContent = "Total: " + formatGBP(totalDue(region, type));
    }
  }

  form.querySelectorAll('input[name="membershipType"]').forEach(function (r) {
    r.addEventListener("change", sync);
  });
  if (form.region) form.region.addEventListener("change", sync);
  if (os0) os0.addEventListener("change", sync);
  sync();

  function data() {
    var type = (form.querySelector('input[name="membershipType"]:checked') || {}).value || "";
    var pay = (form.querySelector('input[name="paymentMethod"]:checked') || {}).value || "";
    var share = [];
    if (form.sharePhone && form.sharePhone.checked) share.push("telephone");
    if (form.shareEmail && form.shareEmail.checked) share.push("email");
    if (form.shareAddress && form.shareAddress.checked) share.push("postal address");
    var interests = Array.prototype.slice.call(form.querySelectorAll('input[name="interest"]:checked'))
      .map(function (c) { return c.value; }).join("; ") || "None";
    return {
      fullName: form.fullName.value.trim(),
      partnerName: form.partnerName.value.trim(),
      address: [form.address.value, form.addressLine2.value, form.addressLine3.value]
        .map(function (line) { return line.trim(); }).filter(Boolean).join("\n"),
      postcode: form.postcode.value.trim(),
      country: form.country.value.trim(),
      email: form.email.value.trim(),
      telephone: form.telephone.value.trim(),
      mobile: form.mobile.value.trim(),
      membershipType: type,
      region: form.region ? form.region.value : "",
      yearChoice: form.yearChoice ? form.yearChoice.value : "",
      paymentMethod: pay,
      paypalPaid: form.paypalPaid ? form.paypalPaid.checked : false,
      share: share,
      interests: interests,
      heardAbout: form.heardAbout ? form.heardAbout.value.trim() : "",
      notes: form.notes ? form.notes.value.trim() : "",
      selectedPayPalOption: os0 ? os0.value : "",
      totalDue: totalDue(form.region ? form.region.value : "UK", type || "Single")
    };
  }

  function body(d, paid) {
    d = d || data();
    return [
      "HOS MEMBERSHIP APPLICATION",
      "",
      "Name: " + d.fullName,
      "Partner: " + (d.partnerName || "—"),
      "",
      d.address,
      "Postcode: " + d.postcode,
      "Country: " + d.country,
      "",
      "Email: " + d.email,
      "Tel: " + (d.telephone || "—"),
      "Mobile: " + (d.mobile || "—"),
      "",
      "Type: " + d.membershipType,
      "Region: " + d.region,
      "Period: " + d.yearChoice,
      "Option: " + d.selectedPayPalOption,
      "Amount: " + formatGBP(d.totalDue),
      "",
      "Payment: " + d.paymentMethod,
      "PayPal confirmed: " + (paid ? "YES" : d.paypalPaid ? "Indicated" : "No"),
      "Share: " + (d.share.join(", ") || "None"),
      "Interests: " + d.interests,
      "Heard about: " + (d.heardAbout || "—"),
      "Notes: " + (d.notes || "—")
    ].join("\r\n");
  }

  function mailto(d, paid) {
    d = d || data();
    location.href =
      "mailto:" +
      encodeURIComponent(SECRETARY) +
      "?subject=" +
      encodeURIComponent("HOS Membership Application – " + d.fullName + (paid ? " (PayPal paid)" : "")) +
      "&body=" +
      encodeURIComponent(body(d, paid));
  }

  function save() {
    if (!form.reportValidity()) return false;
    try { localStorage.setItem(STORAGE, JSON.stringify(data())); } catch (e) {}
    return true;
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(STORAGE) || "null"); } catch (e) { return null; }
  }

  async function sendViaApi(d, paid) {
    if (!API_BASE) return false;
    var payload = Object.assign({}, d || data(), { paymentConfirmed: !!paid });
    var res = await fetch(API_BASE.replace(/\/$/, "") + "/api/send-application", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      var err = {};
      try { err = await res.json(); } catch (e) {}
      throw new Error(err.error || ("HTTP " + res.status));
    }
    return true;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!form.reportValidity()) return;
    save();
    var d = data();
    if (API_BASE) {
      sendViaApi(d, false)
        .then(function () {
          var fs = document.getElementById("form-success");
          if (fs) {
            fs.hidden = false;
            fs.textContent = "Application sent to the Membership Secretary.";
          }
          try { localStorage.removeItem(STORAGE); } catch (e) {}
        })
        .catch(function () {
          mailto(d, false);
          var fs = document.getElementById("form-success");
          if (fs) fs.hidden = false;
        });
      return;
    }
    mailto(d, false);
    var fs = document.getElementById("form-success");
    if (fs) fs.hidden = false;
  });

  var btnSave = document.getElementById("btn-save");
  if (btnSave) {
    btnSave.addEventListener("click", function () {
      if (save()) alert("Saved. Continue to PayPal.");
    });
  }
  var pf = document.getElementById("paypal-form");
  if (pf) pf.addEventListener("submit", function () { save(); });

  var params = new URLSearchParams(location.search);
  if (params.get("paid") === "1") {
    var box = document.getElementById("paid-success");
    if (box) box.hidden = false;
    var saved = load();
    if (saved) {
      if (form.fullName) form.fullName.value = saved.fullName || "";
      if (form.email) form.email.value = saved.email || "";
      if (form.paypalPaid) form.paypalPaid.checked = true;
    }
    var st = document.getElementById("paid-status-text");
    var acts = document.getElementById("paid-actions");
    var dPaid = Object.assign({}, saved || data(), { paymentConfirmed: true, paypalPaid: true });

    function showManual() {
      if (st) st.textContent = "Click below to send your application to the Membership Secretary.";
      if (acts) acts.hidden = false;
    }

    if (API_BASE) {
      if (st) st.textContent = "Sending your application to the Membership Secretary…";
      sendViaApi(dPaid, true)
        .then(function () {
          if (st) st.textContent = "Application sent successfully. The Membership Secretary has been notified.";
          try { localStorage.removeItem(STORAGE); } catch (e) {}
          if (history && history.replaceState) history.replaceState({}, "", base);
        })
        .catch(function () { showManual(); });
    } else {
      showManual();
    }

    var btnSend = document.getElementById("btn-send-after-pay");
    if (btnSend) {
      btnSend.addEventListener("click", function () {
        var d2 = load() || data();
        if (API_BASE) {
          sendViaApi(d2, true)
            .then(function () {
              if (st) st.textContent = "Application sent successfully.";
              if (acts) acts.hidden = true;
              try { localStorage.removeItem(STORAGE); } catch (e) {}
            })
            .catch(function () { mailto(d2, true); });
        } else {
          mailto(d2, true);
        }
      });
    }
    var btnMail = document.getElementById("btn-mailto-fallback");
    if (btnMail) {
      btnMail.addEventListener("click", function () {
        mailto(load() || data(), true);
      });
    }
  }
})();
