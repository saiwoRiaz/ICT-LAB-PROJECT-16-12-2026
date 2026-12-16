var STORAGE_KEY = "campusFindItems_v1";

var defaultCampusItems = [
  {
    id: 1,
    status: "Lost",
    title: "Blue University Student ID Card",
    category: "ID Cards & Wallets",
    location: "Main Library",
    date: "2026-11-24",
    description: "Student ID card in a transparent plastic holder with a black lanyard.",
    contactName: "Abdur Rehman",
    contactInfo: "0312-9876543",
    claimed: false
  },
  {
    id: 2,
    status: "Found",
    title: "Lenovo 65W Laptop Charger",
    category: "Electronics",
    location: "CS / IT Computer Lab",
    date: "2026-11-25",
    description: "Left plugged into the wall socket near row 3 after the morning lab.",
    contactName: "Lab Attendant Imran",
    contactInfo: "CS Block Desk 1",
    claimed: false
  },
  {
    id: 3,
    status: "Lost",
    title: "Casio Scientific Calculator (fx-991EX)",
    category: "Electronics",
    location: "Auditorium / Lecture Hall",
    date: "2026-11-23",
    description: "Black Casio calculator with initials 'A.S' scratched on the back cover.",
    contactName: "Ali Shan",
    contactInfo: "alishan.std@uni.edu",
    claimed: false
  },
  {
    id: 4,
    status: "Found",
    title: "Spiral Notebook - Applied Physics",
    category: "Books & Notes",
    location: "Main Cafeteria",
    date: "2026-11-25",
    description: "Red spiral notebook containing handwritten circuit diagrams and formulas.",
    contactName: "Sara Khan",
    contactInfo: "0333-4567890",
    claimed: true
  }
];

function loadCampusItems() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return defaultCampusItems.slice();
}

function saveCampusItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(campusItems));
  } catch (e) {}
}

var campusItems = loadCampusItems();
var currentFilter = "All";
var alertTimer = null;
var slideTimer = null;
var lastOpenMenuTrigger = null;
var lastDeletedRecord = null;
var lastStats = { total: -1, lost: -1, found: -1 };

var formPanel = document.getElementById("formPanel");
var mobileFormToggle = document.getElementById("mobileFormToggle");
var mobileFormToggleText = document.getElementById("mobileFormToggleText");
var controlsBar = document.getElementById("controlsBar");
var itemForm = document.getElementById("itemForm");
var typeSelector = document.getElementById("typeSelector");
var btnLostType = document.getElementById("btnLostType");
var btnFoundType = document.getElementById("btnFoundType");
var itemStatusInput = document.getElementById("itemStatus");
var itemDateInput = document.getElementById("itemDate");
var alertBox = document.getElementById("alertBox");
var alertText = document.getElementById("alertText");
var alertUndoBtn = document.getElementById("alertUndoBtn");
var itemsGrid = document.getElementById("itemsGrid");
var emptyState = document.getElementById("emptyState");
var resetFiltersBtn = document.getElementById("resetFiltersBtn");
var searchInput = document.getElementById("searchInput");
var categoryFilter = document.getElementById("categoryFilter");
var filterTabs = document.getElementById("filterTabs");
var filterButtons = document.querySelectorAll(".filter-btn");
var liquidGlassPill = document.getElementById("liquidGlassPill");
var totalCountEl = document.getElementById("totalCount");
var lostCountEl = document.getElementById("lostCount");
var foundCountEl = document.getElementById("foundCount");
var themeToggleBtn = document.getElementById("themeToggleBtn");

function setTodayDateLocal() {
  var now = new Date();
  var yyyy = now.getFullYear();
  var mm = String(now.getMonth() + 1).padStart(2, "0");
  var dd = String(now.getDate()).padStart(2, "0");
  itemDateInput.value = yyyy + "-" + mm + "-" + dd;
}

setTodayDateLocal();

function setMobileFormExpanded(expanded) {
  formPanel.classList.toggle("mobile-expanded", expanded);
  mobileFormToggle.setAttribute("aria-expanded", expanded ? "true" : "false");
  mobileFormToggleText.textContent = expanded ? "Close" : "Post Report";
}

