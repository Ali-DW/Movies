import { Compass, House } from 'lucide-react';
import { LinkButton } from '../components/ui/Button';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-page flex min-h-[65vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-display text-[7rem] leading-none text-accent sm:text-[9rem]">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-fg">This scene was cut</h1>
      <p className="mt-2 max-w-md text-[15px] leading-relaxed text-fg-muted">
        The page you&apos;re looking for doesn&apos;t exist or has moved.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <LinkButton to="/" variant="primary">
          <House aria-hidden="true" className="size-4" /> Back home
        </LinkButton>
        <LinkButton to="/discover" variant="secondary">
          <Compass aria-hidden="true" className="size-4" /> Discover movies
        </LinkButton>
      </div>
    </div>
  );
}
