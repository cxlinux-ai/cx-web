/**
 * Blog tag archives live at /blog/tag/:tag and match tags case-insensitively, so "DevOps" and
 * "devops" are the same page. Group them under one spelling (the most used one, then the first
 * alphabetically) so the sitemap, canonical URLs and internal links all agree.
 */
export interface TagGroup {
  tag: string;
  count: number;
}

/** A tag archive with fewer posts than this repeats the post's own page; keep it out of the sitemap. */
export const MIN_POSTS_FOR_SITEMAP_TAG = 2;

export function groupTags(tagLists: string[][]): TagGroup[] {
  const spellings = new Map<string, Map<string, number>>();
  const posts = new Map<string, number>();
  for (const tags of tagLists) {
    const seen = new Set<string>();
    for (const tag of tags) {
      const key = tag.toLowerCase();
      const forms = spellings.get(key) ?? new Map<string, number>();
      forms.set(tag, (forms.get(tag) ?? 0) + 1);
      spellings.set(key, forms);
      if (!seen.has(key)) {
        seen.add(key);
        posts.set(key, (posts.get(key) ?? 0) + 1);
      }
    }
  }
  return Array.from(spellings.entries())
    .map(([key, forms]) => ({
      tag: Array.from(forms.entries()).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0],
      count: posts.get(key) ?? 0,
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
