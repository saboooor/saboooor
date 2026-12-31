import { component$, useContext } from '@qwik.dev/core';
import CustomStatus from '~/components/Activity/CustomStatus';
import { DocumentHead } from '@qwik.dev/router';
import ChevronDown from 'lucide-icons-qwik/icons/ChevronDown';
import FileText from 'lucide-icons-qwik/icons/FileText';
import WaveGreeting from '~/components/WaveGreeting';
import MapPin from 'lucide-icons-qwik/icons/MapPin';
import ActivityCard from '~/components/Activity/ActivityCard';
import Socials from '~/components/Socials';
import Projects from '~/components/Projects/ProjectsSection';
import Technologies from '~/components/Technologies/TechnologiesSection';
import Credentials from '~/components/Credentials/CredentialsSection';
import SabCutout from '~/components/images/sab-cutout.png?jsx';
import { DiscordContext } from './layout';
import Banner from '~/components/Banner';

export default component$(() => {
  const discord = useContext(DiscordContext);

  return (
    <>
      <section class="relative mx-auto flex min-h-svh max-w-7xl flex-col items-center justify-center px-4 md:flex-row lg:gap-32">
        <div
          class="relative z-10 w-1/2 drop-shadow-2xl md:z-0 md:w-full md:flex-1"
          style={{
            '--lum-border-radius': '6rem',
            '--lum-border-superellipse': '2',
          }}
        >
          <SabCutout class="shadow-outline rounded-lum-6 p-5" />
          <SabCutout class="rounded-lum-6 absolute top-0 -z-1 p-5 blur-md md:top-12 md:opacity-50 md:blur-3xl" />
        </div>

        <div class="flex flex-col gap-4 md:flex-1">
          <div class="lum-card lum-grad-bg-violet-950/10 hover:lum-bg-violet-900/10 relative pt-24 transition-all duration-300 md:p-12 md:pt-48">
            <Banner
              width={1280}
              height={720}
              alt="Saboor's banner"
              class="rounded-lum-t absolute top-0 left-0 -z-1 mb-4 max-h-128 rounded-b-none mask-b-from-60% object-cover opacity-50"
            />

            <WaveGreeting>
              <CustomStatus class="text-lum-text-secondary animate-in fade-in slide-in-from-top-5 flex items-center gap-2 font-semibold duration-950 text-shadow-black/50 text-shadow-lg" />

              <div class="flex">
                <a
                  href="https://maps.app.goo.gl/mYwF9KAjWi7oEUA86"
                  target="_blank"
                  data-umami-event="location"
                  class="lum-btn lum-bg-gray-900/50 lum-btn-p-1 -ml-2 flex items-center gap-2 text-gray-400 backdrop-blur-xs"
                >
                  <MapPin size={20} />
                  Ajax, ON. Canada
                </a>
              </div>

              <p class="animate-in slide-in-from-top-5 duration-1250 md:text-lg">
                <b class="animate-in fade-in duration-1250">
                  I'm a self-taught full-stack software developer
                </b>
                <br />
                <span class="text-lum-text-secondary animate-in fade-in duration-1400">
                  I have always loved technology, problem-solving, creativity,
                  and design. I thrive in creative, collaborative environments
                  and love to experiment and test new things out.
                </span>
                <br />
                <span class="text-lum-text-secondary/50 animate-in fade-in duration-1550">
                  Also a Culinary Arts graduate from NAIT.
                </span>
              </p>
            </WaveGreeting>

            <hr class="border-lum-border/10 my-2" />

            <div class="flex flex-wrap justify-evenly">
              <Socials class="rounded-lum-6" idPrefix="maincard" />
              <a
                href="https://drive.proton.me/urls/6MRBRAEMD0#PLKDoX2KJnOk"
                target="_blank"
                title="Resume"
                class={{
                  'lum-btn lum-grad-bg-lum-accent hover:lum-bg-lum-accent/50 rounded-lum-6 border-lum-accent/20 hover:border-lum-accent text-sm font-bold': true,
                }}
                data-umami-event="resume"
              >
                <FileText size={20} />
                Resume
              </a>
            </div>
          </div>
          <div class="flex flex-row flex-wrap justify-evenly gap-2">
            {discord.value?.activities.map((activity) => {
              if (activity.type === 4) return;
              return <ActivityCard key={activity.id} activity={activity} />;
            })}
          </div>
          <div class="mt-6 hidden w-full animate-bounce justify-center md:flex">
            <a href="#projects" class="lum-btn lum-bg-transparent">
              <ChevronDown /> My Projects
            </a>
          </div>
        </div>
      </section>
      <Projects />
      <Technologies />
      <Credentials />
    </>
  );
});

export const head: DocumentHead = {
  title: "Hi, I'm Saboor. (aka sab)",
  meta: [
    {
      name: 'description',
      content:
        "I'm a self-taught full-stack software developer, I have always loved technology, problem-solving, creativity, and design. Also a Culinary Arts graduate from NAIT, cooking diverse cuisines and thriving in creative, collaborative environments. I like to experiment with stuff.",
    },
    {
      name: 'og:description',
      content:
        "I'm a self-taught full-stack software developer, I have always loved technology, problem-solving, creativity, and design. Also a Culinary Arts graduate from NAIT, cooking diverse cuisines and thriving in creative, collaborative environments. I like to experiment with stuff.",
    },
    {
      name: 'og:image',
      content: 'https://avatars.githubusercontent.com/u/42164502',
    },
  ],
};
