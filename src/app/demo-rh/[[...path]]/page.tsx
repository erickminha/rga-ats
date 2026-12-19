import { notFound, redirect } from 'next/navigation';
import { requireDemo } from '@/server/rh-demo';
import { Portal } from '../portal';

export default async function Page({ params }: { params: Promise<{ path?: string[] }> }) {
  await requireDemo();
  const route = (await params).path?.join('/');
  if (!route) redirect('/demo-rh/empresa');
  if (route !== 'empresa' && route !== 'empresa/vagas' && route !== 'colaborador') notFound();
  return <Portal route={route} />;
}
