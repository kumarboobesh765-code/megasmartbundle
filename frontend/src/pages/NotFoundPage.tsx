import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { SeoHead } from '@/components/shared/SeoHead';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Card';

export function NotFoundPage() {
  return (
    <>
      <SeoHead title="Page Not Found" noIndex />
      <div className="container-page py-20">
        <EmptyState
          icon={<Compass className="h-8 w-8" />}
          title="404 — Page Not Found"
          description="The page you are looking for does not exist or may have moved."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/">Go Home</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/shop">Browse Catalog</Link>
              </Button>
            </div>
          }
        />
      </div>
    </>
  );
}
