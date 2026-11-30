/* Club Darts at UGA: fills each page with the details from club-info.js
   and runs the mobile menu. You shouldn't need to edit this file. */
(function () {
  "use strict";

  var CLUB = window.CLUB || {};

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Text from club-info.js, with any [placeholder] turned into a highlighted span.
  function fmt(value) {
    if (value === undefined || value === null) return "";
    return esc(value).replace(/\[([^\]]+)\]/g,
      '<span class="ph" title="Placeholder: update it in club-info.js">$1</span>');
  }

  function isPlaceholder(value) {
    return typeof value === "string" && /\[[^\]]+\]/.test(value);
  }

  function get(path) {
    return path.split(".").reduce(function (obj, key) {
      return obj === undefined || obj === null ? undefined : obj[key];
    }, CLUB);
  }

  function all(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  // A link if we have a URL, otherwise a placeholder showing what's missing.
  function linkOrPlaceholder(url, text, missingText) {
    if (url) {
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + fmt(text) + "</a>";
    }
    return fmt("[" + missingText + "]");
  }

  function initials(name) {
    return String(name || "").replace(/\[|\]/g, "").split(/\s+/).filter(Boolean)
      .slice(0, 2).map(function (part) { return part.charAt(0).toUpperCase(); }).join("");
  }

  // ---- simple fields: <span data-club="meeting.when"></span> ----
  all("[data-club]").forEach(function (el) {
    el.innerHTML = fmt(get(el.getAttribute("data-club")));
  });

  // Hide a label/value row (like "How to pay") when its value is "" in club-info.js
  all(".facts > div").forEach(function (row) {
    var fields = Array.prototype.slice.call(row.querySelectorAll("[data-club]"));
    if (!fields.length) return;
    var empty = fields.every(function (el) {
      return !String(get(el.getAttribute("data-club")) || "").trim();
    });
    if (empty) row.hidden = true;
  });

  // ---- "Come to a club night" line: when and where, skipping whichever is blank ----
  all("[data-meeting-line]").forEach(function (el) {
    var m = CLUB.meeting || {};
    var parts = [m.when, m.where].filter(function (v) { return v && String(v).trim(); });
    if (!parts.length) { el.hidden = true; return; }
    el.innerHTML = parts.map(fmt).join(", ") + ".";
  });

  // ---- announcement bar ----
  all("[data-announcement]").forEach(function (bar) {
    if (CLUB.announcement) {
      bar.querySelector("p").innerHTML = fmt(CLUB.announcement);
      bar.hidden = false;
    }
  });

  // ---- contact details ----
  var contact = CLUB.contact || {};
  all("[data-email]").forEach(function (el) {
    el.innerHTML = isPlaceholder(contact.email) || !contact.email
      ? fmt(contact.email || "[club email]")
      : '<a href="mailto:' + esc(contact.email) + '">' + esc(contact.email) + "</a>";
  });
  all("[data-instagram]").forEach(function (el) {
    el.innerHTML = contact.instagramUrl
      ? '<a href="' + esc(contact.instagramUrl) + '" target="_blank" rel="noopener">' + fmt(contact.instagramHandle || "Instagram") + "</a>"
      : fmt(contact.instagramHandle || "[@instagram]");
  });
  all("[data-groupme]").forEach(function (el) {
    el.innerHTML = linkOrPlaceholder(contact.groupMeUrl, el.getAttribute("data-label") || "Join the GroupMe", "GroupMe invite link");
  });
  all("[data-involvement]").forEach(function (el) {
    el.innerHTML = linkOrPlaceholder(contact.involvementNetworkUrl, "Club Darts at UGA on the UGA Involvement Network", "UGA Involvement Network link");
  });

  // ---- officers ----
  all("[data-officers]").forEach(function (list) {
    list.innerHTML = (CLUB.officers || []).map(function (o) {
      return '<li class="officer">' +
        '<div class="officer__avatar" aria-hidden="true">' + esc(initials(o.name)) + "</div>" +
        '<p class="officer__name">' + fmt(o.name) + "</p>" +
        '<p class="officer__role">' + fmt(o.role) + "</p>" +
        (o.bio ? '<p class="officer__bio">' + fmt(o.bio) + "</p>" : "") +
        "</li>";
    }).join("");
  });

  // ---- featured events (scoreboard) ----
  all("[data-events]").forEach(function (list) {
    var events = CLUB.events || [];
    if (!events.length) {
      list.innerHTML = '<li><span class="fixtures__title">No events posted yet. Check back soon.</span></li>';
      return;
    }
    list.innerHTML = events.map(function (e) {
      var meta = [e.time, e.place].filter(Boolean).map(fmt).join(", ");
      return "<li>" +
        '<span class="fixtures__date">' + fmt(e.date) + "</span>" +
        '<span class="fixtures__title">' + fmt(e.title) + "</span>" +
        '<span class="fixtures__meta">' + meta + "</span>" +
        "</li>";
    }).join("");
  });

  // ---- FAQ ----
  all("[data-faq]").forEach(function (box) {
    box.innerHTML = (CLUB.faq || []).map(function (item) {
      return "<details><summary>" + fmt(item.q) + '</summary><p class="faq__a">' + fmt(item.a) + "</p></details>";
    }).join("");
  });

  // ---- Google Calendar / Google Form embeds ----
  function embed(selector, url, title) {
    all(selector).forEach(function (box) {
      if (!url) return; // keep the placeholder that's already in the page
      box.innerHTML = '<iframe src="' + esc(url) + '" title="' + esc(title) + '" loading="lazy"></iframe>';
    });
  }
  embed("[data-calendar]", CLUB.googleCalendarEmbedUrl, "Club Darts at UGA calendar");
  embed("[data-form]", CLUB.googleFormEmbedUrl, "Club Darts at UGA interest form");

  // ---- footer year ----
  all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---- mobile menu ----
  var menuBtn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.focus();
      }
    });
  }
})();
