import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { readCookieConsent, writeCookieConsent } from '@/lib/cookieConsent';
import { shouldIndexPath } from '@/lib/publicSiteSeo';

/** Bottom banner: analytics cookies only after explicit accept. Public site only. */
export default function CookieConsentBanner() {
  const { pathname } = useLocation();
  const stayOnOffer = pathname === '/offer' || pathname === '/gads';
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(!readCookieConsent());
  }, []);

  if (!visible || !shouldIndexPath(pathname)) return null;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-[90] border-t bg-background px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4 sm:pt-4"
      role="dialog"
      aria-label="Cookie and analytics consent"
    >
      <div className="mx-auto w-full max-w-4xl flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <p className="text-sm text-muted-foreground leading-snug text-center sm:text-left">
          We use essential cookies to run this site. Optional analytics (Google Analytics) help us
          improve the website — only if you accept.{' '}
          {stayOnOffer ? (
            <>Cookie and privacy details are in the page footer.</>
          ) : (
            <>
              <Link to="/cookie-policy" className="text-primary underline underline-offset-2">
                Cookie Policy
              </Link>
              {' · '}
              <Link to="/privacy-policy" className="text-primary underline underline-offset-2">
                Privacy Policy
              </Link>
            </>
          )}
        </p>
        <div className="flex w-full max-w-sm justify-center gap-2 sm:max-w-none sm:w-auto sm:shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-w-[9.5rem]"
            onClick={() => {
              writeCookieConsent('rejected');
              setVisible(false);
            }}
          >
            Reject analytics
          </Button>
          <Button
            type="button"
            size="sm"
            className="min-w-[9.5rem]"
            onClick={() => {
              writeCookieConsent('accepted');
              setVisible(false);
            }}
          >
            Accept analytics
          </Button>
        </div>
      </div>
    </div>
  );
}
