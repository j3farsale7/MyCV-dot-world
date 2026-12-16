// src/components/SectionBuilder/PrimaryComponents/AddButton.tsx
'use client';
import type { ReactNode } from 'react';
import Button from '@/components/CoreComponents/Button';
import type { ButtonVariant } from '@/components/CoreComponents/Button';

type Props = {
  children: ReactNode;
  onClick: () => void;
  className?: string;
  icon?: ReactNode;
  variant?: ButtonVariant;
};

export default function AddButton({
  children,
  onClick,
  className,
  icon,
  variant = 'outline-subtle',
}: Props) {
  return (
    <Button
      type="button"
      variant={variant}
      icon={icon}
      className={className}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}