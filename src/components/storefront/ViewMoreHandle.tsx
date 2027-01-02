import React, { useRef } from 'react';
import { useTr } from '../../lang/ui';

const DRAG_PX = 24;

/**
 * "View more" handle on a product tile: a 3D downward arrow.
 * Click toggles the details. Drag the arrow down to open them, and up to close them.
 */
export default function ViewMoreHandle({ expanded, onChange }: { expanded: boolean; onChange: (open: boolean) => void }) {
  const tr = useTr();
  const startY = useRef<number | null>(null);
  const dragged = useRef(false);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    startY.current = event.clientY;
    dragged.current = false;
  };
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (startY.current !== null && Math.abs(event.clientY - startY.current) > 8) dragged.current = true;
  };
  const onPointerUp = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (startY.current === null) return;
    const distance = event.clientY - startY.current;
    startY.current = null;
    if (distance > DRAG_PX && !expanded) { dragged.current = true; onChange(true); }
    else if (distance < -DRAG_PX && expanded) { dragged.current = true; onChange(false); }
  };
  const onClick = () => {
    if (dragged.current) { dragged.current = false; return; }
    onChange(!expanded);
  };

  return (
    <button
      type="button"
      className={`mr-more-handle${expanded ? ' is-open' : ''}`}
      aria-expanded={expanded}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { startY.current = null; }}
    >
      <span className="mr-more-label">{expanded ? tr('View less') : tr('View more')}</span>
      <span className="mr-more-arrow" aria-hidden="true">
        <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" /></svg>
      </span>
    </button>
  );
}
