// Arrow keys in a table of checkboxes, boxes to type in and buttons, as in a spreadsheet.

const CONTROLS = "button:not(:disabled), input:not(:disabled)";

/**
 * Moves the focus with the arrow keys: ← → to the row's control before or after, ↑ ↓ to the same
 * column's in the row above or below, passing over cells with nothing to change. For the onKeyDown
 * of a <table>.
 *
 * In a box to type in, ← → move through the text first, and leave it from its ends. The box is
 * entered with its text selected, so the arrows go straight on through it and typing replaces it.
 * Enter in one saves it (the box saves on leaving) and goes down, as ↓ does; on the last row it
 * saves and stays.
 */
export function moveInTable(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
  const from = e.target as HTMLElement;
  const inText = from instanceof HTMLInputElement && from.type === "text";
  const enter = e.key === "Enter" && inText;
  const key = enter ? "ArrowDown" : e.key;
  const back = key === "ArrowLeft" || key === "ArrowUp";
  const across = key === "ArrowLeft" || key === "ArrowRight";
  if (!across && key !== "ArrowUp" && key !== "ArrowDown") return;
  const cell = from.closest<HTMLTableCellElement>("th, td");
  const row = cell?.closest("tr");
  if (!cell || !row) return;

  if (across && inText && !leavesText(from, back)) return;
  // At the table's edge the focus stays put, and the page doesn't scroll away under it.
  e.preventDefault();

  let to: HTMLElement | undefined;
  if (across) {
    const controls = [...row.querySelectorAll<HTMLElement>(CONTROLS)];
    to = controls[controls.indexOf(from) + (back ? -1 : 1)];
  } else {
    // A cell can hold two (a day and its 📝): keep to the same one, or the first if there's one only.
    const nth = [...cell.querySelectorAll<HTMLElement>(CONTROLS)].indexOf(from);
    let next = back ? row.previousElementSibling : row.nextElementSibling;
    for (; next && !to; next = back ? next.previousElementSibling : next.nextElementSibling) {
      const controls = (next as HTMLTableRowElement).cells[cell.cellIndex]?.querySelectorAll<HTMLElement>(CONTROLS);
      to = controls?.[nth] ?? controls?.[0];
    }
  }
  if (!to && enter) {
    from.blur();
    to = from;
  }
  if (!to) return;
  to.focus();
  if (to instanceof HTMLInputElement && to.type === "text") to.select();
}

/** Whether ← (back) or → leaves a box: the caret is at that end of the text, or all of it is selected. */
function leavesText(box: HTMLInputElement, back: boolean): boolean {
  const { selectionStart: start, selectionEnd: end } = box;
  const length = box.value.length;
  if (start === 0 && end === length) return true;
  return start === end && start === (back ? 0 : length);
}
