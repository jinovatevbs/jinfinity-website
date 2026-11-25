/* Jinfinity Advisors – tax engine (estimates only).
   Resident individuals, normal-rate income. Update RULES after every Union Budget. */
(function (root) {
  'use strict';
  var INF = Infinity;
  var NEW_SLABS = [[400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15], [2000000, 0.20], [2400000, 0.25], [INF, 0.30]];

  var RULES = {
    '2026-27': {
      label: 'Tax Year 2026-27 (FY 2026-27)',
      act: 'Income-tax Act, 2025',
      cite: { newRegime: 'Sec 202', rebate: 'Sec 156', sd: 'Sec 19', adv: 'Secs 404 & 408', advExempt: 'Sec 403' },
      due: ['15 Jun 2026', '15 Sep 2026', '15 Dec 2026', '15 Mar 2027'],
      newSlabs: NEW_SLABS, newSD: 75000, newRebateLimit: 1200000, newRebateMax: 60000,
      oldSD: 50000, oldRebateLimit: 500000, oldRebateMax: 12500
    },
    '2025-26': {
      label: 'FY 2025-26 (AY 2026-27)',
      act: 'Income-tax Act, 1961',
      cite: { newRegime: 'Sec 115BAC', rebate: 'Sec 87A', sd: 'Sec 16(ia)', adv: 'Secs 208 & 211', advExempt: 'Sec 207' },
      due: ['15 Jun 2025', '15 Sep 2025', '15 Dec 2025', '15 Mar 2026'],
      newSlabs: NEW_SLABS, newSD: 75000, newRebateLimit: 1200000, newRebateMax: 60000,
      oldSD: 50000, oldRebateLimit: 500000, oldRebateMax: 12500
    }
  };

  function oldSlabs(age) {
    var basic = age === 'super' ? 500000 : (age === 'senior' ? 300000 : 250000);
    var s = [[basic, 0]];
    if (basic < 500000) s.push([500000, 0.05]);
    s.push([1000000, 0.20]);
    s.push([INF, 0.30]);
    return s;
  }

  function slabTax(income, slabs) {
    var tax = 0, prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      var top = slabs[i][0], rate = slabs[i][1];
      if (income > prev) tax += (Math.min(income, top) - prev) * rate;
      prev = top;
    }
    return tax;
  }

  // Surcharge tiers: [threshold, rate]. New regime capped at 25%.
  function tiers(regime) {
    var t = [[5000000, 0.10], [10000000, 0.15], [20000000, 0.25]];
    if (regime === 'old') t.push([50000000, 0.37]);
    return t;
  }

  function compute(o) {
    // o: {year, regime:'new'|'old', salary, other, deductions, age}
    var R = RULES[o.year], isNew = o.regime === 'new';
    var salary = Math.max(0, +o.salary || 0), other = Math.max(0, +o.other || 0);
    var sd = Math.min(salary, isNew ? R.newSD : R.oldSD);
    var ded = isNew ? 0 : Math.max(0, +o.deductions || 0);
    var gross = salary + other;
    var income = Math.max(0, gross - sd - ded);
    income = Math.round(income / 10) * 10; // rounded total income
    var slabs = isNew ? R.newSlabs : oldSlabs(o.age);
    var base = slabTax(income, slabs);
    var rebate = 0, mrRebate = 0;
    var limit = isNew ? R.newRebateLimit : R.oldRebateLimit;
    if (income <= limit) {
      rebate = Math.min(base, isNew ? R.newRebateMax : R.oldRebateMax);
    } else if (isNew && base > income - limit) {
      mrRebate = base - (income - limit); // marginal relief over rebate limit
    }
    var tax = base - rebate - mrRebate;

    var surRate = 0, prevRate = 0, thr = 0, T = tiers(o.regime);
    for (var i = 0; i < T.length; i++) {
      if (income > T[i][0]) { prevRate = surRate; surRate = T[i][1]; thr = T[i][0]; }
    }
    var surcharge = tax * surRate, mrSur = 0;
    if (surRate > 0) {
      var cap = slabTax(thr, slabs) * (1 + prevRate) + (income - thr);
      if (tax + surcharge > cap) { mrSur = tax + surcharge - cap; surcharge -= mrSur; }
    }
    var cess = (tax + surcharge) * 0.04;
    var total = Math.round((tax + surcharge + cess) / 10) * 10;
    return {
      gross: gross, sd: sd, deductions: ded, income: income, base: base,
      rebate: rebate + mrRebate, rebateMR: mrRebate > 0, surRate: surRate,
      surcharge: surcharge, surMR: mrSur > 0, cess: cess, total: total
    };
  }

  root.JTax = { RULES: RULES, compute: compute, slabTax: slabTax };
  if (typeof module !== 'undefined') module.exports = root.JTax;
})(typeof window !== 'undefined' ? window : globalThis);
