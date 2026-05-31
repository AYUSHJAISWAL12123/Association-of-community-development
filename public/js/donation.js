/**
 * public/js/donation.js
 * Frontend donation logic — Razorpay Standard Checkout
 */

// ===== Amount Selection =====
var amountButtons = document.querySelectorAll(".amount-btn");
var customAmount  = document.getElementById("customAmount");

amountButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    amountButtons.forEach(function (btn) { btn.classList.remove("active"); });
    button.classList.add("active");
    customAmount.value = button.dataset.amount;
    document.getElementById("amountError").classList.add("d-none");
  });
});

// Remove active button when custom amount typed
customAmount.addEventListener("input", function () {
  amountButtons.forEach(function (btn) { btn.classList.remove("active"); });
  if (customAmount.value < 1) {
    document.getElementById("amountError").classList.remove("d-none");
  } else {
    document.getElementById("amountError").classList.add("d-none");
  }
});

// ===== Payment Tab Switching =====
document.querySelectorAll(".pay-tab").forEach(function (tab) {
  tab.addEventListener("click", function () {
    document.querySelectorAll(".pay-tab").forEach(function (t) { t.classList.remove("active"); });
    tab.classList.add("active");

    var target = tab.dataset.tab;
    document.getElementById("tab-online").classList.toggle("d-none", target !== "online");
    document.getElementById("tab-qr").classList.toggle("d-none",     target !== "qr");
  });
});

// ===== Copy UPI ID =====
function copyUPI() {
  var upiEl = document.querySelector(".qr-box .text-primary");
  if (!upiEl) return;
  navigator.clipboard.writeText(upiEl.textContent.trim()).then(function () {
    alert("UPI ID copied!");
  });
}

// ===== Helper: show inline validation error =====
function showFieldError(fieldId, msg) {
  var field = document.getElementById(fieldId);
  if (!field) return;
  field.classList.add("is-invalid");
  // Create or update an error message below the field
  var errId = fieldId + "_error";
  var errEl = document.getElementById(errId);
  if (!errEl) {
    errEl = document.createElement("div");
    errEl.id = errId;
    errEl.className = "text-danger small mt-1";
    // Insert after the field or its parent input-group
    var parent = field.closest(".input-group") || field;
    parent.parentNode.insertBefore(errEl, parent.nextSibling);
  }
  errEl.textContent = msg;
}

function clearFieldErrors() {
  document.querySelectorAll(".is-invalid").forEach(function (el) {
    el.classList.remove("is-invalid");
  });
  document.querySelectorAll("[id$='_error']").forEach(function (el) {
    if (el.classList.contains("text-danger")) el.remove();
  });
}

// ===== Donate Button — Razorpay Checkout =====
var donateBtn = document.getElementById("donateBtn");
if (donateBtn) {
  donateBtn.addEventListener("click", async function () {
    var btnText    = document.getElementById("donateBtnText");
    var btnLoading = document.getElementById("donateBtnLoading");

    // ── Clear previous validation errors ──────────────────
    clearFieldErrors();

    // ── Check Razorpay key is present ───────────────────────
    if (typeof RAZORPAY_KEY === 'undefined' || !RAZORPAY_KEY || RAZORPAY_KEY === 'undefined' || RAZORPAY_KEY === '') {
      alert("Payment gateway is not configured. Please contact the administrator.");
      console.error("RAZORPAY_KEY is missing or empty. Check server-side RAZORPAY_KEY_ID env var.");
      return;
    }

    // ── Check Razorpay SDK is loaded ──────────────────────
    if (typeof Razorpay === 'undefined') {
      alert("Payment gateway could not be loaded. Please check your internet connection or disable your ad blocker, then refresh the page.");
      console.error("Razorpay SDK (checkout.js) not loaded. Possibly blocked by CSP, ad blocker, or network error.");
      return;
    }

    // ── Gather form values ──────────────────────────────────
    var amount    = parseInt(customAmount.value);
    var donorName = document.getElementById("donorName").value.trim();
    var email     = document.getElementById("donorEmail").value.trim();
    var mobile    = document.getElementById("donorMobile").value.trim();
    var message   = document.getElementById("donorMessage").value.trim();

    // ── Validation ──────────────────────────────────────────
    var hasError = false;

    if (!amount || amount < 1) {
      document.getElementById("amountError").classList.remove("d-none");
      hasError = true;
    }
    if (!donorName) {
      showFieldError("donorName", "Please enter your full name.");
      hasError = true;
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      showFieldError("donorEmail", "Please enter a valid email address.");
      hasError = true;
    }
    if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
      showFieldError("donorMobile", "Please enter a valid 10-digit mobile number.");
      hasError = true;
    }

    if (hasError) {
      // Scroll to the first invalid field
      var firstInvalid = document.querySelector(".is-invalid");
      if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid.focus();
      }
      return;
    }

    // ── Show loading state ──────────────────────────────────
    btnText.classList.add("d-none");
    btnLoading.classList.remove("d-none");
    donateBtn.disabled = true;

    try {
      // ── Step 1: Create Razorpay Order ──────────────────────
      var response = await fetch("/donate/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amount, donorName: donorName, email: email, mobile: mobile, message: message })
      });

      var data;
      try {
        data = await response.json();
      } catch (parseErr) {
        throw new Error("Server returned an invalid response (status " + response.status + "). Please try again.");
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create order. Server returned status " + response.status);
      }

      // ── Step 2: Open Razorpay Checkout Modal ───────────────
      var options = {
        key:         RAZORPAY_KEY,         // from EJS template
        amount:      data.amount,          // in paise
        currency:    data.currency,
        name:        ORG_NAME,
        description: "Donation to " + ORG_NAME,
        order_id:    data.orderId,
        prefill: {
          name:    data.name,
          email:   data.email,
          contact: "+91" + data.mobile
        },
        theme: {
          color: "#4f46e5"
        },

        // ── Step 3: On Payment Success ────────────────────────
        handler: function (response) {
          // Fill hidden form and submit for server-side verification
          document.getElementById("f_order_id").value    = response.razorpay_order_id;
          document.getElementById("f_payment_id").value  = response.razorpay_payment_id;
          document.getElementById("f_signature").value   = response.razorpay_signature;
          document.getElementById("f_donation_id").value = data.donationId;
          document.getElementById("verifyForm").submit();
        },

        // ── Payment Modal Dismissed ───────────────────────────
        modal: {
          ondismiss: function () {
            resetButton();
          }
        }
      };

      // Only add image if ORG_LOGO is defined and not a 404
      if (typeof ORG_LOGO !== 'undefined' && ORG_LOGO) {
        options.image = ORG_LOGO;
      }

      var rzp;
      try {
        rzp = new Razorpay(options);
      } catch (razorpayErr) {
        console.error("Failed to initialize Razorpay checkout:", razorpayErr);
        throw new Error("Could not open payment gateway. Please refresh and try again.");
      }

      // ── Payment Failed Event ──────────────────────────────
      rzp.on("payment.failed", function (resp) {
        console.error("Payment failed:", resp.error);
        var description = (resp.error && resp.error.description) ? resp.error.description : "Payment could not be completed.";
        alert("Payment failed: " + description);
        resetButton();
      });

      rzp.open();

    } catch (err) {
      console.error("Donation error:", err);
      alert(err.message || "Something went wrong. Please try again.");
      resetButton();
    }

    function resetButton() {
      btnText.classList.remove("d-none");
      btnLoading.classList.add("d-none");
      donateBtn.disabled = false;
    }
  });
} else {
  console.error("Donate button (#donateBtn) not found in the DOM.");
}

