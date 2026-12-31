import { component$, useContext } from '@qwik.dev/core';
import { DiscordContext } from '~/routes/layout';

export default component$(({ class: className }: { class: string }) => {
  const discord = useContext(DiscordContext);
  const status = discord.value?.activities.find(
    (activity) => activity.type === 4
  );
  if (!status?.state || status.state.startsWith('♡')) return null;
  const emoji = status.emoji;

  return (
    <p class={className}>
      {emoji?.id ? (
        <span class="relative shrink-0">
          <img
            src={`https://cdn.discordapp.com/emojis/${emoji.id}`}
            class="opacity-20 motion-safe:animate-ping"
            alt={emoji.name}
            aria-hidden="true"
            width={20}
            height={20}
          />
          <img
            src={`https://cdn.discordapp.com/emojis/${emoji.id}`}
            class="absolute top-0"
            alt={emoji.name}
            width={20}
            height={20}
          />
        </span>
      ) : emoji?.name ? (
        <span>{emoji.name}</span>
      ) : null}
      {status.state}
    </p>
  );
});
