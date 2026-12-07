/* Engineering Playbook course — shared interactive components.
 *
 * Components (declarative markup, wired up on DOMContentLoaded):
 *
 * 1. Quiz — immediate feedback multiple choice.
 *    <div class="quiz" data-id="l1-q1" data-answer="B">        single answer
 *    <div class="quiz" data-id="l1-q2" data-answer="A,C">      select-all (shows a Check button)
 *      <p class="q"><span class="tag">Scenario 1</span>Question?</p>
 *      <ol class="opts"><li>Option A</li><li>Option B</li>…</ol>
 *      <div class="explain">Why the answer is right, and why the others are wrong.</div>
 *    </div>
 *    Letters come from option order (A, B, C, D…).
 *
 * 2. Decision exercise — write your decision, then reveal the expert walkthrough.
 *    <div class="decide" data-id="l1-d1">
 *      <div class="prompt">The situation and the question.</div>
 *      <div class="expert">Expert walkthrough.</div>
 *    </div>
 *    A textarea, the reveal button and a self-check are added automatically.
 *
 * 3. Practice score — any element with class "score" shows this page's tally.
 *    A button with data-reset clears the current attempt.
 *
 * 4. Course index — <li data-lesson="0001"> items get a .status line from saved progress,
 *    with spaced-review prompts (1, 3, 7, 14 days after each completed attempt).
 *
 * Progress is stored in localStorage under "playbook:v1:<page id>", where the page id
 * is <body data-page="…">. Answers are not restored on reload: re-answering from memory
 * is the point (retrieval practice). Only the last score and dates are kept.
 */
