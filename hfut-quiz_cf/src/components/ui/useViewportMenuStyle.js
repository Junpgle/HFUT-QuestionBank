import { useLayoutEffect } from 'react';

const LEFT_STYLE = { left: 0, right: 'auto', '--menu-origin': 'top left' };
const RIGHT_STYLE = { left: 'auto', right: 0, '--menu-origin': 'top right' };

/**
 * Keeps a dropdown menu inside the viewport by flipping or clamping its horizontal position.
 */
export function useViewportMenuStyle({ open, rootRef, menuRef, preferredAlign = 'right', padding = 12 }) {
  useLayoutEffect(() => {
    if (!open) return undefined;

    const update = () => {
      const root = rootRef.current;
      const menu = menuRef.current;
      if (!root || !menu) return;

      const triggerRect = root.getBoundingClientRect();
      // Use offsetWidth so scale(0.96) opening animation does not skew width measurement.
      const menuWidth = menu.offsetWidth;
      const vw = window.innerWidth;
      if (!menuWidth || !vw) return;

      const leftFits = triggerRect.left >= padding && triggerRect.left + menuWidth <= vw - padding;
      const rightFits = triggerRect.right - menuWidth >= padding && triggerRect.right <= vw - padding;

      let nextLeft;
      let nextRight;
      let nextOrigin;

      if (preferredAlign === 'left') {
        if (leftFits) {
          nextLeft = '0px';
          nextRight = 'auto';
          nextOrigin = 'top left';
        } else if (rightFits) {
          nextLeft = 'auto';
          nextRight = '0px';
          nextOrigin = 'top right';
        } else {
          const clampedLeft = Math.max(padding, Math.min(triggerRect.left, vw - padding - menuWidth));
          nextLeft = `${Math.round(clampedLeft - triggerRect.left)}px`;
          nextRight = 'auto';
          nextOrigin = 'top left';
        }
      } else if (rightFits) {
        nextLeft = 'auto';
        nextRight = '0px';
        nextOrigin = 'top right';
      } else if (leftFits) {
        nextLeft = '0px';
        nextRight = 'auto';
        nextOrigin = 'top left';
      } else {
        const clampedLeft = Math.max(padding, Math.min(triggerRect.right - menuWidth, vw - padding - menuWidth));
        nextLeft = `${Math.round(clampedLeft - triggerRect.left)}px`;
        nextRight = 'auto';
        nextOrigin = 'top right';
      }

      menu.style.left = nextLeft;
      menu.style.right = nextRight;
      menu.style.setProperty('--menu-origin', nextOrigin);
    };

    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [open, preferredAlign, padding, rootRef, menuRef]);

  return preferredAlign === 'left' ? LEFT_STYLE : RIGHT_STYLE;
}
