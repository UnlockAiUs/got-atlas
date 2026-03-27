import type { ReactNode } from "react";

interface EntityChipProps {
  children?: ReactNode;
  className?: string;
  href?: string | null;
  onClick?: () => void;
  subtitle?: string | null;
  title: string;
}

export function EntityChip({ children, className, href, onClick, subtitle, title }: EntityChipProps) {
  const classes = ["character-chip", className].filter(Boolean).join(" ");

  if (href) {
    return (
      <a className={classes} href={href} rel="noreferrer" target="_blank" title={title}>
        <span>{title}</span>
        {subtitle ? <small>{subtitle}</small> : null}
        {children}
      </a>
    );
  }

  if (onClick) {
    return (
      <button className={classes} onClick={onClick} title={title} type="button">
        <span>{title}</span>
        {subtitle ? <small>{subtitle}</small> : null}
        {children}
      </button>
    );
  }

  return (
    <div className={classes} title={title}>
      <span>{title}</span>
      {subtitle ? <small>{subtitle}</small> : null}
      {children}
    </div>
  );
}
