/*
  One question at a time.

  Any <form data-step-form> shows its [data-step] blocks one by one, with a progress bar,
  Next and Back. Enter moves on (Ctrl or Cmd + Enter in a message box). A step marked
  data-auto-advance moves on as soon as an option is picked.

  "Where can we contact you?" is one field ([data-contact-field]) that takes an email
  address or a phone number. As the visitor types, it fills the form's hidden "email" or
  "phone" input, so Formspree, the reply-to address and the Desk copy see the same fields as
  before. The hidden input that is not used stays disabled, so it is not sent at all.

  The page's own submit code still sends the form; this file only handles the steps.
  Without JavaScript every question shows at once.
*/
(function () {
  "use strict";

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function digits(value) {
    return value.replace(/\D/g, "");
  }

  /** "email", "phone" or "" for whatever the visitor typed. */
  function contactKind(value) {
    var v = value.trim();
    if (EMAIL_RE.test(v)) return "email";
    var d = digits(v);
    if (/^[+\d][\d\s().-]*$/.test(v) && d.length >= 9 && d.length <= 15) return "phone";
    return "";
  }

  function setUp(form) {
    var steps = [].slice.call(form.querySelectorAll("[data-step]"));
    if (steps.length < 2) return;

    var bar = form.querySelector(".step-form-bar i");
    var count = form.querySelector(".step-form-count");
    var nav = form.querySelector(".step-form-nav");
    var back = nav ? nav.querySelector(".step-form-back") : null;
    var backs = [].slice.call(form.querySelectorAll(".step-form-back"));
    var next = form.querySelector(".step-form-next");
    var live = form.querySelector(".step-form-live");
    var contact = form.querySelector("[data-contact-field]");
    var emailOut = form.querySelector('input[type="hidden"][name="email"]');
    var phoneOut = form.querySelector('input[type="hidden"][name="phone"]');
    var hint = form.querySelector("[data-contact-hint]");
    var summary = form.querySelector("[data-contact-summary]");
    var current = 0;

    form.classList.add("is-stepped");

    function fields(step) {
      return [].slice.call(step.querySelectorAll("input, select, textarea")).filter(function (el) {
        return el.type !== "hidden" && !el.disabled;
      });
    }

    function question(step) {
      var q = step.querySelector(".form-step-question");
      return q ? q.textContent.trim() : "";
    }

    // ---- the email-or-phone field ----
    function syncContact() {
      if (!contact) return "";
      var value = contact.value.trim();
      var kind = contactKind(value);
      if (emailOut) {
        emailOut.value = kind === "email" ? value : "";
        emailOut.disabled = kind !== "email";
      }
      if (phoneOut) {
        phoneOut.value = kind === "phone" ? value : "";
        phoneOut.disabled = kind !== "phone";
      }
      contact.setCustomValidity(value && !kind ? "Please enter an email address or a phone number." : "");
      if (hint) {
        hint.textContent = kind === "email" ? "We'll reply by email."
          : kind === "phone" ? "We'll call or WhatsApp you on this number."
          : "An email address or a phone number, whichever suits you.";
      }
      if (summary) {
        summary.textContent = kind === "email" ? "We'll reply to " + value + " within 24 hours."
          : kind === "phone" ? "We'll get back to you on " + value + " within 24 hours."
          : "";
      }
      return kind;
    }
    if (contact) {
      contact.addEventListener("input", syncContact);
      syncContact();
    }

    // ---- showing a step ----
    function show(index, moveFocus) {
      current = Math.max(0, Math.min(index, steps.length - 1));
      steps.forEach(function (step, i) {
        var on = i === current;
        step.hidden = !on;
        step.classList.toggle("is-current", on);
        if (on && !reduceMotion) {
          step.classList.remove("step-in");
          void step.offsetWidth; // restart the animation
          step.classList.add("step-in");
        }
      });
      var last = current === steps.length - 1;
      if (bar) bar.style.width = Math.round(((current + 1) / steps.length) * 100) + "%";
      if (count) count.textContent = "Step " + (current + 1) + " of " + steps.length;
      if (back) back.hidden = current === 0;
      if (next) next.hidden = last;
      if (nav) nav.classList.toggle("is-last", last);
      if (live) live.textContent = "Step " + (current + 1) + " of " + steps.length + ". " + question(steps[current]);
      if (moveFocus) {
        var target = fields(steps[current])[0] || steps[current].querySelector("button");
        if (target) {
          // Radios: focus the chosen option, or the first one.
          if (target.type === "radio") {
            var chosen = steps[current].querySelector("input[type=radio]:checked");
            target = chosen || target;
          }
          target.focus({ preventScroll: true });
        }
        var top = form.getBoundingClientRect().top;
        if (top < 80 || top > window.innerHeight * 0.6) {
          form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
        }
      }
    }

    function stepIsValid(step, report) {
      if (contact && step.contains(contact)) syncContact();
      var list = fields(step);
      for (var i = 0; i < list.length; i++) {
        if (!list[i].checkValidity()) {
          if (report) list[i].reportValidity();
          return false;
        }
      }
      return true;
    }

    function goNext() {
      if (!stepIsValid(steps[current], true)) return;
      show(current + 1, true);
    }

    if (next) next.addEventListener("click", goNext);
    backs.forEach(function (b) {
      b.addEventListener("click", function () { show(current - 1, true); });
    });

    // Picking an option on an auto-advance step moves straight on.
    steps.forEach(function (step) {
      if (!step.hasAttribute("data-auto-advance")) return;
      step.addEventListener("change", function (e) {
        if (e.target.type !== "radio" || step !== steps[current]) return;
        setTimeout(goNext, reduceMotion ? 0 : 180);
      });
    });

    // Enter moves on instead of submitting half a form.
    form.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing) return;
      var t = e.target;
      var last = current === steps.length - 1;
      if (t.tagName === "TEXTAREA" && !(e.ctrlKey || e.metaKey)) return; // new line
      if (t.tagName === "BUTTON" || (t.type === "checkbox")) return;
      if (last && t.tagName !== "TEXTAREA") return; // let the last step submit normally
      e.preventDefault();
      if (last) { form.requestSubmit ? form.requestSubmit() : form.querySelector("[type=submit]").click(); return; }
      goNext();
    });

    // If the browser still finds a problem on submit, take the visitor to that step.
    form.addEventListener("invalid", function (e) {
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].contains(e.target) && i !== current) { show(i, false); break; }
      }
    }, true);

    show(0, false);
  }

  function init() {
    [].forEach.call(document.querySelectorAll("form[data-step-form]"), setUp);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.aurionStepForm = { contactKind: contactKind };
})();
