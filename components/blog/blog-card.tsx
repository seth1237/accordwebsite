import Link from 'next/link'
import { blogCategoryHref, blogHref, isUsableBlogImage, type BlogPost } from '@/lib/blog-shared'

export function BlogCard({ post, featured = false }: { post: BlogPost; featured?: boolean }) {
  const photo = isUsableBlogImage(post.featuredImage)
  return (
    <article className={featured ? 'blog-card blog-card-featured' : 'blog-card'}>
      {photo ? (
        <Link href={blogHref(post.slug)} className="blog-card-image">
          <img src={post.featuredImage} alt={post.featuredImageAlt} width={1200} height={630} />
        </Link>
      ) : (
        <Link href={blogHref(post.slug)} className="blog-card-image blog-card-image-empty" aria-hidden="true" />
      )}
      <div className="blog-card-body">
        <Link href={blogCategoryHref(post.category)} className="blog-chip">{post.category}</Link>
        <h2><Link href={blogHref(post.slug)}>{post.title}</Link></h2>
        <p>{post.metaDescription}</p>
        <p className="blog-card-meta">{post.readingTime} min read · {post.publishedDate}</p>
        <Link href={blogHref(post.slug)} className="text-link">Read more</Link>
      </div>
    </article>
  )
}
