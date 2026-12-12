'use client';

import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/shadcn/dialog';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** One line under the title, e.g. which dinner a rating is for. Also names the dialog for screen readers. */
  description?: string;
  children: ReactNode;
};

/**
 * The sheet around a dialog's form. Loaded on demand by LazyDialog, so Radix Dialog (focus trap, scroll lock,
 * portal) stays out of the first-load bundle of every page that merely shows a trigger.
 */
export function DialogShell({ open, onOpenChange, title, description, children }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
