import { verifyDemoSession } from "@/lib/demo-session";
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';

// Force dynamic rendering so the cookie is always re-evaluated on every request.
// Without this, Next.js may cache the layout and not detect a freshly-set cookie.
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const isAdmin = verifyDemoSession(cookieStore);

  if (!isAdmin) {
    redirect('/admin');
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        background: 'transparent',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <AdminNav />
      <main
        style={{
          flex: 1,
          padding: '2rem',
          maxWidth: '100%',
          background: 'transparent',
          overflowY: 'auto',
        }}
      >
        {children}
      </main>
    </div>
  );
}
