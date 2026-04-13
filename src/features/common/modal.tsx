import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  className?: string;
  children?: ReactNode;
}

export function Modal({ open, onClose, title, description, children, footer, className }: ModalProps) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-[#08111f]/60 px-4 py-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={cn('w-full max-w-xl rounded-[2rem] bg-surface-container-lowest p-6 shadow-2xl shadow-[#08111f]/20', className)}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', damping: 25, stiffness: 240 }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="font-headline text-xl font-extrabold text-on-surface">{title}</h3>
                {description ? <p className="mt-1 text-sm text-on-surface-variant">{description}</p> : null}
              </div>
              <button
                type="button"
                className="rounded-full bg-surface-container p-2 text-on-surface-variant transition hover:bg-surface-container-high"
                onClick={onClose}
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[70vh] overflow-y-auto pr-1 custom-scrollbar">
              <div className="space-y-4">{children}</div>
            </div>
            {footer ? <div className="mt-6 border-t border-outline/10 pt-4">{footer}</div> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
