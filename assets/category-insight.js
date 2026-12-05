'use strict';

function describeCategory(category) {
  if (!category || typeof category.keyword !== 'string' || !Number.isFinite(Number(category.median)) || Number(category.median) <= 0) {
    throw new Error('This category has no reliable reading yet.');
  }
  const money = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
  const median = Number(category.median);
  const p25 = Number(category.range?.p25), p75 = Number(category.range?.p75);
  const range = Number.isFinite(p25) && Number.isFinite(p75) && p25 > 0 && p75 >= p25
    ? `Middle half of asking prices: ${money.format(p25)}–${money.format(p75)}.` : 'A typical range is not available yet.';
  const change = Number(category.change7d);
  const movement = category.change7d == null || !Number.isFinite(change) ? 'Seven-day change unavailable.'
    : `Seven-day change: ${change > 0 ? '+' : ''}${change.toFixed(1)}%.`;
  return { title: category.keyword, median: money.format(median), range, movement };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', async () => {
    const select = document.getElementById('market-category');
    const status = document.getElementById('market-status');
    const output = document.getElementById('market-reading');
    if (!select || !status || !output) return;
    let categories = [];
    try {
      const response = await fetch('https://vendora-production-8a47.up.railway.app/api/vendex');
      if (!response.ok) throw new Error('Unavailable');
      const data = await response.json();
      categories = Array.isArray(data.categories) ? data.categories.filter(c => c && typeof c.keyword === 'string' && Number.isFinite(Number(c.median)) && Number(c.median) > 0) : [];
      if (!categories.length) throw new Error('No readings');
      categories.sort((a,b) => a.keyword.localeCompare(b.keyword));
      select.options[0].textContent = 'Choose a category';
      for (const category of categories) {
        const option = document.createElement('option');
        option.value = category.keyword;
        option.textContent = category.keyword;
        select.appendChild(option);
      }
      select.disabled = false;
      const updated = Number(data.updated);
      status.textContent = 'Choose a category. ' + (Number.isFinite(updated) && updated > 0
        ? 'Index updated ' + new Intl.DateTimeFormat('en-GB', { dateStyle:'medium', timeStyle:'short' }).format(new Date(updated)) + '.'
        : 'Index update time unavailable.');
    } catch {
      status.textContent = 'Category data is unavailable right now. You can still use the free flip check above.';
    }
    select.addEventListener('change', () => {
      output.hidden = true;
      const category = categories.find(c => c.keyword === select.value);
      if (!category) return;
      try {
        const info = describeCategory(category);
        document.getElementById('market-name').textContent = info.title;
        document.getElementById('market-median').textContent = info.median;
        document.getElementById('market-range').textContent = info.range;
        document.getElementById('market-movement').textContent = info.movement;
        output.hidden = false;
      } catch { status.textContent = 'This category has no reliable reading yet.'; }
    });
  });
}
if (typeof module !== 'undefined') module.exports = { describeCategory };
