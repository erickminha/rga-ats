import { requireDemo } from '@/server/rh-demo';
import { Session } from './portal';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'RGA RH', robots: { index: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireDemo();
  return <Session>{children}</Session>;
}
