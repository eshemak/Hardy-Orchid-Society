/* Hardy Orchid Society – membership join page logic
 * Edit RATES below when subscription prices change.
 * Also update the matching options on the PayPal hosted button.
 *
 * TEST OPTION: "Test £1" charges £1.00 for payment flow testing.
 * You must add the same option on the PayPal hosted button for it to charge £1.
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
  },
  test: 1
};

function totalDue(r, t, isTest) {
  if (isTest) return RATES.test;
  return RATES.annual[r][t] + RATES.joining[r][t];
}
function formatGBP(n) {
  return "£" + n.toFixed(2);
}

function buildRatesTable() {
  const w = document.getElementById("rates-table-wrap");
  if (!w) return;
  const rows = [
    ["Single Annual", formatGBP(RATES.annual.UK.Single), "€25 / £20", formatGBP(RATES.annual.Other.Single), "$40"],
    ["Enrolment Fee", formatGBP(5), "€5 / £5", formatGBP(5), "$10"],
    ["Total enrolment", formatGBP(totalDue("UK", "Single")), "€30 / £25", formatGBP(totalDue("Other", "Single")), "$50"],
    ["Family Annual", formatGBP(RATES.annual.UK.Family), "€30 / £23", formatGBP(RATES.annual.Other.Family), "$45"],
    ["Enrolment Fee", formatGBP(5), "€5 / £5", formatGBP(5), "$10"],
    ["Total enrolment", formatGBP(totalDue("UK", "Family")), "€35 / £28", formatGBP(totalDue("Other", "Family")), "$55"]
  ];
  let h = '<table class="rates-table"><thead><tr><th></th><th colspan="2">Britain & Europe</th><th colspan="2">Other countries</th></tr><tr><th></th><th>UK</th><th>Europe</th><th>£</th><th>$ *</th></tr></thead><tbody>';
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
  var TEST_OPTION = "Test £1";

  var form = document.getElementById("hos-join-form");
  if (!form) return;
  var os0 = document.getElementById("os0");
  var base = location.href.split("?")[0].split("#")[0];
  var ret = document.getElementById("paypal-return");
  var can = document.getElementById("paypal-cancel");
  if (ret) ret.value = base + "?paid=1";
  if (can) can.value = base;

  buildRatesTable();

  // Inject a Test (£1) membership type radio if the form has membershipType radios
  var typeRow = form.querySelector('input[name="membershipType"]');
  if (typeRow) {
    var typeContainer = typeRow.closest(".checkbox-row") || typeRow.parentElement;
    if (typeContainer && !form.querySelector('input[name="membershipType"][value="Test"]')) {
      var lab = document.createElement("label");
      lab.innerHTML = '<input type="radio" name="membershipType" value="Test"> Test (£1)';
      typeContainer.appendChild(lab);
    }
  }

  var opts = [
    ["UK Single", "UK", "Single"],
    ["UK Family", "UK", "Family"],
    ["Rest of Europe Single", "Europe", "Single"],
    ["Rest of Europe Family", "Europe", "Family"],
    ["Other Country Single", "Other", "Single"],
    ["Other Country Family", "Other", "Family"],
    [TEST_OPTION, "UK", "Single", true]
  ];
  if (os0) {
    os0.innerHTML = opts.map(function (o) {
      var isTest = !!o[3];
      var label = isTest
        ? TEST_OPTION + " " + formatGBP(RATES.test) + " GBP (payment test only)"
        : o[0] + " " + formatGBP(totalDue(o[1], o[2])) + " GBP";
      return '<option value="' + o[0] + '">' + label + "</option>";
    }).join("");
  }

  function isTestMode() {
    var type = (form.querySelector('input[name="membershipType"]:checked') || {}).value || "";
    if (type === "Test") return true;
    if (os0 && os0.value === TEST_OPTION) return true;
    return false;
  }

  function sync() {
    var type = (form.querySelector('input[name="membershipType"]:checked') || {}).value || "Single";
    var region = form.region ? form.region.value : "UK";
    var map = {
      UK: { Single: "UK Single", Family: "UK Family" },
      Europe: { Single: "Rest of Europe Single", Family: "Rest of Europe Family" },
      Other: { Single: "Other Country Single", Family: "Other Country Family" }
    };
    if (os0) {
      if (type === "Test") {
        os0.value = TEST_OPTION;
      } else if (map[region] && map[region][type]) {
        os0.value = map[region][type];
      }
    }
    var hint = document.getElementById("price-hint");
    if (hint) {
      var amount = isTestMode() ? RATES.test : totalDue(region, type === "Test" ? "Single" : type);
      hint.textContent = isTestMode()
        ? "Test payment: " + formatGBP(amount) + " (not a real membership rate)"
        : "Total: " + formatGBP(amount);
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
    var test = isTestMode();
    return {
      fullName: form.fullName.value.trim(),
      partnerName: form.partnerName.value.trim(),
      address: form.address.value.trim(),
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
      totalDue: test ? RATES.test : totalDue(form.region ? form.region.value : "UK", type === "Test" || type === "Family" ? (type === "Test" ? "Single" : type) : (type || "Single")),
      isTestPayment: test
    };
  }

  function body(d, paid) {
    d = d || data();
    return [
      "HOS MEMBERSHIP APPLICATION" + (d.isTestPayment ? " [TEST £1 PAYMENT]" : ""),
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
      "Amount: " + formatGBP(d.totalDue) + (d.isTestPayment ? " (TEST ONLY)" : ""),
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
      encodeURIComponent("HOS Membership Application – " + d.fullName + (d.isTestPayment ? " [TEST £1]" : "") + (paid ? " (PayPal paid)" : "")) +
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