mobileFormToggle.addEventListener("click", function () {
  var nextState = !formPanel.classList.contains("mobile-expanded");
  setMobileFormExpanded(nextState);
  if (nextState) {
    var titleInput = document.getElementById("itemTitle");
    if (titleInput) {
      setTimeout(function () {
        titleInput.focus();
      }, 60);
    }
  }
});

var glassSelectInstances = {};

function closeAllGlassSelects(restoreFocus) {
  var wrappers = document.querySelectorAll(".glass-select.open");
  for (var i = 0; i < wrappers.length; i++) {
    var wrap = wrappers[i];
    var trigger = wrap.querySelector(".glass-select-trigger");
    wrap.classList.remove("open", "flip-up", "align-right");
    if (trigger) {
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    }
  }
  formPanel.classList.remove("dropdown-active");
  controlsBar.classList.remove("dropdown-active");
}

function initGlassSelect(wrap) {
  var selectId = wrap.getAttribute("data-select-id");
  var defaultValue = wrap.getAttribute("data-default-value");
  var hiddenInput = document.getElementById(selectId);
  var trigger = wrap.querySelector(".glass-select-trigger");
  var valueSpan = wrap.querySelector(".glass-select-value");
  var menu = wrap.querySelector(".glass-select-menu");
  var options = Array.prototype.slice.call(wrap.querySelectorAll(".glass-select-option"));
  var focusedIndex = 0;
  var typeBuffer = "";
  var typeTimer = null;

  function setOptionFocused(idx) {
    if (options.length === 0) return;
    focusedIndex = (idx + options.length) % options.length;
    for (var i = 0; i < options.length; i++) {
      options[i].classList.toggle("is-focused", i === focusedIndex);
    }
    options[focusedIndex].scrollIntoView({ block: "nearest" });
  }

  function selectValue(val, silent) {
    var matchedIdx = 0;
    for (var i = 0; i < options.length; i++) {
      var optVal = options[i].getAttribute("data-value");
      var isMatch = optVal === val;
      options[i].classList.toggle("selected", isMatch);
      options[i].setAttribute("aria-selected", isMatch ? "true" : "false");
      if (isMatch) {
        matchedIdx = i;
        var labelEl = options[i].querySelector("span");
        valueSpan.textContent = labelEl ? labelEl.textContent : optVal;
      }
    }
    focusedIndex = matchedIdx;
    if (hiddenInput.value !== val) {
      hiddenInput.value = val;
      if (!silent) {
        hiddenInput.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  }

  function openSelect() {
    var wasOpen = wrap.classList.contains("open");
    closeAllGlassMenus(false);
    closeAllGlassSelects(false);
    if (wasOpen) return;

    var rect = trigger.getBoundingClientRect();
    var spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 240 && rect.top > 240) {
      wrap.classList.add("flip-up");
    } else {
      wrap.classList.remove("flip-up");
    }

    if (rect.left + 220 > window.innerWidth - 16) {
      wrap.classList.add("align-right");
    } else {
      wrap.classList.remove("align-right");
    }

    wrap.classList.add("open");
    trigger.setAttribute("aria-expanded", "true");

    if (formPanel.contains(wrap)) formPanel.classList.add("dropdown-active");
    if (controlsBar.contains(wrap)) controlsBar.classList.add("dropdown-active");

    var selectedIdx = options.findIndex(function (o) {
      return o.classList.contains("selected");
    });
    setOptionFocused(selectedIdx >= 0 ? selectedIdx : 0);
  }

  trigger.addEventListener("click", function (event) {
    event.stopPropagation();
    openSelect();
  });

  trigger.addEventListener("keydown", function (event) {
    var isOpen = wrap.classList.contains("open");
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        openSelect();
      } else {
        setOptionFocused(focusedIndex + 1);
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        openSelect();
      } else {
        setOptionFocused(focusedIndex - 1);
      }
    } else if (event.key === "Home" && isOpen) {
      event.preventDefault();
      setOptionFocused(0);
    } else if (event.key === "End" && isOpen) {
      event.preventDefault();
      setOptionFocused(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!isOpen) {
        openSelect();
      } else if (options[focusedIndex]) {
        selectValue(options[focusedIndex].getAttribute("data-value"), false);
        closeAllGlassSelects(true);
      }
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      event.stopPropagation();
      closeAllGlassSelects(true);
    } else if (event.key === "Tab" && isOpen) {
      closeAllGlassSelects(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeBuffer += event.key.toLowerCase();
      if (typeTimer) clearTimeout(typeTimer);
      typeTimer = setTimeout(function () {
        typeBuffer = "";
      }, 550);

      var matchIdx = options.findIndex(function (opt) {
        return opt.textContent.trim().toLowerCase().indexOf(typeBuffer) === 0;
      });
      if (matchIdx !== -1) {
        if (isOpen) {
          setOptionFocused(matchIdx);
        } else {
          selectValue(options[matchIdx].getAttribute("data-value"), false);
        }
      }
    }
  });

  for (var i = 0; i < options.length; i++) {
    (function (idx) {
      options[idx].addEventListener("mousemove", function () {
        if (focusedIndex !== idx) {
          setOptionFocused(idx);
        }
      });

      options[idx].addEventListener("click", function (event) {
        event.stopPropagation();
        selectValue(this.getAttribute("data-value"), false);
        closeAllGlassSelects(true);
      });
    })(i);
  }

  menu.addEventListener("click", function (event) {
    event.stopPropagation();
  });

  glassSelectInstances[selectId] = {
    setValue: selectValue,
    reset: function () {
      selectValue(defaultValue, true);
    }
  };
}

