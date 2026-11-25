(function () {
  'use strict';
  // Mobile menu
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('mnav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
    });
  }

  // Compliance calendar: month tabs, past / next marking
  var cal = document.getElementById('cal');
  if (cal) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var items = cal.querySelectorAll('li[data-d]'), nextSet = false, firstMonth = null;
    items.forEach(function (li) {
      var d = new Date(li.getAttribute('data-d') + 'T00:00:00');
      if (d < today) li.classList.add('past');
      else if (!nextSet) { li.classList.add('next'); nextSet = true; firstMonth = li.getAttribute('data-m'); }
    });
    var tabs = document.querySelectorAll('.cal-tabs button');
    function show(m) {
      tabs.forEach(function (t) { t.setAttribute('aria-pressed', t.getAttribute('data-m') === m ? 'true' : 'false'); });
      items.forEach(function (li) { li.classList.toggle('hidden', li.getAttribute('data-m') !== m); });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.getAttribute('data-m')); }); });
    var avail = Array.prototype.map.call(tabs, function (t) { return t.getAttribute('data-m'); });
    show(firstMonth && avail.indexOf(firstMonth) > -1 ? firstMonth : avail[avail.length - 1]);
  }
})();
