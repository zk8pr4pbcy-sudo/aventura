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
    fields.name = fields.name.trim();
    fields.email = fields.email.trim();
    fields._replyto = fields.email;
    // Keep the honeypot and provider controls intact, omit unused wizard fields.
    Object.keys(fields).forEach(function (key) {
      if (key.charAt(0) !== "_" && !fields[key].trim()) delete fields[key];
    });
    return JSON.stringify(fields);
  }

  function sendEmail(payload) {
    if (!window.fetch) {
      return Promise.reject(deliveryError("EMAIL_NETWORK"));
    }
    var relay = window.document && window.document.querySelector('meta[name="aventura-intake"][content="relay"]');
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
      window.fetch(relay ? "/api/requests" : FORM_SUBMIT_ENDPOINT, {
        redirect: "error",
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
          if (relay && (response.status !== 202 || body.state !== "accepted" ||
              body.reference !== payload.get("request_reference"))) {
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

  function buildWhatsAppUrl(message) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message || "");
  }

  window.AVENTURA_CONTACT_SUBMISSION = Object.freeze({
    formSubmitEndpoint: FORM_SUBMIT_ENDPOINT,
    whatsappNumber: WHATSAPP_NUMBER,
    sendEmail: sendEmail,
    buildWhatsAppUrl: buildWhatsAppUrl
  });
}());
