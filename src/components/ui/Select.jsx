import { useEffect, useId, useRef, useState } from "react";
import { FiCheck, FiChevronDown } from "react-icons/fi";

// Styled dropdown used instead of the native <select> (which looks different
// and dated on Windows). Same idea as a select: one value from a list.
//
//   <Select value={v} onChange={setV} options={[{ value: "a", label: "A" }]} />
//
// onChange receives the VALUE (not an event). Keyboard: ↑/↓, Home/End,
// Enter/Space to pick, Esc/Tab to close, type a letter to jump.
export default function Select({
  value,
  onChange,
  options = [],
  placeholder = "Select",
  id,
  size = "md",
  invalid = false,
  disabled = false,
  onBlur,
  className = "",
  menuClassName = "",
  "aria-label": ariaLabel,
}) {
  const autoId = useId();
  const listId = `${id || autoId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef(null);
  const btnRef = useRef(null);
  const listRef = useRef(null);

  const selectedIndex = options.findIndex((o) => String(o.value) === String(value ?? ""));
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;
  const showPlaceholder = !selected || (selected.value === "" && !selected.label);

  const close = (refocus = false) => {
    setOpen(false);
    setActive(-1);
    if (refocus) btnRef.current?.focus();
    onBlur?.();
  };

  const openMenu = () => {
    if (disabled) return;
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setDropUp(window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
    setActive(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const pick = (i) => {
    const o = options[i];
    if (!o || o.disabled) return;
    if (String(o.value) !== String(value ?? "")) onChange?.(o.value);
    close(true);
  };

  // Click outside closes.
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) close(); };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the highlighted option in view.
  useEffect(() => {
    if (!open || active < 0) return;
    listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const move = (from, step) => {
    if (!options.length) return -1;
    let i = from;
    for (let n = 0; n < options.length; n++) {
      i = (i + step + options.length) % options.length;
      if (!options[i].disabled) return i;
    }
    return from;
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) { e.preventDefault(); openMenu(); }
      return;
    }
    switch (e.key) {
      case "ArrowDown": e.preventDefault(); setActive((a) => move(a, 1)); break;
      case "ArrowUp": e.preventDefault(); setActive((a) => move(a, -1)); break;
      case "Home": e.preventDefault(); setActive(move(-1, 1)); break;
      case "End": e.preventDefault(); setActive(move(options.length, -1)); break;
      case "Enter":
      case " ": e.preventDefault(); pick(active); break;
      case "Escape": e.preventDefault(); close(true); break;
      case "Tab": close(); break;
      default:
        if (e.key.length === 1) {
          const k = e.key.toLowerCase();
          const start = active < 0 ? 0 : active + 1;
          for (let n = 0; n < options.length; n++) {
            const i = (start + n) % options.length;
            if (String(options[i].label).toLowerCase().startsWith(k) && !options[i].disabled) { setActive(i); break; }
          }
        }
    }
  };

  const pad = size === "sm" ? "px-3 py-2 text-sm" : "px-3.5 py-2.5";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={btnRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onKeyDown}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border bg-surface text-left transition
          focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
          ${pad}
          ${invalid ? "border-red-500" : open ? "border-primary ring-2 ring-primary/20" : "border-line hover:border-primary/40"}
          ${disabled ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
      >
        <span className={`truncate ${showPlaceholder ? "text-ink-muted" : "text-ink font-medium"}`}>
          {showPlaceholder ? placeholder : selected.label}
        </span>
        <FiChevronDown className={`shrink-0 text-ink-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          className={`absolute z-50 left-0 min-w-full w-max max-w-[min(90vw,360px)] max-h-64 overflow-auto
            rounded-xl border border-line bg-surface p-1 shadow-lg
            ${dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"} ${menuClassName}`}
        >
          {options.map((o, i) => {
            const isSel = i === selectedIndex;
            return (
              <li
                key={`${o.value}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={isSel}
                aria-disabled={o.disabled || undefined}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
                className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm
                  ${o.disabled ? "text-ink-muted opacity-60 cursor-not-allowed" : "cursor-pointer"}
                  ${i === active ? "bg-primary-soft" : ""}
                  ${isSel ? "text-primary font-semibold" : "text-ink"}`}
              >
                <span className="truncate">{o.label}</span>
                {isSel && <FiCheck className="shrink-0 text-primary" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
