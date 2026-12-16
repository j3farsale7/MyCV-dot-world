import type { ReactNode } from 'react';
import { auth } from '@/auth';
import { getMongoDb } from '@/lib/mongodb';
import Navbar from './Navbar';
import { NavbarProvider } from '@/contexts/NavbarContext';
import styles from './AppShell.module.css';
import RouteProgressBar from '@/components/RouteProgressBar/RouteProgressBar';

type Props = {
  children: ReactNode;
};

export default async function AppShell({ children }: Props) {
  const session = await auth();
  const userEmail = session?.user?.email ?? null;

  // ── HEARTBEAT: Update lastActiveAt for every authenticated page load ──
  // Fire-and-forget: never blocks rendering, never crashes the page.
  if (session?.user?.id) {
    const userId = session.user.id;
    getMongoDb()
      .then((db) =>
        db
          .collection('passwordUsers')
          .updateOne(
            { id: userId },
            { $set: { lastActiveAt: new Date().toISOString() } }
          )
      )
      .catch(() => {
        // Silently ignore — heartbeat must never break the app
      });
  }

  return (
    <div className={styles.appShell}>
      <NavbarProvider>
        <Navbar userEmail={userEmail} />
        <RouteProgressBar />
        <div className={styles.content}>
          {children}
        </div>
      </NavbarProvider>
    </div>
  );
}