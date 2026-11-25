import { notFound } from 'next/navigation';
import { Cover } from '@/components/site/cover';
import { PostCard } from '@/components/site/home-sections';
import { JsonLd } from '@/components/site/json-ld';
import { getPost, getPosts, getSettings, getT } from '@/lib/data';
import { cleanHtml } from '@/lib/sanitize';
import { abs, buildMeta, imgUrl } from '@/lib/seo';
import { formatDate } from '@/lib/utils';

type Props = { params: Promise<{ slug: string }> };
const slugOf = async (p: Props) => decodeURIComponent((await p.params).slug);

export async function generateMetadata(p: Props) {
  const x = await getPost(await slugOf(p));
  return x ? buildMeta({ title: x.title, path: `/news/${x.slug}`, metaTitle: x.metaTitle, metaDescription: x.metaDescription, ogImageId: x.ogImageId, image: x.cover, fallback: x.excerpt || x.body, type: 'article' }) : {};
}

export default async function PostPage(p: Props) {
  const post = await getPost(await slugOf(p));
  if (!post) notFound();
  const [t, s, all] = await Promise.all([getT(), getSettings(), getPosts(4)]);
  const more = all.filter((x) => x.id !== post.id).slice(0, 3);
  return (
    <article>
      <header className="wrap pt-40 pb-10 sm:pt-48">
        <p className="quiet mb-5"><time dateTime={new Date(post.publishedAt).toISOString()}>{formatDate(post.publishedAt)}</time>{post.author && `, ${post.author}`}</p>
        <h1 className="display max-w-[20ch] text-[clamp(2.5rem,6vw,6rem)]">{post.title}</h1>
        {post.excerpt && <p className="mt-6 max-w-2xl text-xl text-muted">{post.excerpt}</p>}
      </header>
      {post.cover && <div className="wrap"><Cover img={post.cover} label={post.title} ratio="aspect-21/9" sizes="(min-width: 1344px) 84rem, 100vw" priority /></div>}
      <div className="wrap py-14 sm:py-20"><div className="prose" dangerouslySetInnerHTML={{ __html: cleanHtml(post.body) }} /></div>
      {more.length > 0 && <section className="light section"><div className="wrap"><h2 className="display h-lg mb-10">{t('news.more')}</h2><ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <li key={x.id}><PostCard p={x} /></li>)}</ul></div></section>}
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt ?? undefined, image: imgUrl(post.cover), datePublished: new Date(post.publishedAt).toISOString(), dateModified: new Date(post.updatedAt).toISOString(), author: post.author ? { '@type': 'Person', name: post.author } : { '@id': abs('/#org') }, publisher: { '@type': 'Organization', name: s.general.siteName, '@id': abs('/#org') }, mainEntityOfPage: abs(`/news/${post.slug}`) }} />
    </article>
  );
}
