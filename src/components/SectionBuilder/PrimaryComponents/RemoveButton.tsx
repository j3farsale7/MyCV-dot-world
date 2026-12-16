// src/components/SectionBuilder/PrimaryComponents/RemoveButton.tsx
'use client';
import { Trash2, Minus } from 'lucide-react';
import Button from '@/components/CoreComponents/Button';

type RemoveButtonIcon = 'trash' | 'minus';

type Props = {
  onClick: () => void;
  ariaLabel: string;
  icon?: RemoveButtonIcon;
  className?: string;
};

export default function RemoveButton({
  onClick,
  ariaLabel,
  icon = 'trash',
  className,
}: Props) {
  const IconComponent = icon === 'minus' ? Minus : Trash2;
  const isMinus = icon === 'minus';

  return (
    <Button
      type="button"
      variant={isMinus ? 'outline-subtle' : 'outline-danger'}
      size="icon"
      shakeOnHover={!isMinus}
      className={`${className ?? ''} ${isMinus ? 'minusRemoveButton' : ''}`}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      <IconComponent size={16} strokeWidth={2} />
    </Button>
  );
}