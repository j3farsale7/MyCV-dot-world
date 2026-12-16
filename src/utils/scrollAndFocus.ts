const focusableSelector = [
  'input:not([disabled])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  'button:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function escapeAttributeValue(value: string) {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function scrollAndFocus(focusId: string) {
  const selector = `[data-focus-id="${escapeAttributeValue(focusId)}"]`;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(selector);

      if (!target) {
        return;
      }

      target.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });

      const focusTarget =
        target.matches(focusableSelector)
          ? target
          : target.querySelector<HTMLElement>(focusableSelector);

      if (!focusTarget) {
        return;
      }

      requestAnimationFrame(() => {
        focusTarget.focus({ preventScroll: true });

        if (
          focusTarget instanceof HTMLInputElement ||
          focusTarget instanceof HTMLTextAreaElement
        ) {
          focusTarget.select();
        }
      });
    });
  });
}