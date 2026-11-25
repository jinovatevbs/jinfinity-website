(function () {
  'use strict';
  var J = window.JTax;
  function $(id) { return document.getElementById(id); }
  function num(id) { var el = $(id); if (!el) return 0; var v = String(el.value).replace(/[^0-9.]/g, ''); return Math.max(0, parseFloat(v) || 0); }
  function inr(n) { var r = Math.round(n); return (r < 0 ? '−₹' : '₹') + Math.abs(r).toLocaleString('en-IN'); }
  // Format numeric inputs with Indian grouping as the user types
  document.querySelectorAll('input[inputmode="numeric"]').forEach(function (el) {
    el.addEventListener('input', function () {
      var raw = el.value.replace(/[^0-9]/g, '');
      el.value = raw ? Number(raw).toLocaleString('en-IN') : '';
    });
  });

  /* ---------- Income tax: old vs new ---------- */
  var itForm = $('itForm');
  if (itForm) {
    var runIT = function () {
      var o = { year: $('year').value, age: $('age').value, salary: num('salary'), other: num('other'), deductions: num('deductions') };
      var R = J.RULES[o.year];
      var n = J.compute(Object.assign({ regime: 'new' }, o));
      var d = J.compute(Object.assign({ regime: 'old' }, o));
      $('amtNew').textContent = inr(n.total); $('amtOld').textContent = inr(d.total);
      $('boxNew').classList.toggle('best', n.total < d.total);
      $('boxOld').classList.toggle('best', d.total < n.total);
      var v = $('verdict');
      if (n.gross === 0) v.textContent = 'Enter your income to compare.';
      else if (n.total === d.total) v.textContent = 'Both regimes give the same estimated tax.';
      else v.textContent = (n.total < d.total ? 'New' : 'Old') + ' regime saves you about ' + inr(Math.abs(n.total - d.total)) + '.';
      var rows = [
        ['Gross income', n.gross, d.gross],
        ['Standard deduction', -n.sd, -d.sd],
        ['Other deductions', 0, -d.deductions],
        ['Taxable income', n.income, d.income],
        ['Tax on slabs', n.base, d.base],
        ['Rebate' + ((n.rebateMR || d.rebateMR) ? ' / marginal relief' : ''), -n.rebate, -d.rebate],
        ['Surcharge' + ((n.surMR || d.surMR) ? ' (after marginal relief)' : ''), n.surcharge, d.surcharge],
        ['Health & education cess 4%', n.cess, d.cess]
      ];
      var html = rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + inr(r[1]) + '</td><td>' + inr(r[2]) + '</td></tr>'; }).join('');
      html += '<tr class="total"><td>Total tax</td><td>' + inr(n.total) + '</td><td>' + inr(d.total) + '</td></tr>';
      itForm.ownerDocument.querySelector('#bd tbody').innerHTML = html;
      $('cite').textContent = R.label + ' · ' + R.act + ': new regime ' + R.cite.newRegime + ', rebate ' + R.cite.rebate + ', standard deduction ' + R.cite.sd + '. Surcharge 10% / 15% / 25% (old regime up to 37%) with marginal relief; 4% cess.';
    };
    itForm.addEventListener('input', runIT); itForm.addEventListener('change', runIT);
    itForm.addEventListener('submit', function (e) { e.preventDefault(); });
    runIT();
  }

  /* ---------- Advance tax ---------- */
  var atForm = $('atForm');
  if (atForm) {
    var regime = 'new';
    atForm.querySelectorAll('.seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        regime = b.getAttribute('data-regime');
        atForm.querySelectorAll('.seg button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        runAT();
      });
    });
    var runAT = function () {
      var o = { year: $('year').value, regime: regime, age: $('age').value, salary: num('salary'), other: num('other'), deductions: num('deductions') };
      $('dedField').classList.toggle('hidden', regime === 'new');
      var R = J.RULES[o.year], r = J.compute(o), biz = $('biz').value;
      var net = Math.max(0, r.total - num('tds'));
      $('amtTotal').textContent = inr(r.total);
      var v = $('verdict'), body = document.querySelector('#sched tbody'), rows = [];
      var exempt = biz === 'none' && o.age !== 'normal';
      if (r.gross === 0) { v.textContent = 'Enter your income to see the schedule.'; net = 0; }
      else if (exempt) { v.textContent = 'Resident senior citizens with no business or professional income do not have to pay advance tax (' + R.cite.advExempt + '). Pay any balance as self-assessment tax.'; net = 0; }
      else if (net < 10000) { v.textContent = 'Tax after TDS/TCS is below ₹10,000, so advance tax is not required. Pay any balance as self-assessment tax.'; net = 0; }
      else if (biz === 'presumptive') {
        v.textContent = 'Under the presumptive scheme, the full advance tax can be paid in one instalment by 15 March.';
        rows.push([R.due[3], '100%', net]);
      } else {
        v.textContent = 'Pay in four instalments. Short or late payment attracts interest.';
        var pct = [0.15, 0.45, 0.75, 1], prev = 0;
        for (var i = 0; i < 4; i++) { var cum = Math.round(net * pct[i]); rows.push([R.due[i], Math.round(pct[i] * 100) + '%', cum - prev]); prev = cum; }
      }
      $('amtAdv').textContent = inr(net);
      body.innerHTML = rows.length ? rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + inr(x[2]) + '</td></tr>'; }).join('') : '<tr><td colspan="3" class="note">No instalments to show.</td></tr>';
      $('cite').textContent = R.label + ' · ' + R.act + ': liability and ₹10,000 threshold ' + R.cite.adv.split(' & ')[0].replace('Secs', 'Sec') + ', instalments Sec ' + R.cite.adv.split(' & ')[1] + '. Tax computed with ' + (regime === 'new' ? R.cite.newRegime : 'old-regime') + ' slabs, rebate, surcharge with marginal relief and 4% cess.';
    };
    atForm.addEventListener('input', runAT); atForm.addEventListener('change', runAT);
    atForm.addEventListener('submit', function (e) { e.preventDefault(); });
    runAT();
  }
})();