var allGlassSelects = document.querySelectorAll(".glass-select");
for (var gs = 0; gs < allGlassSelects.length; gs++) {
  initGlassSelect(allGlassSelects[gs]);
}

function applyTheme(theme, animateSlide) {
  var isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  themeToggleBtn.setAttribute("aria-checked", isDark ? "true" : "false");
  themeToggleBtn.setAttribute(
    "aria-label",
    isDark ? "Switch to light mode" : "Switch to dark mode"
  );

  if (animateSlide) {
    themeToggleBtn.classList.remove("is-sliding");
    void themeToggleBtn.offsetWidth;
    themeToggleBtn.classList.add("is-sliding");
    if (slideTimer) clearTimeout(slideTimer);
    slideTimer = setTimeout(function () {
      themeToggleBtn.classList.remove("is-sliding");
    }, 440);
  }

  try {
    localStorage.setItem("campusFindTheme", isDark ? "dark" : "light");
  } catch (e) {}
}

(function initTheme() {
  var saved = null;
  try {
    saved = localStorage.getItem("campusFindTheme");
  } catch (e) {}
  if (saved === "dark" || saved === "light") {
    applyTheme(saved, false);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark", false);
  } else {
    applyTheme("light", false);
  }
})();

themeToggleBtn.addEventListener("click", function () {
  var current = document.documentElement.getAttribute("data-theme");
  var nextTheme = current === "dark" ? "light" : "dark";
  var prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.startViewTransition || prefersReduced) {
    applyTheme(nextTheme, !prefersReduced);
    return;
  }

  var rect = themeToggleBtn.getBoundingClientRect();
  var x = rect.left + rect.width / 2;
  var y = rect.top + rect.height / 2;
  var endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  var transition = document.startViewTransition(function () {
    applyTheme(nextTheme, true);
  });

  transition.ready.then(function () {
    document.documentElement.animate(
      {
        clipPath: [
          "circle(0px at " + x + "px " + y + "px)",
          "circle(" + endRadius + "px at " + x + "px " + y + "px)"
        ]
      },
      {
        duration: 460,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)"
      }
    );
  }).catch(function () {});
});

function positionLiquidPill(animatePulse) {
  var activeBtn = filterTabs.querySelector(".filter-btn.active");
  if (!activeBtn) return;

  liquidGlassPill.style.width = activeBtn.offsetWidth + "px";
  liquidGlassPill.style.height = activeBtn.offsetHeight + "px";
  liquidGlassPill.style.transform =
    "translate3d(" + activeBtn.offsetLeft + "px, " + activeBtn.offsetTop + "px, 0)";

  if (animatePulse) {
    liquidGlassPill.classList.remove("gliding");
    void liquidGlassPill.offsetWidth;
    liquidGlassPill.classList.add("gliding");
  }
}

window.addEventListener("resize", function () {
  positionLiquidPill(false);
});

