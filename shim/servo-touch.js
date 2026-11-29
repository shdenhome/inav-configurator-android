import { stepServoRange, isServoRangeValid } from '../inav-configurator/js/servoOutputControls.js';

// Touch equivalents of the fork's 1/10 µs wheel adjustment. Reuse its range
// arithmetic and the tab's normal change handler/Live/Save queue.
const selector = '.tab-motors #servo-config-table td.min input, .tab-motors #servo-config-table td.middle input, .tab-motors #servo-config-table td.max input';
const fields = ['min', 'middle', 'max'];
function rowInputs(input) {
  const row = input.closest('tr');
  return Object.fromEntries(fields.map(field => [field, row.querySelector(`td.${field} input`)]));
}
function rangeOf(inputs) {
  return Object.fromEntries(fields.map(field => [field, inputs[field].value.trim() === '' ? NaN : Number(inputs[field].value)]));
}
function refresh() {
  for (const input of document.querySelectorAll(selector)) {
    const holder = input.parentElement.querySelector('.android-servo-steps');
    if (!holder) continue;
    const blocked = input.disabled || input.readOnly || !isServoRangeValid(rangeOf(rowInputs(input)));
    for (const button of holder.children) if (button.disabled !== blocked) button.disabled = blocked;
  }
}
function installControls() {
  for (const input of document.querySelectorAll(selector)) {
    if (input.parentElement.querySelector('.android-servo-steps')) continue;
    const holder = document.createElement('span'); holder.className = 'android-servo-steps';
    const field = fields.find(name => input.parentElement.classList.contains(name));
    for (const delta of [-10, -1, 1, 10]) {
      const button = document.createElement('button'); button.type = 'button';
      button.textContent = (delta < 0 ? '−' : '+') + Math.abs(delta);
      button.title = `${button.textContent} µs`;
      const table = input.closest('table');
      const column = table.rows[0]?.cells[input.parentElement.cellIndex]?.textContent.trim() || field;
      button.setAttribute('aria-label', `${column}: ${button.title}`);
      button.addEventListener('click', () => {
        const inputs = rowInputs(input), before = rangeOf(inputs);
        if (input.disabled || input.readOnly || !isServoRangeValid(before)) return;
        const after = stepServoRange(before, field, delta < 0 ? 1 : -1, Math.abs(delta) === 10);
        if (fields.every(key => before[key] === after[key])) return;
        for (const key of fields) inputs[key].value = after[key];
        input.dispatchEvent(new Event('change', { bubbles: true }));
        refresh();
      });
      holder.append(button);
    }
    input.after(holder);
  }
  refresh();
}
function install() {
  const content = document.querySelector('#content');
  if (!content) return;
  let pending = false;
  const schedule = () => {
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; installControls(); }); }
  };
  new MutationObserver(schedule).observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled','readonly'] });
  content.addEventListener('input', event => { if (event.target.matches(selector)) refresh(); });
  content.addEventListener('change', event => { if (event.target.matches(selector)) refresh(); });
  installControls();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
else install();
