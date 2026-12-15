import { Link } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className=" grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <div className="mb-8 flex justify-center"><Logo /></div>
        <p className="num text-7xl font-bold text-accent-ink">404</p>
        <h1 className="mt-3 font-display text-2xl font-semibold">This page skipped leg day</h1>
        <p className="mt-2 text-fg-muted">The page you're looking for doesn't exist.</p>
        <Link to="/" className="mt-6 inline-block"><Button>Back to FitTrack</Button></Link>
      </div>
    </div>
  );
}
