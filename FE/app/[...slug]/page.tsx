import { ModulePage } from '@/components/module-page'

export default async function Page({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  return <ModulePage slug={slug.join('/')} />
}
