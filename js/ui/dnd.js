// Ziehen per Pointer Events (US-06 AK1/AK4): langes Drücken (300 ms) auf einen Chip hebt ihn an,
// Loslassen in einem Feld verschiebt ihn dorthin. Ziehen ist nie der einzige Weg (Knöpfe, WCAG 2.5.7).

const LONG_PRESS = 300;
const MOVE_TOL = 8;

export function enableDrag(root, onDrop) {
  let press = null; // { timer, x, y, chip, pointerId }
  let drag = null; // { ghost, from, target, dx, dy }
  let suppressClick = false;

  const cleanupPress = () => {
    if (press) clearTimeout(press.timer);
    press = null;
  };

  const fieldAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el?.closest?.('[data-field]') || null;
  };

  const indexIn = (field, y) => {
    const chips = [...field.querySelectorAll('li.chip')].filter((c) => c !== drag?.chip);
    let i = 0;
    for (const c of chips) {
      const r = c.getBoundingClientRect();
      if (y > r.top + r.height / 2) i++;
    }
    return i;
  };

  const start = () => {
    const chip = press.chip;
    const r = chip.getBoundingClientRect();
    const ghost = chip.cloneNode(true);
    ghost.classList.add('drag-ghost');
    ghost.removeAttribute('id');
    ghost.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    ghost.setAttribute('aria-hidden', 'true');
    Object.assign(ghost.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
    document.body.append(ghost);
    chip.classList.add('dragging');
    drag = {
      ghost,
      chip,
      from: { date: chip.dataset.date, meal: chip.dataset.meal, index: Number(chip.dataset.index) },
      dx: press.x - r.left,
      dy: press.y - r.top,
      target: null,
    };
    suppressClick = true;
    navigator.vibrate?.(10);
  };

  const end = (commitDrop) => {
    cleanupPress();
    if (!drag) return;
    const { ghost, chip, from, target } = drag;
    ghost.remove();
    chip.classList.remove('dragging');
    root.querySelectorAll('.drop-target').forEach((n) => n.classList.remove('drop-target'));
    drag = null;
    if (commitDrop && target) {
      let index = target.index;
      if (target.date === from.date && target.meal === from.meal && index > from.index) index = Math.max(0, index);
      onDrop(from, { date: target.date, meal: target.meal, index });
    }
    setTimeout(() => (suppressClick = false), 0);
  };

  root.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const chip = e.target.closest?.('li.chip[data-drag]');
    if (!chip || !root.contains(chip)) return;
    if (e.target.closest('button') && !e.target.closest('.chip-sel')) return; // Knöpfe bleiben Knöpfe
    press = { chip, x: e.clientX, y: e.clientY, pointerId: e.pointerId, timer: setTimeout(start, LONG_PRESS) };
  });

  window.addEventListener('pointermove', (e) => {
    if (press && !drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > MOVE_TOL) cleanupPress(); // Scrollen
      return;
    }
    if (!drag) return;
    e.preventDefault();
    drag.ghost.style.left = e.clientX - drag.dx + 'px';
    drag.ghost.style.top = e.clientY - drag.dy + 'px';
    const f = fieldAt(e.clientX, e.clientY);
    root.querySelectorAll('.drop-target').forEach((n) => n !== f && n.classList.remove('drop-target'));
    if (f) {
      f.classList.add('drop-target');
      drag.target = { date: f.dataset.date, meal: f.dataset.meal, index: indexIn(f, e.clientY) };
    } else drag.target = null;
    // am Rand scrollen
    const sc = document.getElementById('main');
    const r = sc.getBoundingClientRect();
    if (e.clientY < r.top + 40) sc.scrollBy(0, -12);
    else if (e.clientY > r.bottom - 40) sc.scrollBy(0, 12);
  });

  // iOS: Scrollen während des Ziehens unterdrücken
  window.addEventListener(
    'touchmove',
    (e) => {
      if (drag) e.preventDefault();
    },
    { passive: false },
  );

  window.addEventListener('pointerup', () => end(true));
  window.addEventListener('pointercancel', () => end(false));
  window.addEventListener('keydown', (e) => e.key === 'Escape' && drag && end(false));
  root.addEventListener(
    'click',
    (e) => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      }
    },
    true,
  );
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest?.('li.chip')) e.preventDefault();
  });
}
