import type { MarkdownItems } from '~/routes/docs/layout';

export type SidebarState = false | 'keyboard' | 'pointer';

export function toggleSidebar(
  state: SidebarState,
  clickCount: number
): SidebarState {
  if (state) return false;
  // Keyboard and assistive activations have no pointer clicks. Focus styling
  // can still reflect a previous keyboard interaction on the same button.
  return clickCount === 0 ? 'keyboard' : 'pointer';
}

export type MenuItem = {
  text: string;
  path: string;
  href?: string;
  items?: MenuItem[];
};

const label = (part: string) =>
  part
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export function buildMenu(pages: MarkdownItems): MenuItem[] {
  const root: MenuItem[] = [];
  for (const [path, page] of Object.entries(pages)) {
    const parts = path.split('/').filter(Boolean).slice(1);
    if (!parts.length) {
      root.push({ text: page.title, path, href: path });
      continue;
    }

    let items = root;
    let prefix = '/docs/';
    for (const [index, part] of parts.entries()) {
      prefix += part + '/';
      let item = items.find((entry) => entry.path === prefix);
      if (!item) {
        // Some sections are only folders. They can expand but have no link.
        const landing = pages[prefix];
        item = {
          text: landing?.title || label(part),
          path: prefix,
          href: landing ? prefix : undefined,
        };
        items.push(item);
      }
      if (index < parts.length - 1) items = item.items ??= [];
    }
  }

  const sort = (items: MenuItem[]) => {
    items.sort(
      (a, b) =>
        priority(a.path) - priority(b.path) || a.text.localeCompare(b.text)
    );
    for (const item of items) if (item.items) sort(item.items);
  };
  sort(root);
  return root;
}

const priority = (path: string) => (path === '/docs/' ? 0 : 1);

export function searchGuides(pages: MarkdownItems, query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return Object.entries(pages)
    .filter(([path, page]) => {
      const text = [
        page.title,
        page.description,
        page.keywords,
        path,
        path.replace(/[-_]/g, ' '),
      ]
        .join(' ')
        .toLowerCase();
      return terms.every((term) => text.includes(term));
    })
    .sort(([, a], [, b]) => a.title.localeCompare(b.title));
}
