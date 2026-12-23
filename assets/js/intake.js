(function () {
  "use strict";
  var endpoint = "https://aventura-intake-pilot.zk8pr4pbcy.workers.dev/api/requests";
  var pending = new WeakMap();
  window.aventuraIntake = async function (form, data, kind) {
    var fields = Object.create(null);
    data.forEach(function (v,k) {
      if (k === "_honey" || !k.startsWith("_")) fields[k] = String(v).trim();
    });
    fields.form_kind = kind;
    fields.request_language = (fields.request_language || document.documentElement.lang || "ar").split("-")[0];
    fields.submissionChannel = "email";
    if (kind === "fragrance") {
      fields[fields.contact.includes("@") ? "email" : "phone"] = fields.contact;
      delete fields.contact;
      fields.privacy_consent = fields.interest_consent;
    }
    if (kind === "partner") fields.privacy_consent = fields.consent;
    var key = JSON.stringify(fields, function(k,v){return k.endsWith("_consent_at") ? undefined : v;});
    var last = pending.get(form);
    if (!last || last.key !== key) {
      var token = Array.from(crypto.getRandomValues(new Uint8Array(6)),function(n){return n.toString(16).padStart(2,"0");}).join("").toUpperCase();
      last = {key:key, ref:"AVE-"+new Date().toISOString().slice(0,10).replace(/-/g,"")+"-"+token};
      pending.set(form,last);
    }
    fields.request_reference = last.ref;
    fields.privacy_consent_at = fields.privacy_consent_at || new Date().toISOString();
    if (window.aventuraVerify) fields.verification = await window.aventuraVerify();
    var controller = new AbortController();
    var timer = setTimeout(function(){controller.abort();},25000);
    try {
      var res = await fetch(endpoint,{credentials:"omit",redirect:"error",cache:"no-store",referrerPolicy:"no-referrer",method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fields),signal:controller.signal});
      if (res.status !== 202) throw Error("Request not accepted");
      var receipt = await res.json();
      if (receipt.success !== true || receipt.reference !== last.ref || receipt.state !== "accepted") throw Error("Receipt mismatch");
      pending.delete(form);
      return last.ref;
    } finally {clearTimeout(timer);}
  };
}());
