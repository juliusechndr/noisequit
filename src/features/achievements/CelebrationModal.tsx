import { Modal } from '@/components/ui/Modal';
import { AchievementIcon } from '@/components/ui/icons';
import type { AchievementDef } from '@/lib/achievements';

interface CelebrationModalProps {
  badges: AchievementDef[];
  onClose: () => void;
}

export function CelebrationModal({ badges, onClose }: CelebrationModalProps) {
  if (badges.length === 0) return null;
  return (
    <Modal open onClose={onClose} title="You unlocked a badge!">
      <div className="flex flex-col gap-4">
        {badges.map((b) => (
          <div
            key={b.key}
            className="flex items-center gap-4 rounded-2xl border border-accent/30 bg-sage-50 dark:bg-sage-900/40 p-4"
          >
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent">
              <AchievementIcon icon={b.icon} className="w-8 h-8" />
            </span>
            <div>
              <div className="font-semibold text-fg">{b.title}</div>
              <div className="text-sm text-muted">{b.description}</div>
            </div>
          </div>
        ))}
        <button
          onClick={onClose}
          className="h-11 rounded-xl bg-accent text-on-accent font-medium hover:bg-accent-hover transition-colors"
        >
          Nice!
        </button>
      </div>
    </Modal>
  );
}
