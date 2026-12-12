'use client';

import { type PointerEvent, type RefObject, useEffect, useRef } from 'react';

/** Pull further than this, or flick faster than FLICK_SPEED, and the sheet closes; otherwise it springs back. */
const DISMISS_DISTANCE = 96;
const FLICK_SPEED = 0.5; // px per ms
const SPRING_BACK = 'translate 220ms cubic-bezier(0.22, 1, 0.36, 1)';

type Drag = { pointerId: number; startY: number; startTime: number; distance: number };

/**
 * Drag-to-dismiss for the phone bottom sheet, from its grab handle. It moves the sheet with the CSS `translate`
 * property, which adds to the `transform` the exit animation uses, so a dismissed sheet slides on from where the
 * finger let go. Only the first pointer counts; a cancelled gesture, a lost capture or the window losing focus
 * springs the sheet back, and the next drag works as usual.
 */
export function useSheetDrag(sheet: RefObject<HTMLElement | null>, onDismiss: () => void) {
  const drag = useRef<Drag | null>(null);

  const springBack = () => {
    drag.current = null;
    const element = sheet.current;
    if (element) {
      element.style.transition = SPRING_BACK;
      element.style.translate = '';
    }
  };

  useEffect(() => {
    const onBlur = () => {
      if (drag.current) {
        springBack();
      }
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  });

  const isCurrent = (event: PointerEvent) => drag.current?.pointerId === event.pointerId;

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      // The centred dialog on larger screens has no handle to pull.
      if (drag.current || event.button !== 0 || !window.matchMedia('(max-width: 639.98px)').matches) {
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { pointerId: event.pointerId, startY: event.clientY, startTime: event.timeStamp, distance: 0 };
      if (sheet.current) {
        sheet.current.style.transition = 'none';
      }
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (!drag.current || !isCurrent(event)) {
        return;
      }
      drag.current.distance = Math.max(0, event.clientY - drag.current.startY);
      if (sheet.current) {
        sheet.current.style.translate = `0 ${drag.current.distance}px`;
      }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (!drag.current || !isCurrent(event)) {
        return;
      }
      const { distance, startTime } = drag.current;
      const speed = distance / Math.max(1, event.timeStamp - startTime);
      if (distance > DISMISS_DISTANCE || (distance > 24 && speed > FLICK_SPEED)) {
        drag.current = null;
        onDismiss();
      } else {
        springBack();
      }
    },
    onPointerCancel(event: PointerEvent<HTMLElement>) {
      if (isCurrent(event)) {
        springBack();
      }
    },
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (isCurrent(event)) {
        springBack();
      }
    },
  };
}