window.addEventListener("orientationchange", function () {
  setTimeout(function () {
    positionLiquidPill(false);
  }, 120);
});

if (window.ResizeObserver) {
  var tabsResizeObserver = new ResizeObserver(function () {
    positionLiquidPill(false);
  });
  tabsResizeObserver.observe(filterTabs);
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(function () {
    positionLiquidPill(false);
  });
}

function showToast(message, allowUndo) {
  alertText.textContent = message;
  alertUndoBtn.classList.toggle("hidden", !allowUndo);
  alertBox.classList.remove("hidden");
  if (alertTimer) clearTimeout(alertTimer);
  alertTimer = setTimeout(function () {
    alertBox.classList.add("hidden");
    alertUndoBtn.classList.add("hidden");
    lastDeletedRecord = null;
  }, allowUndo ? 5000 : 3000);
}

alertUndoBtn.addEventListener("click", function () {
  if (!lastDeletedRecord) return;
  var insertAt = Math.min(lastDeletedRecord.index, campusItems.length);
  campusItems.splice(insertAt, 0, lastDeletedRecord.item);
  var restoredTitle = lastDeletedRecord.item.title;
  lastDeletedRecord = null;
  saveCampusItems();
  renderBoard();
  showToast('Restored "' + restoredTitle + '".', false);
});

function copyTextToClipboard(text, confirmationMessage) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      showToast(confirmationMessage, false);
    }).catch(function () {
      fallbackCopy(text, confirmationMessage);
    });
  } else {
    fallbackCopy(text, confirmationMessage);
  }
}

function fallbackCopy(text, confirmationMessage) {
  var temp = document.createElement("textarea");
  temp.value = text;
  temp.style.position = "fixed";
  temp.style.opacity = "0";
  document.body.appendChild(temp);
  temp.select();
  try {
    document.execCommand("copy");
    showToast(confirmationMessage, false);
  } catch (e) {
    showToast("Contact: " + text, false);
  }
  document.body.removeChild(temp);
}

function setType(status) {
  itemStatusInput.value = status;
  typeSelector.setAttribute("data-selected", status);
  var isLost = status === "Lost";
  btnLostType.classList.toggle("active-lost", isLost);
  btnFoundType.classList.toggle("active-found", !isLost);
  btnLostType.setAttribute("aria-pressed", isLost ? "true" : "false");
  btnFoundType.setAttribute("aria-pressed", !isLost ? "true" : "false");
}

btnLostType.addEventListener("click", function () {
  setType("Lost");
});

btnFoundType.addEventListener("click", function () {
  setType("Found");
});

itemForm.addEventListener("submit", function (event) {
  event.preventDefault();
  var newItem = {
    id: Date.now(),
    status: itemStatusInput.value,
    title: document.getElementById("itemTitle").value.trim(),
    category: document.getElementById("itemCategory").value,
    location: document.getElementById("itemLocation").value,
    date: itemDateInput.value,
    description: document.getElementById("itemDesc").value.trim(),
    contactName: document.getElementById("contactName").value.trim(),
    contactInfo: document.getElementById("contactInfo").value.trim(),
    claimed: false
  };
  campusItems.unshift(newItem);
  saveCampusItems();
  itemForm.reset();
  setType("Lost");
  if (glassSelectInstances.itemCategory) glassSelectInstances.itemCategory.reset();
  if (glassSelectInstances.itemLocation) glassSelectInstances.itemLocation.reset();
  setTodayDateLocal();
  if (window.innerWidth <= 900) {
    setMobileFormExpanded(false);
  }
  showToast("Your " + newItem.status.toLowerCase() + " item report has been posted.", false);
  renderBoard();
});

