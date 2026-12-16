// src/components/SectionBuilder/PrimaryComponents/TextInputField.tsx
'use client';
import type {
  FocusEvent,
  InputHTMLAttributes,
} from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import styles from './PrimaryComponents.module.css';

type InputVariant = 'text' | 'heading' | 'title' | 'compact';

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
> & {
  // Allow undefined/null at runtime to handle missing JSON properties safely
  value: string | undefined | null;
  onChange: (value: string) => void;
  variant?: InputVariant;
  autoSelect?: boolean;
  autoWidth?: boolean;
  minWidthCh?: number;
  extraWidthCh?: number;
  wrapperClassName?: string;
  inputClassName?: string;
};

function getVariantClassName(variant: InputVariant) {
  switch (variant) {
    case 'heading':
      return styles.headingInput;
    case 'title':
      return styles.titleInput;
    case 'compact':
      return styles.compactInput;
    case 'text':
    default:
      return undefined;
  }
}

export default function TextInputField({
  value,
  onChange,
  variant = 'text',
  autoSelect = true,
  autoWidth = false,
  minWidthCh = 2,
  extraWidthCh = 3,
  wrapperClassName,
  inputClassName,
  placeholder,
  type = 'text',
  ...inputProps
}: Props) {
  // Fallback to empty string if the JSON property was omitted
  const safeValue = value ?? '';
  const placeholderLength = placeholder?.length ?? 0;
  
  const inputWidth = `${Math.max(
    safeValue.length + extraWidthCh,
    placeholderLength + extraWidthCh,
    minWidthCh
  )}ch`;
  
  const inputStyle = autoWidth ? { width: inputWidth } : undefined;

  function handleFocus(event: FocusEvent<HTMLInputElement>) {
    inputProps.onFocus?.(event);
    if (autoSelect) {
      event.currentTarget.select();
    }
  }

  return (
    <div className={cx(styles.primaryRoot, styles.fieldWrapper, wrapperClassName)}>
      <input
        {...inputProps}
        type={type}
        value={safeValue}
        placeholder={placeholder}
        style={inputStyle}
        className={cx(
          styles.input,
          autoWidth && styles.autoWidthInput,
          getVariantClassName(variant),
          inputClassName
        )}
        onFocus={handleFocus}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}