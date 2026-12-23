(function () {
  "use strict";
  var key = document.querySelector('meta[name="av-turnstile"]').content;
  var pending = false;
  window.aventuraVerify = function () {
    if (pending) return Promise.reject(new Error("Verification pending"));
    return new Promise(function (resolve, reject) {
      pending = true;
      var dialog = document.createElement("dialog");
      var box = document.createElement("div");
      var cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = ({ar:"إلغاء",es:"Cancelar"})[document.documentElement.lang] || "Cancel";
      var widget, timer, done = false;
      function finish(token) {
        if (done) return;
        done = true;
        pending = false;
        clearTimeout(timer);
        if (widget != null) window.turnstile.remove(widget);
        dialog.remove();
        if (token) resolve(token);
        else reject(new Error("Verification incomplete"));
      }
      cancel.onclick = dialog.oncancel = function () { finish(); };
      dialog.append(box, cancel);
      document.body.append(dialog);
      timer = setTimeout(function () { finish(); }, 120000);
      function render() {
        if (done) return;
        try {
          widget = window.turnstile.render(box, {sitekey:key, action:"intake",size:"compact",
            callback:finish, "error-callback":function () { finish(); }, "expired-callback":function () { finish(); }});
        } catch (_) { finish(); }
      }
      try {
        dialog.showModal();
        if (window.turnstile) return render();
        var script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.onload = render;
        script.onerror = function () { script.remove(); finish(); };
        document.head.appendChild(script);
      } catch (_) { finish(); }
    });
  };
})();
