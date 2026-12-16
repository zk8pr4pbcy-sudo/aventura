(function () {
  "use strict";

  function decodeContactValue(values) {
    return values.map(function (value) { return String.fromCharCode(value - 7); }).join("");
  }

  var FORM_SUBMIT_ENDPOINT = "https://formsubmit.co/ajax/" + decodeContactValue([106, 118, 117, 123, 104, 106, 123, 71, 104, 125, 108, 117, 123, 124, 121, 104, 114, 122, 104, 53, 106, 118, 116]);
  var WHATSAPP_NUMBER = decodeContactValue([64, 61, 61, 60, 60, 60, 63, 63, 59, 63, 60, 59]);
  var EMAIL_TIMEOUT_MS = 25000;

  function deliveryError(code, status) {
    var error = new Error(code);
    error.code = code;
    error.status = status || 0;
    return error;
  }

  // Use the JSON format documented by FormSubmit's AJAX fetch endpoint.
  // Preserve repeated field names without losing values.
  function serializeFormPayload(payload) {
    var fields = {};
    payload.forEach(function (value, name) {
      if (typeof value !== "string" || !name) return;
      if (Object.prototype.hasOwnProperty.call(fields, name)) {
        fields[name] += "\n" + value;
      } else {
        fields[name] = value;
      }
    });
    if (!String(fields.name || "").trim() ||
        !String(fields.email || "").trim() ||
        !String(fields.request_reference || "").trim() ||
        !String(fields.request_summary || "").trim()) {
      throw deliveryError("EMAIL_INVALID_PAYLOAD");
    }
    return JSON.stringify(fields);
  }

  function sendEmail(payload) {
    if (!window.fetch) {
      return Promise.reject(deliveryError("EMAIL_NETWORK"));
    }
    var body;
    try { body = serializeFormPayload(payload); }
    catch (error) { return Promise.reject(error); }
    var controller = window.AbortController ? new window.AbortController() : null;
    var timer;
    return new Promise(function (resolve, reject) {
      timer = window.setTimeout(function () {
        reject(deliveryError("EMAIL_TIMEOUT"));
        if (controller) controller.abort();
      }, EMAIL_TIMEOUT_MS);
      window.fetch(FORM_SUBMIT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: body,
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        if (response.status >= 500 || response.status === 429) {
          throw deliveryError("EMAIL_SERVICE_UNAVAILABLE", response.status);
        }
        return response.json().catch(function () {
          throw deliveryError("EMAIL_INVALID_RESPONSE", response.status);
        }).then(function (body) {
          if (!body || typeof body !== "object") {
            throw deliveryError("EMAIL_INVALID_RESPONSE", response.status);
          }
          if (!response.ok || body.success === false || body.success === "false") {
            throw deliveryError("EMAIL_REJECTED", response.status);
          }
          if (body.success !== true && body.success !== "true") {
            throw deliveryError("EMAIL_INVALID_RESPONSE", response.status);
          }
          return body;
        });
      }).then(resolve, function (error) {
        reject(error.code ? error : deliveryError("EMAIL_NETWORK"));
      });
    }).finally(function () {
      window.clearTimeout(timer);
    });
  }

  // Standard browser navigation avoids third-party AJAX CORS response restrictions.
  // FormSubmit itself redirects here only after handling the POST.
  function submitNative(payload, requestId, language) {
    if (!/^AVE-\\d{8}-[A-Z0-9]+$/.test(String(requestId || ""))) {
      throw deliveryError("EMAIL_INVALID_PAYLOAD");
    }
    var values = JSON.parse(serializeFormPayload(payload));
    var next = new window.URL(window.location.href.split("#")[0]);
    next.search = "";
    next.searchParams.set("sent", requestId);
    if (language && language !== "ar") next.searchParams.set("lang", language);

    var outgoing = document.createElement("form");
    outgoing.method = "POST";
    outgoing.action = "https://formsubmit.co/" + decodeContactValue([106, 118, 117, 123, 104, 106, 123, 71, 104, 125, 108, 117, 123, 124, 121, 104, 114, 122, 104, 53, 106, 118, 116]);
    outgoing.enctype = "application/x-www-form-urlencoded";
    outgoing.style.display = "none";
    outgoing.setAttribute("aria-hidden", "true");

    function appendField(name, value) {
      var input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = String(value);
      outgoing.appendChild(input);
    }
    Object.keys(values).forEach(function (name) { appendField(name, values[name]); });
    appendField("_next", next.href);
    appendField("_captcha", "false");
    document.body.appendChild(outgoing);
    try {
      window.HTMLFormElement.prototype.submit.call(outgoing);
    } catch (error) {
      outgoing.remove();
      throw error;
    }
  }

  function buildWhatsAppUrl(message) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message || "");
  }

  window.AVENTURA_CONTACT_SUBMISSION = Object.freeze({
    formSubmitEndpoint: FORM_SUBMIT_ENDPOINT,
    whatsappNumber: WHATSAPP_NUMBER,
    sendEmail: sendEmail,
    submitNative: submitNative,
    buildWhatsAppUrl: buildWhatsAppUrl
  });
}());
