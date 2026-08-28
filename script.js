/* ============================================================
   自己.exe — 沙雕系统 · 交互
   ============================================================ */
(function () {
  "use strict";

  var isMobile = function () {
    return window.innerWidth <= 620;
  };

  /* ---------- 开机 ---------- */
  var boot = document.getElementById("boot");
  window.addEventListener("load", function () {
    setTimeout(function () {
      if (boot) boot.style.display = "none";
    }, 1000);
  });

  /* ---------- 窗口管理 ---------- */
  var zTop = 100;
  var openSet = new OrderedSet();
  var winArea = document.getElementById("winArea");

  function OrderedSet() {
    this.arr = [];
  }
  OrderedSet.prototype.add = function (id) {
    if (this.arr.indexOf(id) === -1) this.arr.push(id);
  };
  OrderedSet.prototype.remove = function (id) {
    var i = this.arr.indexOf(id);
    if (i > -1) this.arr.splice(i, 1);
  };
  OrderedSet.prototype.has = function (id) {
    return this.arr.indexOf(id) > -1;
  };

  function getWin(id) {
    return document.querySelector('[data-win="' + id + '"]');
  }
  function focusWin(win) {
    zTop++;
    if (winArea) win.style.zIndex = zTop;
    updateTaskbar();
  }
  /* 默认把窗口错开到图标列右边，逐层右下叠 */
  var cascade = 0;
  function placeWin(win) {
    if (win.classList.contains("maxed") || win.style.left) return;
    if (isMobile()) return;
    cascade = (cascade + 1) % 6;
    var x = 190 + cascade * 30;
    var y = 24 + cascade * 30;
    win.style.left = Math.min(x, window.innerWidth - 340) + "px";
    win.style.top = Math.min(y, window.innerHeight - 80) + "px";
  }
  function openWindow(id, opts) {
    var win = getWin(id);
    if (!win) return;
    win.classList.add("open");
    win.classList.remove("minimized");
    openSet.add(id);
    placeWin(win);
    if (!opts || !opts.noFocus) focusWin(win);
  }
  function closeWindow(id) {
    var win = getWin(id);
    if (!win) return;
    win.classList.remove("open", "minimized");
    openSet.remove(id);
    updateTaskbar();
  }
  function minimize(win) {
    win.classList.add("minimized");
    updateTaskbar();
  }

  function updateTaskbar() {
    var holder = document.getElementById("tbWindows");
    if (!holder) return;
    holder.innerHTML = "";
    var focused = null;
    // highest z among open windows
    var best = -1;
    openSet.arr.forEach(function (id) {
      var w = getWin(id);
      if (w && +w.style.zIndex > best) { best = +w.style.zIndex; focused = id; }
    });
    openSet.arr.forEach(function (id) {
      var w = getWin(id);
      if (!w) return;
      var label = (w.querySelector(".titlebar-text") || {}).textContent || id;
      var btn = document.createElement("button");
      btn.className = "tb-win" + (id === focused && !w.classList.contains("minimized") ? " on" : "");
      btn.textContent = label;
      btn.setAttribute("aria-label", "切换窗口：" + label);
      btn.addEventListener("click", function () {
        if (!w.classList.contains("open")) { openWindow(id); return; }
        if (w.classList.contains("minimized")) {
          w.classList.remove("minimized");
          focusWin(w);
        } else {
          minimize(w);
        }
      });
      holder.appendChild(btn);
    });
  }

  /* ---------- 窗口拖拽 ---------- */
  function enableDrag(win, handle) {
    var startX, startY, origLeft, origTop, dragging = false;
    handle.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (isMobile()) return;
      // ignore clicks on buttons
      if (e.target.closest(".titlebar-btns")) return;
      dragging = true;
      focusWin(win);
      var rect = win.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY;
      origLeft = rect.left; origTop = rect.top;
      handle.setPointerCapture(e.pointerId);
      document.body.classList.add("dragging");
      e.preventDefault();
    });
    handle.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      var newL = origLeft + dx;
      var newT = origTop + dy;
      var vw = window.innerWidth, vh = window.innerHeight;
      newL = Math.max(-win.offsetWidth + 60, Math.min(vw - 60, newL));
      newT = Math.max(0, Math.min(vh - 40, newT));
      win.style.left = newL + "px";
      win.style.top = newT + "px";
    });
    var end = function (e) {
      if (!dragging) return;
      dragging = false;
      document.body.classList.remove("dragging");
      if (handle.hasPointerCapture && handle.hasPointerCapture(e.pointerId)) {
        handle.releasePointerCapture(e.pointerId);
      }
    };
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  }
  document.querySelectorAll(".window").forEach(function (win) {
    var handle = win.querySelector(".titlebar");
    if (!handle) return;
    handle.setAttribute("draggable", "true");
    enableDrag(win, handle);
  });

  /* ---------- 标题栏按钮（最小化 / 最大化 / 关闭） ---------- */
  document.querySelectorAll(".tb-max").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var win = btn.closest(".window");
      if (win.classList.contains("maxed")) {
        win.classList.remove("maxed");
        win.style.left = ""; win.style.top = ""; win.style.width = ""; win.style.height = "";
        win.style.maxHeight = ""; win.style.maxWidth = "";
        win.querySelector(".win-body").style.maxHeight = "";
      } else {
        win.classList.add("maxed");
        win.style.left = "6px"; win.style.top = "6px";
        win.style.width = (window.innerWidth - 12) + "px";
        win.style.height = (window.innerHeight - 48) + "px";
        win.style.maxWidth = "none";
        win.querySelector(".win-body").style.maxHeight = "none";
      }
      focusWin(win);
    });
  });
  document.querySelectorAll(".tb-min").forEach(function (btn) {
    btn.addEventListener("click", function () {
      minimize(btn.closest(".window"));
    });
  });
  document.querySelectorAll(".tb-close").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var win = btn.closest(".window");
      closeWindow(win.getAttribute("data-win"));
    });
  });

  /* ---------- 桌面图标 & 开始菜单 ---------- */
  document.querySelectorAll(".icon[data-open], .sm-list li[data-open]").forEach(function (el) {
    el.addEventListener("click", function () {
      var id = el.getAttribute("data-open");
      if (id === "bsod") showBSOD();
      else openWindow(id);
      hideStartMenu();
    });
  });
  document.querySelectorAll(".icon-fake").forEach(function (el) {
    el.addEventListener("click", function () {
      toast("恭喜！这是你的电脑。里面除了沙雕，什么都没有。");
    });
  });
  document.getElementById("desktop").addEventListener("mousedown", function (e) {
    if (!e.target.closest(".startmenu") && !e.target.closest("#startBtn")) hideStartMenu();
  });

  /* ---------- 开始菜单 ---------- */
  var startBtn = document.getElementById("startBtn");
  var startMenu = document.getElementById("startMenu");
  function hideStartMenu() {
    if (startMenu) startMenu.hidden = true;
    if (startBtn) startBtn.setAttribute("aria-expanded", "false");
  }
  startBtn.addEventListener("click", function (e) {
    e.stopPropagation();
    var show = startMenu.hidden;
    startMenu.hidden = !show;
    startBtn.setAttribute("aria-expanded", String(show));
  });

  /* ---------- 蓝屏彩蛋 ---------- */
  var bsod = document.getElementById("bsod");
  function showBSOD() { if (bsod) bsod.hidden = false; }
  function hideBSOD() { if (bsod) bsod.hidden = true; }
  bsod.addEventListener("click", hideBSOD);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { hideBSOD(); hideStartMenu(); }
  });

  /* ---------- 小工具：时钟 / 访客计数 ---------- */
  function tickClock() {
    var c = document.getElementById("clock");
    if (!c) return;
    var d = new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    c.textContent = p(d.getHours()) + ":" + p(d.getMinutes());
  }
  tickClock();
  setInterval(tickClock, 20000);

  var hit = document.getElementById("hit");
  if (hit) {
    try {
      var n = localStorage.getItem("shadiao_hit");
      n = n ? +n : 10000; // 沙雕网站的第一批访客，当然要虚高
      localStorage.setItem("shadiao_hit", String(n + 1));
      hit.textContent = (n + 1);
    } catch (err) {
      hit.textContent = "2";
    }
  }

  /* ---------- 提示气泡 ---------- */
  function toast(msg) {
    var t = document.createElement("div");
    t.textContent = msg;
    t.style.cssText =
      "position:fixed;left:50%;bottom:56px;transform:translateX(-50%);" +
      "background:#fff;color:#222;padding:12px 18px;font-size:14px;z-index:10001;" +
      "border:2px solid #000;box-shadow:3px 3px 0 rgba(0,0,0,.35);opacity:0;" +
      "transition:opacity .2s;pointer-events:none";
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.style.opacity = "1"; });
    setTimeout(function () {
      t.style.opacity = "0";
      setTimeout(function () { t.remove(); }, 250);
    }, 2200);
  }

  /* ---------- 默认打开「关于我」 ---------- */
  openWindow("about");
})();
