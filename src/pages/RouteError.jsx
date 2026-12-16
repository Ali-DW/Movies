import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { CircleAlert, House, RefreshCw } from 'lucide-react';
import { buttonClasses } from '../components/ui/buttonClasses';

function describe(error) {
  if (isRouteErrorResponse(error)) {
    return error.status === 404
      ? { title: 'Page not found', message: 'That page doesn’t exist.' }
      : { title: `Error ${error.status}`, message: error.statusText || 'Something went wrong.' };
  }
  const message = String(error?.message || '');
  // After a new deploy, old code chunks disappear; a reload picks up the new version.
  if (/dynamically imported module|Importing a module script failed|error loading dynamically/i.test(message)) {
    return { title: 'A new version is available', message: 'Reload the page to get the latest version of YML.', reload: true };
  }
  return { title: 'Something went wrong', message: 'An unexpected error stopped this page from loading.', reload: true };
}

export function RouteError() {
  const error = useRouteError();
  const { title, message, reload } = describe(error);
  if (import.meta.env.DEV) console.error(error);

  return (
    <div role="alert" className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-6 py-20 text-center">
      <div className="mb-5 grid size-16 place-items-center rounded-2xl bg-danger/10 text-danger ring-1 ring-inset ring-danger/20">
        <CircleAlert aria-hidden="true" className="size-7" />
      </div>
      <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-fg-muted">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {reload && (
          <button type="button" onClick={() => window.location.reload()} className={buttonClasses({ variant: 'primary' })}>
            <RefreshCw aria-hidden="true" className="size-4" /> Reload
          </button>
        )}
        {/* A plain link: the router may be in a broken state. */}
        <Link to="/" reloadDocument className={buttonClasses({ variant: 'secondary' })}>
          <House aria-hidden="true" className="size-4" /> Go home
        </Link>
      </div>
    </div>
  );
}
