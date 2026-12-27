import { component$, type QRL, useSignal } from '@qwik.dev/core';
import { Link } from '@qwik.dev/router';
import { DropdownButton } from '@luminescent/ui-qwik';
import type { MenuItem } from '.';

interface MenuProps {
  items: MenuItem[];
  pathname: string;
  onClick$?: QRL<() => void>;
  nested?: boolean;
}

export const MenuItems = component$(
  ({ items, pathname, onClick$, nested }: MenuProps) => (
    <div
      class={{
        'flex min-w-0 flex-col gap-1': true,
        'ml-1 border-l border-gray-200/20 pl-3': nested,
      }}
    >
      {items.map((item) => (
        <MenuEntry
          key={item.path}
          item={item}
          pathname={pathname}
          onClick$={onClick$}
          nested={nested}
        />
      ))}
    </div>
  )
);

const MenuEntry = component$(
  ({
    item,
    pathname,
    onClick$,
    nested,
  }: Omit<MenuProps, 'items'> & { item: MenuItem }) => {
    const current = item.href === pathname;
    const active = current || (!!item.items && pathname.startsWith(item.path));
    const open = useSignal(active);
    const classes = {
      'lum-btn lum-bg-transparent w-full min-w-0 justify-start text-left wrap-break-word whitespace-normal': true,
      'lum-btn-p-1 rounded-lum-1 text-sm': nested,
      'text-lum-accent!': active,
    };

    return item.items ? (
      <div>
        <DropdownButton
          class={classes}
          opened={open.value}
          onClick$={() => {
            open.value = !open.value;
          }}
        >
          {item.text}
        </DropdownButton>
        {open.value && (
          <>
            {item.href && (
              <Link
                href={item.href}
                onClick$={onClick$}
                class="lum-btn lum-bg-transparent text-sm"
                aria-current={current ? 'page' : undefined}
              >
                Overview
              </Link>
            )}
            <MenuItems
              items={item.items}
              pathname={pathname}
              onClick$={onClick$}
              nested
            />
          </>
        )}
      </div>
    ) : (
      <Link
        href={item.href}
        class={classes}
        onClick$={onClick$}
        aria-current={current ? 'page' : undefined}
      >
        <span class="min-w-0 flex-1">{item.text}</span>
        {current && (
          <span class="bg-lum-accent m-1 h-2 w-2 shrink-0 rounded-full" />
        )}
      </Link>
    );
  }
);
