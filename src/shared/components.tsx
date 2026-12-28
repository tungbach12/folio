import type { ComponentChildren } from 'preact';
import styles from './components.module.css';

interface ToggleSwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

export function ToggleSwitch({ id, checked, onChange, disabled, label }: ToggleSwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      data-checked={checked ? 'true' : 'false'}
      class={styles.switchRoot}
      onClick={() => onChange(!checked)}
    >
      <span class={styles.switchThumb} />
    </button>
  );
}

interface ButtonProps {
  id?: string;
  type?: 'button' | 'submit';
  variant?: 'default' | 'primary' | 'ghost';
  size?: 'default' | 'small';
  disabled?: boolean;
  onClick?: () => void;
  class?: string;
  children: ComponentChildren;
}

export function Button({
  id,
  type = 'button',
  variant = 'default',
  size = 'default',
  disabled,
  onClick,
  class: extraClass,
  children,
}: ButtonProps) {
  const classes = [
    styles.button,
    variant === 'primary' ? styles.buttonPrimary : '',
    variant === 'ghost' ? styles.buttonGhost : '',
    size === 'small' ? styles.buttonSmall : '',
    extraClass ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button id={id} type={type} disabled={disabled} class={classes} onClick={onClick}>
      {children}
    </button>
  );
}

interface StatusBadgeProps {
  tone?: 'neutral' | 'ok' | 'warn' | 'error' | 'accent';
  dot?: boolean;
  children: ComponentChildren;
}

export function StatusBadge({ tone = 'neutral', dot = false, children }: StatusBadgeProps) {
  const toneClass =
    tone === 'ok'
      ? styles.badgeOk
      : tone === 'warn'
        ? styles.badgeWarn
        : tone === 'error'
          ? styles.badgeError
          : tone === 'accent'
            ? styles.badgeAccent
            : styles.badgeNeutral;

  return (
    <span class={`${styles.badge} ${toneClass}`}>
      {dot && <span class={styles.dot} aria-hidden="true" />}
      {children}
    </span>
  );
}

export { styles as uiStyles };
