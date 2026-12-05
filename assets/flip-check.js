'use strict';

function calculateFlip({ buy, shipping, fees, sell }) {
  const values = [buy, shipping, fees, sell].map(Number);
  if (values.some(v => !Number.isFinite(v) || v < 0) || values[3] <= 0) {
    throw new Error('Enter valid amounts. The expected selling price must be above £0.');
  }
  const [purchase, postage, sellingFees, sellingPrice] = values;
  const totalCost = purchase + postage + sellingFees;
  // Work in pence so the displayed profit is stable for decimal prices.
  const profitPence = Math.round(sellingPrice * 100) - Math.round(totalCost * 100);
  const profit = profitPence / 100;
  return { profit, totalCost, roi: totalCost > 0 ? (profit / totalCost) * 100 : null };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('flip-check-form');
    if (!form) return;
    const result = document.getElementById('flip-check-result');
    const error = document.getElementById('flip-check-error');
    const money = new Intl.NumberFormat('en-GB', { style:'currency', currency:'GBP' });
    form.addEventListener('submit', event => {
      event.preventDefault();
      error.textContent = '';
      try {
        const values = Object.fromEntries(new FormData(form).entries());
        const { profit, totalCost, roi } = calculateFlip(values);
        document.getElementById('flip-check-profit').textContent = money.format(profit);
        document.getElementById('flip-check-cost').textContent = money.format(totalCost);
        document.getElementById('flip-check-roi').textContent = roi === null ? '—' : roi.toFixed(1) + '%';
        document.getElementById('flip-check-summary').textContent =
          profit > 0 ? 'Potential profit based on the numbers you entered.' :
          profit === 0 ? 'This breaks even based on the numbers you entered.' :
          'This would be a loss based on the numbers you entered.';
        result.classList.toggle('loss', profit < 0);
        result.classList.add('show');
      } catch (e) {
        result.classList.remove('show');
        error.textContent = e.message;
      }
    });
  });
}

if (typeof module !== 'undefined') module.exports = { calculateFlip };
