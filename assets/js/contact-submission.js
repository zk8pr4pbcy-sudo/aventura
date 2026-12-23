(function () {
  "use strict";

  function decodeContactValue(values) {
    return values.map(function (value) { return String.fromCharCode(value - 7); }).join("");
  }

  var INTAKE_ENDPOINT = "https://aventura-intake-pilot.zk8pr4pbcy.workers.dev/api/requests";
  var WHATSAPP_NUMBER = decodeContactValue([64, 61, 61, 60, 60, 60, 63, 63, 59, 63, 60, 59]);
  var EMAIL_TIMEOUT_MS = 25000;

  function deliveryError(code, status) {
    var error = new Error(code);
    error.code = code;
    error.status = status || 0;
    return error;
  }

  // Preserve repeated field names without losing values.
  function serializeFormPayload(payload) {
    var fields = Object.create(null);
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
    fields.email = fields.email.trim();
    fields.name = fields.name.trim();
    return JSON.stringify(fields);
  }

  function sendEmail(payload) {
    if (!window.fetch) {
      return Promise.reject(deliveryError("EMAIL_NETWORK"));
    }
    var body;
    try { body = serializeFormPayload(payload); }
    catch (error) { return Promise.reject(error); }
    if (window.aventuraVerify) {
      return window.aventuraVerify().then(function (token) {
        return transmit(payload, JSON.stringify(Object.assign(JSON.parse(body), {verification:token})));
      }, function () { throw deliveryError("EMAIL_REJECTED"); });
    }
    return transmit(payload, body);
  }

  function transmit(payload, body) {
    var controller = window.AbortController ? new window.AbortController() : null;
    var timer;
    return new Promise(function (resolve, reject) {
      timer = window.setTimeout(function () {
        reject(deliveryError("EMAIL_TIMEOUT"));
        if (controller) controller.abort();
      }, EMAIL_TIMEOUT_MS);
      window.fetch(INTAKE_ENDPOINT, {
        referrerPolicy: "no-referrer", cache: "no-store", redirect: "error", credentials: "omit",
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
          if (response.status !== 202 || body.state !== "accepted" || body.reference !== payload.get("request_reference")) {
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
    intakeEndpoint: INTAKE_ENDPOINT,
    whatsappNumber: WHATSAPP_NUMBER,
    sendEmail: sendEmail,
    buildWhatsAppUrl: buildWhatsAppUrl
  });
}());
