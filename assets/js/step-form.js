/*
  One question at a time.

  Any <form data-step-form> shows its [data-step] blocks one by one, with a progress bar,
  Next and Back. Enter moves on (Ctrl or Cmd + Enter in a message box).

  - data-auto-advance: the step moves on as soon as an option is picked.
  - data-show-if="name=value": the step only appears when that answer is chosen (for
    example the firm size question, only for Project Command). Skipped steps are disabled,
    so nothing in them is checked or sent.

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

  /** "email", "phone" or "" for whatever the visitor typed. */
  function contactKind(value) {
    var v = value.trim();
    if (EMAIL_RE.test(v)) return "email";
    var d = v.replace(/\D/g, "");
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
    var current = steps[0];

    form.classList.add("is-stepped");

    function inputs(step) {
      return [].slice.call(step.querySelectorAll("input, select, textarea")).filter(function (el) {
        return el.type !== "hidden";
      });
    }

    function fields(step) {
      return inputs(step).filter(function (el) { return !el.disabled; });
    }

    function question(step) {
      var q = step.querySelector(".form-step-question");
      return q ? q.textContent.trim() : "";
    }

    // ---- conditional steps ----
    function applies(step) {
      var rule = step.getAttribute("data-show-if");
      if (!rule) return true;
      var parts = rule.split("=");
      var el = form.elements[parts[0]];
      return !!el && el.value === parts[1];
    }

    function active() {
      return steps.filter(applies);
    }

    function refreshConditions() {
      steps.forEach(function (step) {
        if (!step.hasAttribute("data-show-if")) return;
        var on = applies(step);
        inputs(step).forEach(function (el) { el.disabled = !on; });
      });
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
    function show(step, moveFocus) {
      var list = active();
      if (list.indexOf(step) < 0) step = list[0];
      var changed = step !== current || !step.classList.contains("is-current");
      current = step;
      var pos = list.indexOf(step);
      var last = pos === list.length - 1;
      steps.forEach(function (s) {
        var on = s === step;
        s.hidden = !on;
        s.classList.toggle("is-current", on);
        if (on && changed && !reduceMotion) {
          s.classList.remove("step-in");
          void s.offsetWidth; // restart the animation
          s.classList.add("step-in");
        }
      });
      if (bar) bar.style.width = Math.round(((pos + 1) / list.length) * 100) + "%";
      if (count) count.textContent = "Step " + (pos + 1) + " of " + list.length;
      if (back) back.hidden = pos === 0;
      if (next) next.hidden = last;
      if (nav) nav.classList.toggle("is-last", last);
      if (live) live.textContent = "Step " + (pos + 1) + " of " + list.length + ". " + question(step);
      form.dispatchEvent(new CustomEvent("stepchange", { detail: { step: step, position: pos + 1, total: list.length } }));
      if (moveFocus) {
        var target = fields(step)[0] || step.querySelector("button");
        if (target && target.type === "radio") target = step.querySelector("input[type=radio]:checked") || target;
        if (target) target.focus({ preventScroll: true });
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

    function move(by) {
      refreshConditions();
      var list = active();
      var pos = list.indexOf(current);
      if (by > 0 && !stepIsValid(current, true)) return;
      var target = list[Math.max(0, Math.min(list.length - 1, pos + by))];
      if (target) show(target, true);
    }

    if (next) next.addEventListener("click", function () { move(1); });
    backs.forEach(function (b) {
      b.addEventListener("click", function () { move(-1); });
    });

    // Answers can switch conditional steps on or off.
    form.addEventListener("change", function () {
      refreshConditions();
      show(current, false);
    });

    // Picking an option on an auto-advance step moves straight on.
    steps.forEach(function (step) {
      if (!step.hasAttribute("data-auto-advance")) return;
      step.addEventListener("change", function (e) {
        if (e.target.type !== "radio" || step !== current) return;
        setTimeout(function () { move(1); }, reduceMotion ? 0 : 180);
      });
    });

    // Enter moves on instead of submitting half a form.
    form.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing) return;
      var t = e.target;
      var list = active();
      var last = list.indexOf(current) === list.length - 1;
      if (t.tagName === "TEXTAREA" && !(e.ctrlKey || e.metaKey)) return; // new line
      if (t.tagName === "BUTTON" || t.tagName === "A" || t.type === "checkbox") return;
      if (last && t.tagName !== "TEXTAREA") return; // let the last step submit normally
      e.preventDefault();
      if (last) {
        if (form.requestSubmit) form.requestSubmit();
        else form.querySelector("[type=submit]").click();
        return;
      }
      move(1);
    });

    // If the browser still finds a problem on submit, take the visitor to that step.
    form.addEventListener("invalid", function (e) {
      for (var i = 0; i < steps.length; i++) {
        if (steps[i].contains(e.target) && steps[i] !== current) { show(steps[i], false); break; }
      }
    }, true);

    // Pages can jump to the first unanswered question (for example after a pricing card
    // preselects an option).
    form.aurionSteps = {
      firstOpen: function () {
        refreshConditions();
        var list = active();
        for (var i = 0; i < list.length; i++) {
          if (!stepIsValid(list[i], false)) { show(list[i], true); return; }
        }
        show(list[list.length - 1], true);
      },
      reset: function () { refreshConditions(); show(active()[0], false); syncContact(); }
    };

    refreshConditions();
    show(steps[0], false);
  }

  function init() {
    [].forEach.call(document.querySelectorAll("form[data-step-form]"), setUp);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.aurionStepForm = { contactKind: contactKind };
})();
