import type { BlogPost } from '@/lib/blog-shared'

export function AuthorBox({ post }: { post: BlogPost }) {
  return (
    <div className="blog-author">
      <p>
        <strong>{post.authorName}</strong>
        <span> · {post.authorRole}</span>
      </p>
      <p>Last updated {post.updatedDate}. Accord Medical Supplies Ltd is a Kenyan hospital equipment supplier — not Accord Healthcare.</p>
    </div>
  )
}