(function () {
  "use strict";

  var KEY = "playbook:v1:";
  var INTERVALS = [1, 3, 7, 14];
  var DAY = 86400000;

  function load(page) {
    try { return JSON.parse(localStorage.getItem(KEY + page)) || null; } catch (e) { return null; }
  }
  function save(page, data) {
    try { localStorage.setItem(KEY + page, JSON.stringify(data)); } catch (e) { /* storage disabled */ }
  }
  function letters(n) { return String.fromCharCode(65 + n); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function daysAgo(ts) { return Math.floor((Date.now() - ts) / DAY); }
  function ago(ts) {
    var d = daysAgo(ts);
    return d === 0 ? "today" : d === 1 ? "yesterday" : d + " days ago";
  }

  /* ---------------- Page state ---------------- */
  var page = document.body.getAttribute("data-page");
  var attempt = {};            // quiz id -> true/false for this visit
  var quizzes = [];

  function updateScore() {
    var total = quizzes.length;
    var answered = Object.keys(attempt).length;
    var right = Object.keys(attempt).filter(function (k) { return attempt[k]; }).length;
    var prev = page ? load(page) : null;
    var text;
    if (answered === 0) {
      text = total + " questions";
      if (prev && prev.last) text += " · last attempt " + prev.score + "/" + prev.total + ", " + ago(prev.last);
    } else {
      text = right + " of " + answered + " correct" + (answered < total ? " · " + (total - answered) + " to go" : "");
    }
    document.querySelectorAll(".score").forEach(function (s) { s.textContent = text; });

    if (page && total > 0 && answered === total) {
      var data = prev || { attempts: 0 };
      data.attempts = (data.attempts || 0) + 1;
      data.score = right;
      data.total = total;
      data.last = Date.now();
      save(page, data);
    }
  }

  /* ---------------- Quiz ---------------- */
  function setupQuiz(q) {
    var id = q.getAttribute("data-id") || ("q" + quizzes.length);
    var answer = (q.getAttribute("data-answer") || "").split(",").map(function (s) { return s.trim().toUpperCase(); }).filter(Boolean);
    var multi = answer.length > 1 || q.hasAttribute("data-multi");
    var items = Array.prototype.slice.call(q.querySelectorAll(".opts > li"));
    var explain = q.querySelector(".explain");
    var feedback = el("div", "feedback");
    feedback.setAttribute("aria-live", "polite");
    var buttons = [];
    quizzes.push(id);

    if (multi) {
      var hint = el("p", "score", "Select all that apply, then check.");
      q.querySelector(".opts").before(hint);
    }

    items.forEach(function (li, i) {
      var b = el("button", "opt");
      b.type = "button";
      b.setAttribute("data-letter", letters(i));
      b.appendChild(el("span", "letter", letters(i)));
      var body = el("span");
      while (li.firstChild) body.appendChild(li.firstChild);
      b.appendChild(body);
      li.appendChild(b);
      buttons.push(b);
      b.addEventListener("click", function () {
        if (multi) {
          b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
        } else {
          grade([letters(i)]);
        }
      });
    });

    var check;
    if (multi) {
      check = el("button", "btn", "Check");
      check.type = "button";
      check.addEventListener("click", function () {
        var chosen = buttons.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; })
          .map(function (b) { return b.getAttribute("data-letter"); });
        if (!chosen.length) { feedback.textContent = "Pick at least one option first."; return; }
        grade(chosen);
      });
      q.appendChild(check);
    }
    q.appendChild(feedback);

    function grade(chosen) {
      var ok = chosen.length === answer.length && chosen.every(function (c) { return answer.indexOf(c) !== -1; });
      buttons.forEach(function (b) {
        var L = b.getAttribute("data-letter");
        b.disabled = true;
        if (answer.indexOf(L) !== -1) b.classList.add("correct");
        else if (chosen.indexOf(L) !== -1) b.classList.add("wrong");
      });
      if (check) check.remove();
      feedback.innerHTML = "";
      var v = el("span", "verdict " + (ok ? "ok" : "bad"),
        ok ? "Correct. " : "Not quite — the answer is " + answer.join(" and ") + ". ");
      feedback.appendChild(v);
      if (explain) {
        var ex = el("span");
        ex.innerHTML = explain.innerHTML;
        feedback.appendChild(ex);
      }
      attempt[id] = ok;
      updateScore();
    }

    q._reset = function () {
      buttons.forEach(function (b) {
        b.disabled = false;
        b.classList.remove("correct", "wrong");
        b.removeAttribute("aria-pressed");
      });
      feedback.innerHTML = "";
      if (multi && check && !check.isConnected) q.insertBefore(check, feedback);
    };
  }

  /* ---------------- Decision exercise ---------------- */
  function setupDecide(d) {
    var expert = d.querySelector(".expert");
    var ta = el("textarea");
    ta.setAttribute("aria-label", "Your decision and reasoning");
    ta.placeholder = "Write your decision and one reason before you reveal the expert answer.";
    var btn = el("button", "btn", "Compare with the expert");
    btn.type = "button";
    var msg = el("p", "score");
    msg.setAttribute("aria-live", "polite");
    var self = el("div", "selfcheck");
    self.appendChild(el("span", null, "How close were you?"));
    ["Matched", "Partly", "Missed it"].forEach(function (label) {
      var b = el("button", "btn ghost", label);
      b.type = "button";
      b.addEventListener("click", function () {
        self.querySelectorAll("button").forEach(function (x) { x.removeAttribute("aria-pressed"); x.classList.add("ghost"); });
        b.setAttribute("aria-pressed", "true");
        b.classList.remove("ghost");
        msg.textContent = label === "Matched" ? "Good — try it again from memory in a few days."
          : "Re-read the expert reasoning, then explain it back to your teacher in your own words.";
      });
      self.appendChild(b);
    });

    d.insertBefore(ta, expert);
    d.insertBefore(btn, expert);
    d.insertBefore(msg, expert);
    d.appendChild(self);

    btn.addEventListener("click", function () {
      if (ta.value.trim().length < 15) {
        msg.textContent = "Commit to an answer first: writing it down is what makes it stick.";
        ta.focus();
        return;
      }
      d.classList.add("revealed");
      btn.remove();
      msg.textContent = "";
    });
  }

  /* ---------------- Course index ---------------- */
  function setupIndex() {
    document.querySelectorAll("[data-lesson]").forEach(function (li) {
      var status = li.querySelector(".status");
      if (!status) return;
      var data = load(li.getAttribute("data-lesson"));
      if (!data || !data.last) { status.textContent = "Not started"; return; }
      var interval = INTERVALS[Math.min(data.attempts - 1, INTERVALS.length - 1)];
      var due = daysAgo(data.last) >= interval;
      status.textContent = "Last practised " + ago(data.last) + " · " + data.score + "/" + data.total +
        (due ? " · Review due: answer the questions again from memory" : " · Next review in " + (interval - daysAgo(data.last)) + " day(s)");
      if (due) status.classList.add("due");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".quiz").forEach(setupQuiz);
    document.querySelectorAll(".decide").forEach(setupDecide);
    document.querySelectorAll("[data-reset]").forEach(function (b) {
      b.addEventListener("click", function () {
        attempt = {};
        document.querySelectorAll(".quiz").forEach(function (q) { if (q._reset) q._reset(); });
        updateScore();
      });
    });
    if (quizzes.length) updateScore();
    setupIndex();
  });
})();
