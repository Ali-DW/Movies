import { Link } from 'react-router';
import { buttonClasses } from './buttonClasses';

export function Button({ variant, size, iconOnly, className, type = 'button', ...props }) {
  return <button type={type} className={buttonClasses({ variant, size, iconOnly, className })} {...props} />;
}

export function LinkButton({ variant, size, iconOnly, className, ...props }) {
  return <Link className={buttonClasses({ variant, size, iconOnly, className })} {...props} />;
}

export function ExternalLinkButton({ variant, size, iconOnly, className, ...props }) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant, size, iconOnly, className })}
      {...props}
    />
  );
}
