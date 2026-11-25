import { notFound } from 'next/navigation';
import { Blocks, PageHero } from '@/components/site/section';
import { getPage } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { pageMeta } from '@/lib/seo';

type Props = { params: Promise<{ slug: string[] }> };

// Privacy, Terms and any page staff add. Everything else falls through to the 404 page.
const slugOf = async (p: Props) => {
  const parts = (await p.params).slug;
  return parts.length === 1 && parts[0] !== 'home' ? decodeURIComponent(parts[0]) : '';
};

export async function generateMetadata(p: Props) {
  const slug = await slugOf(p);
  return slug ? pageMeta(slug) : {};
}

export default async function ContentPage(p: Props) {
  const slug = await slugOf(p);
  const page = slug ? await getPage(slug) : null;
  if (!page) notFound();
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} titleTa={page.titleTa} intro={page.intro} image={page.hero} />
      <div className="wrap space-y-16 py-16 sm:py-24">
        {page.body && <div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(page.body) }} />}
        <Blocks title={page.blocksTitle} blocks={page.blocks} />
      </div>
    </>
  );
}
