'use strict';
// Scoring rules from the Venture Map app (Invincible Company scorecard). Labels and next steps reworded for ARK ventures.
(function (root) {
  const READINESS_CHECKED = '2026-11-21';
  const READINESS_LENSES = { SF: { name: 'Fit with ARK', max: 30 }, OV: { name: 'Size of the prize', max: 10 }, D: { name: 'Desirability', max: 40 }, V: { name: 'Viability', max: 20 }, F: { name: 'Feasibility', max: 30 }, A: { name: 'Adaptability', max: 40 } };
  const RR_LENSES = ['D', 'V', 'F', 'A'];
  const READINESS_ITEMS = [
    { code: 'SF1', lens: 'SF', label: 'Mission fit', action: 'Sit down with your ARK coach and write one line on how this venture helps food security; reshape it if it cannot.' },
    { code: 'SF2', lens: 'SF', label: 'ARK approach', action: 'Check the venture against ARK\'s steps and ask your coach to confirm the plan.' },
    { code: 'SF3', lens: 'SF', label: 'Backing', action: 'Ask one leader (ARK, barangay captain, LGU office) to back the venture by name.' },
    { code: 'OV', lens: 'OV', label: 'Size of the prize', action: 'Estimate how many families take part, the extra income per family, and the benefit to the community; check it with members.' },
    { code: 'D1', lens: 'D', label: 'Buyers', action: 'Talk to 5 to 10 actual buyers and write down what they need.' },
    { code: 'D2', lens: 'D', label: 'What we offer', action: 'Offer a first batch or sample to buyers and record who buys.' },
    { code: 'D3', lens: 'D', label: 'Route to buyers', action: 'Try one route to buyers for real and record the cost per sale.' },
    { code: 'D4', lens: 'D', label: 'Repeat buyers', action: 'Keep a list of buyers and record who orders again.' },
    { code: 'V1', lens: 'V', label: 'Income', action: 'Record the price and each payment received. Ask buyers what they would pay.' },
    { code: 'V2', lens: 'V', label: 'Costs', action: 'Keep a cost sheet for one full cycle and work out the profit per unit.' },
    { code: 'F1', lens: 'F', label: 'What we need', action: 'List what the group still lacks (water, inputs, equipment, cash) and the cheapest way to close each gap.' },
    { code: 'F2', lens: 'F', label: 'What we can do', action: 'Name the critical tasks and who does each; train for the weakest.' },
    { code: 'F3', lens: 'F', label: 'Partners', action: 'Meet one buyer, supplier or LGU office that could help and get a written commitment.' },
    { code: 'A1', lens: 'A', label: 'Other sellers', action: 'Compare with 3 other sellers on price and quality; write why buyers pick yours.' },
    { code: 'A2', lens: 'A', label: 'Market changes', action: 'List the market changes that could hurt you and talk to a trader about them.' },
    { code: 'A3', lens: 'A', label: 'Trends', action: 'List the trends (weather, demand, policy) that help or hurt, and ask an expert or agency about one.' },
    { code: 'A4', lens: 'A', label: 'Local conditions', action: 'Plan for a bad season: roads, water, typhoon, price drop.' }
  ];
  const QUADRANTS = {
    rising_star: { name: 'Rising Star', advice: 'Strong evidence and a big prize. Accelerate: fund growth, more volume, more buyers, more communities.' },
    promising_concept: { name: 'Promising Concept', advice: 'Big prize but thin evidence. Test, then fund: a small tranche tied to the weakest answers, more when they improve.' },
    safe_play: { name: 'Safe Play', advice: 'Works, but the prize is modest. Maintain: light support, do not over-invest, learn from how it runs.' },
    niche: { name: 'Niche Opportunity', advice: 'Small prize and thin evidence. Review: check the fit with the group, try one fix, or wind down with care.' }
  };

  // One score: a whole number 0 to 10, typed as a number or as 1 to 2 digits. Anything else counts as not answered.
  function scoreOf(v) {
    if (typeof v === 'string') v = /^\s*\d{1,2}\s*$/.test(v) ? Number(v) : NaN;
    return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 10 ? v : null;
  }
  function ovBand(ov) { return ov === null || ov === undefined ? null : ov >= 7 ? 'high' : ov >= 4 ? 'mid' : 'low'; }
  function rrBand(rr) { return rr === null || rr === undefined ? null : rr >= 85 ? 'high' : rr >= 45 ? 'mid' : 'low'; }

  function readiness(scores) {
    const src = scores && typeof scores === 'object' ? scores : {};
    const items = {};
    for (const it of READINESS_ITEMS) items[it.code] = Object.prototype.hasOwnProperty.call(src, it.code) ? scoreOf(src[it.code]) : null;
    const lens = {};
    for (const key of Object.keys(READINESS_LENSES)) {
      const codes = READINESS_ITEMS.filter((i) => i.lens === key).map((i) => i.code);
      const given = codes.filter((c) => items[c] !== null);
      const got = given.reduce((s, c) => s + items[c], 0);
      lens[key] = { name: READINESS_LENSES[key].name, max: READINESS_LENSES[key].max, got, answered: given.length, of: codes.length, done: given.length === codes.length };
    }
    const answered = READINESS_ITEMS.filter((i) => items[i.code] !== null).length;
    const rrDone = RR_LENSES.every((k) => lens[k].done);
    const rr = rrDone ? RR_LENSES.reduce((s, k) => s + lens[k].got, 0) : null;
    const ov = items.OV;
    const ovB = ovBand(ov), rrB = rrBand(rr);
    let quadrant = null;
    if (ovB && rrB) quadrant = ovB === 'high' ? (rrB === 'high' ? 'rising_star' : 'promising_concept') : (rrB === 'high' ? 'safe_play' : 'niche');
    // Evidence gaps: Risk Reduction items scored 4 or less, lowest first; then items not yet answered.
    const rrItems = READINESS_ITEMS.filter((i) => RR_LENSES.includes(i.lens));
    const gaps = rrItems.filter((i) => items[i.code] !== null && items[i.code] <= 4).sort((a, b) => items[a.code] - items[b.code]).map((i) => ({ code: i.code, label: i.label, score: items[i.code], action: i.action }));
    const unanswered = rrItems.filter((i) => items[i.code] === null).map((i) => ({ code: i.code, label: i.label }));
    return { items, lens, answered, of: READINESS_ITEMS.length, complete: answered === READINESS_ITEMS.length, strategicFit: lens.SF.done ? lens.SF.got : null, ov, ovBand: ovB, rr, rrMax: 130, rrBand: rrB, quadrant, quadrantName: quadrant ? QUADRANTS[quadrant].name : '', advice: quadrant ? QUADRANTS[quadrant].advice : '', gaps, unanswered };
  }

  const api = { READINESS_LENSES, READINESS_ITEMS, scoreOf, ovBand, rrBand, readiness };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
