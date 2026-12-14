import Link from 'next/link';
import { notFound } from 'next/navigation';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '../globals.css';
import { currentStaff } from '@/lib/auth';
import { signOutAction } from './actions';
import { FederationFlags } from '@/components/FederationFlags';

export const metadata = { title: 'Snooker World admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // The admin portal is switched off: tournaments are published straight from their sources.
  // Set ADMIN_ENABLED=1 in .env.local to bring it back.
  if (process.env.ADMIN_ENABLED !== '1') notFound();
  const staff = await currentStaff();
  return (
    <html lang="en" data-theme="dark">
      <body>
        <a className="skip" href="#main">Skip to main content</a>
        <header className="chrome">
          <div className="wrap">
            <div className="navbar">
              <div className="topbar">
                <Link className="brand" href="/admin"><span className="logo" aria-hidden="true" />Snooker World <small>Admin</small></Link>
                <FederationFlags lang="en" label="Show news from" allLabel="All" />
              </div>
              {staff && (
                <nav aria-label="Admin" className="admin-nav topbar" style={{ borderTop: '1px solid var(--border)' }}>
                  <Link className="ctrl" href="/admin/review">Review queue</Link>
                  <Link className="ctrl" href="/admin/sources">Sources</Link>
                  <Link className="ctrl" href="/admin/social">Social posts</Link>
                  <Link className="ctrl" href="/admin/audit">Audit log</Link>
                  <Link className="ctrl" href="/admin/settings">Settings</Link>
                  <Link className="ctrl" href="/hi/registration" target="_blank">View site ↗</Link>
                  <form action={signOutAction} style={{ marginLeft: 'auto' }}><button className="ctrl" type="submit">Sign out ({staff.display_name})</button></form>
                </nav>
              )}
            </div>
          </div>
        </header>
        <main id="main" className="wrap" tabIndex={-1}>{children}</main>
      </body>
    </html>
  );
}