function activateFilterTab(btn) {
  if (!btn || btn.classList.contains("active")) return;
  for (var j = 0; j < filterButtons.length; j++) {
    filterButtons[j].classList.remove("active");
    filterButtons[j].setAttribute("aria-selected", "false");
    filterButtons[j].setAttribute("tabindex", "-1");
  }
  btn.classList.add("active");
  btn.setAttribute("aria-selected", "true");
  btn.setAttribute("tabindex", "0");
  currentFilter = btn.getAttribute("data-filter");
  if (btn.scrollIntoView) {
    btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
  positionLiquidPill(true);
  renderBoard();
}

for (var i = 0; i < filterButtons.length; i++) {
  filterButtons[i].addEventListener("click", function () {
    activateFilterTab(this);
  });
}

filterTabs.addEventListener("keydown", function (event) {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  var tabs = Array.prototype.slice.call(filterButtons);
  var currentIdx = tabs.indexOf(document.activeElement);
  if (currentIdx === -1) return;
  event.preventDefault();
  var dir = event.key === "ArrowRight" ? 1 : -1;
  var nextIdx = (currentIdx + dir + tabs.length) % tabs.length;
  tabs[nextIdx].focus();
  activateFilterTab(tabs[nextIdx]);
});

searchInput.addEventListener("input", renderBoard);
categoryFilter.addEventListener("change", renderBoard);

resetFiltersBtn.addEventListener("click", function () {
  searchInput.value = "";
  if (glassSelectInstances.categoryFilter) {
    glassSelectInstances.categoryFilter.setValue("All", true);
  } else {
    categoryFilter.value = "All";
  }
  var allTab = filterTabs.querySelector('[data-filter="All"]');
  if (allTab && !allTab.classList.contains("active")) {
    activateFilterTab(allTab);
  } else {
    renderBoard();
  }
});

function esc(value) {
  return String(value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function animateStatValue(el, newVal, key) {
  el.textContent = newVal;
  if (lastStats[key] !== -1 && lastStats[key] !== newVal) {
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }
  lastStats[key] = newVal;
}

function updateStats() {
  var lostTotal = 0;
  var foundTotal = 0;
  for (var i = 0; i < campusItems.length; i++) {
    if (campusItems[i].status === "Lost") {
      lostTotal++;
    } else if (campusItems[i].status === "Found") {
      foundTotal++;
    }
  }
  animateStatValue(totalCountEl, campusItems.length, "total");
  animateStatValue(lostCountEl, lostTotal, "lost");
  animateStatValue(foundCountEl, foundTotal, "found");
}

function closeAllGlassMenus(restoreFocus) {
  var openMenus = document.querySelectorAll(".glass-menu.open");
  for (var i = 0; i < openMenus.length; i++) {
    openMenus[i].classList.remove("open");
  }
  var activeTriggers = document.querySelectorAll('.glass-menu-trigger[aria-expanded="true"]');
  for (var j = 0; j < activeTriggers.length; j++) {
    activeTriggers[j].setAttribute("aria-expanded", "false");
  }
  var openCards = document.querySelectorAll(".item-card.menu-open");
  for (var k = 0; k < openCards.length; k++) {
    openCards[k].classList.remove("menu-open");
  }
  if (restoreFocus && lastOpenMenuTrigger) {
    lastOpenMenuTrigger.focus();
  }
  lastOpenMenuTrigger = null;
}

function renderBoard() {
  updateStats();
  itemsGrid.innerHTML = "";
  var searchText = searchInput.value.toLowerCase().trim();
  var selectedCategory = categoryFilter.value;
  var visibleCount = 0;

  for (var i = 0; i < campusItems.length; i++) {
    var item = campusItems[i];
    if (currentFilter === "Lost" && (item.status !== "Lost" || item.claimed)) continue;
    if (currentFilter === "Found" && (item.status !== "Found" || item.claimed)) continue;
    if (currentFilter === "Claimed" && !item.claimed) continue;
    if (selectedCategory !== "All" && item.category !== selectedCategory) continue;

    var combinedText = (
      item.title + " " +
      item.location + " " +
      item.description + " " +
      item.contactName
    ).toLowerCase();
    if (searchText !== "" && combinedText.indexOf(searchText) === -1) continue;

    var card = document.createElement("article");
    card.className = item.claimed ? "item-card claimed-card" : "item-card";
    card.setAttribute("data-card-id", item.id);
    card.style.setProperty("--stagger", Math.min(visibleCount * 42, 300) + "ms");
    visibleCount++;

    var badgeClass = "badge-lost";
    var badgeLabel = "LOST";
    if (item.claimed) {
      badgeClass = "badge-claimed";
      badgeLabel = "CLAIMED / RETURNED";
    } else if (item.status === "Found") {
      badgeClass = "badge-found";
      badgeLabel = "FOUND";
    }

    var toggleStatusLabel = item.status === "Lost" ? "Switch to Found" : "Switch to Lost";
    var claimMenuLabel = item.claimed ? "Reopen Listing" : "Mark as Claimed";

    card.innerHTML =
      '<div>' +
        '<div class="card-header">' +
          '<span class="status-badge ' + badgeClass + '">' + badgeLabel + '</span>' +
          '<div class="card-header-right">' +
            '<span class="category-tag">' + esc(item.category) + '</span>' +
            '<div class="glass-menu-wrap">' +
              '<button type="button" class="glass-menu-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="Listing options">' +
                '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
                  '<circle cx="5" cy="12" r="2"></circle>' +
                  '<circle cx="12" cy="12" r="2"></circle>' +
                  '<circle cx="19" cy="12" r="2"></circle>' +
                '</svg>' +
              '</button>' +
              '<div class="glass-menu" role="menu">' +
                '<button type="button" class="glass-menu-item" role="menuitem" data-action="toggle-claim" data-id="' + item.id + '">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<path d="M20 6 9 17l-5-5"></path>' +
                  '</svg>' +
                  '<span>' + claimMenuLabel + '</span>' +
                '</button>' +
                (!item.claimed
                  ? '<button type="button" class="glass-menu-item" role="menuitem" data-action="switch-status" data-id="' + item.id + '">' +
                      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                        '<path d="M16 3h5v5"></path><path d="M4 20 21 3"></path><path d="M21 16v5h-5"></path><path d="M15 15l6 6"></path><path d="M4 4l5 5"></path>' +
                      '</svg>' +
                      '<span>' + toggleStatusLabel + '</span>' +
                    '</button>'
                  : '') +
                '<button type="button" class="glass-menu-item" role="menuitem" data-action="copy-contact" data-id="' + item.id + '">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>' +
                    '<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>' +
                  '</svg>' +
                  '<span>Copy Contact Info</span>' +
                '</button>' +
                '<button type="button" class="glass-menu-item" role="menuitem" data-action="copy-summary" data-id="' + item.id + '">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
                    '<polyline points="14 2 14 8 20 8"></polyline>' +
                    '<line x1="16" y1="13" x2="8" y2="13"></line>' +
                    '<line x1="16" y1="17" x2="8" y2="17"></line>' +
                  '</svg>' +
                  '<span>Copy Listing Details</span>' +
                '</button>' +
                '<div class="glass-menu-divider" role="separator"></div>' +
                '<button type="button" class="glass-menu-item danger" role="menuitem" data-action="delete" data-id="' + item.id + '">' +
                  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                    '<polyline points="3 6 5 6 21 6"></polyline>' +
                    '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>' +
                  '</svg>' +
                  '<span>Delete Listing</span>' +
                '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="card-body-dim">' +
          '<h3 class="item-title">' + esc(item.title) + '</h3>' +
          '<p class="item-desc">' + esc(item.description) + '</p>' +
          '<div class="item-meta">' +
            '<div><strong>Location:</strong> ' + esc(item.location) + '</div>' +
            '<div><strong>Date:</strong> <span class="meta-date">' + esc(item.date) + '</span></div>' +
            '<div><strong>Posted by:</strong> ' + esc(item.contactName) + ' (' + esc(item.contactInfo) + ')</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="card-actions">' +
        '<button type="button" class="claim-btn" data-id="' + item.id + '"' + (item.claimed ? ' disabled' : '') + '>' +
          (item.claimed ? 'Resolved' : 'Mark as Claimed') +
        '</button>' +
        '<button type="button" class="delete-btn" data-id="' + item.id + '">Delete</button>' +
      '</div>';

    itemsGrid.appendChild(card);
  }

  if (visibleCount === 0) {
    emptyState.classList.remove("hidden");
  } else {
    emptyState.classList.add("hidden");
  }

  attachCardButtonEvents();
}

function findItemById(targetId) {
  for (var i = 0; i < campusItems.length; i++) {
    if (campusItems[i].id === targetId) return campusItems[i];
  }
  return null;
}

function deleteItemWithAnimation(targetId) {
  var cardEl = itemsGrid.querySelector('.item-card[data-card-id="' + targetId + '"]');
  var performDelete = function () {
    var updatedList = [];
    for (var m = 0; m < campusItems.length; m++) {
      if (campusItems[m].id === targetId) {
        lastDeletedRecord = { item: campusItems[m], index: m };
      } else {
        updatedList.push(campusItems[m]);
      }
    }
    campusItems = updatedList;
    saveCampusItems();
    renderBoard();
    if (lastDeletedRecord) {
      showToast('Deleted "' + lastDeletedRecord.item.title + '".', true);
    }
  };

  if (cardEl) {
    cardEl.classList.add("removing");
    setTimeout(performDelete, 175);
  } else {
    performDelete();
  }
}

function attachCardButtonEvents() {
  var claimButtons = document.querySelectorAll(".claim-btn");
  var deleteButtons = document.querySelectorAll(".delete-btn");
  var menuTriggers = document.querySelectorAll(".glass-menu-trigger");
  var menuItems = document.querySelectorAll(".glass-menu-item");

  for (var i = 0; i < claimButtons.length; i++) {
    claimButtons[i].addEventListener("click", function () {
      var item = findItemById(Number(this.getAttribute("data-id")));
      if (item) {
        item.claimed = true;
        saveCampusItems();
        showToast('Marked "' + item.title + '" as claimed.', false);
        renderBoard();
      }
    });
  }

  for (var k = 0; k < deleteButtons.length; k++) {
    deleteButtons[k].addEventListener("click", function () {
      deleteItemWithAnimation(Number(this.getAttribute("data-id")));
    });
  }

  for (var t = 0; t < menuTriggers.length; t++) {
    menuTriggers[t].addEventListener("click", function (event) {
      event.stopPropagation();
      var wrap = this.closest(".glass-menu-wrap");
      var card = this.closest(".item-card");
      var menu = wrap.querySelector(".glass-menu");
      var isAlreadyOpen = menu.classList.contains("open");

      closeAllGlassSelects(false);
      closeAllGlassMenus(false);

      if (!isAlreadyOpen) {
        menu.classList.add("open");
        card.classList.add("menu-open");
        this.setAttribute("aria-expanded", "true");
        lastOpenMenuTrigger = this;
      }
    });
  }

  for (var m = 0; m < menuItems.length; m++) {
    menuItems[m].addEventListener("click", function (event) {
      event.stopPropagation();
      var action = this.getAttribute("data-action");
      var targetId = Number(this.getAttribute("data-id"));
      var item = findItemById(targetId);
      closeAllGlassMenus(false);
      if (!item) return;

      if (action === "toggle-claim") {
        item.claimed = !item.claimed;
        saveCampusItems();
        showToast(
          item.claimed ? 'Marked "' + item.title + '" as claimed.' : 'Reopened "' + item.title + '".',
          false
        );
        renderBoard();
      } else if (action === "switch-status") {
        item.status = item.status === "Lost" ? "Found" : "Lost";
        saveCampusItems();
        showToast('Updated "' + item.title + '" to ' + item.status + ".", false);
        renderBoard();
      } else if (action === "copy-contact") {
        copyTextToClipboard(
          item.contactName + " (" + item.contactInfo + ")",
          "Copied contact info for " + item.contactName + "."
        );
      } else if (action === "copy-summary") {
        var summary =
          "[" + (item.claimed ? "CLAIMED" : item.status.toUpperCase()) + "] " +
          item.title + " (" + item.category + ") — " +
          item.location + " on " + item.date + ". Contact: " +
          item.contactName + " (" + item.contactInfo + ")";
        copyTextToClipboard(summary, "Copied listing details to clipboard.");
      } else if (action === "delete") {
        deleteItemWithAnimation(targetId);
      }
    });
  }
}

document.addEventListener("click", function (event) {
  if (!event.target.closest(".glass-menu-wrap")) {
    closeAllGlassMenus(false);
  }
  if (!event.target.closest(".glass-select")) {
    closeAllGlassSelects(false);
  }
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeAllGlassMenus(true);
    closeAllGlassSelects(true);
  }
});

renderBoard();
requestAnimationFrame(function () {
  positionLiquidPill(false);
});
