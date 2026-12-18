// Secondary forms only. The main contact form keeps its native POST and return flow.
(function () {
  "use strict";
  async function send(endpoint, data, ref) {
    data.set("request_reference", ref);
    data.set("_subject", data.get("_subject") + " · " + ref);
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, 25000);
    try {
      var response = await fetch(endpoint, {
        method: "POST", body: data, headers: { Accept: "application/json" },
        signal: controller.signal
      });
      if (!response.ok) throw new Error("Provider HTTP error");
      var body = await response.json();
      if (!body || (body.success !== true && body.success !== "true")) {
        throw new Error("No explicit provider acknowledgement");
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function reference() {
    var bytes = crypto.getRandomValues(new Uint8Array(6));
    return "AVK-" + Array.from(bytes, function (x) {
      return x.toString(16).padStart(2, "0");
    }).join("").toUpperCase();
  }
  window.AVENTURA_FORM_RESPONSE = Object.freeze({ send: send, reference: reference });
}());
