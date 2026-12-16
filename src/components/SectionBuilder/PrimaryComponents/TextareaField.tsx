// src/components/SectionBuilder/PrimaryComponents/TextareaField.tsx
'use client';
import {
  useCallback,
  useLayoutEffect,
  useRef,
  type FocusEvent,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import styles from './PrimaryComponents.module.css';

type TextareaVariant = 'text' | 'heading';

type Props = Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'value' | 'onChange'
> & {
  // Allow undefined/null at runtime to handle missing JSON properties safely
  value: string | undefined | null;
  onChange: (value: string) => void;
  variant?: TextareaVariant;
  autoSelect?: boolean;
  autoResize?: boolean;
  wrapperClassName?: string;
  textareaClassName?: string;
};

function getVariantClassName(variant: TextareaVariant) {
  switch (variant) {
    case 'heading':
      return styles.headingInput;
    case 'text':
    default:
      return undefined;
  }
}

export default function TextareaField({
  value,
  onChange,
  variant = 'text',
  autoSelect = true,
  autoResize = true,
  wrapperClassName,
  textareaClassName,
  rows = 4,
  ...textareaProps
}: Props) {
  // Fallback to empty string if the JSON property was omitted
  const safeValue = value ?? '';
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    resizeTextarea();
  }, [resizeTextarea, safeValue]);

  function handleFocus(event: FocusEvent<HTMLTextAreaElement>) {
    textareaProps.onFocus?.(event);
    resizeTextarea();
    if (autoSelect) {
      event.currentTarget.select();
    }
  }

  return (
    <div className={cx(styles.primaryRoot, styles.fieldWrapper, wrapperClassName)}>
      <textarea
        {...textareaProps}
        ref={textareaRef}
        value={safeValue}
        rows={rows}
        className={cx(
          styles.textarea,
          autoResize && styles.autoResizeTextarea,
          getVariantClassName(variant),
          textareaClassName
        )}
        onFocus={handleFocus}
        onChange={(event) => {
          resizeTextarea();
          onChange(event.target.value);
        }}
      />
    </div>
  );
}