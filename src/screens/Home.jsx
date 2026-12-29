import { Bot, ChevronDown, Droplet, Globe, Users } from 'lucide-react';
import Bottle from '../components/Bottle.jsx';
import Glass from '../components/Glass.jsx';
import StudioSurface from '../components/StudioSurface.jsx';
import { DEFAULT_CONFIG as c } from '../game/config.js';

const GROUND_Y = 300;

export default function Home({ onPlay, onFriend }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col items-center justify-center px-5 py-8 sm:py-12">
      <div className="flex w-full flex-col items-center text-center lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:text-left">
        {/* Hero Glass Photography Composition */}
        <div className="relative order-1 flex w-full max-w-[23rem] items-center justify-center sm:max-w-[27rem] lg:order-2 lg:max-w-[30rem]">
          <svg
            viewBox="46 58 328 286"
            className="w-full select-none drop-shadow-[0_24px_48px_rgba(0,0,0,0.55)]"
            aria-hidden="true"
          >
            <StudioSurface
              groundY={GROUND_Y}
              bottleX={148}
              glassX={272}
              bottleFill={0.5}
              glassFill={0.28}
              glassVariant="blue"
              x0={46}
              width={328}
            />
            <g transform={`translate(272 ${GROUND_Y - 122})`}>
              <Glass fill={0.28} variant="blue" />
            </g>
            <Bottle x={148} y={GROUND_Y - 212} angle={0} fill={0.5} />
          </svg>
        </div>

        {/* Wordmark & Actions */}
        <div className="order-2 mt-4 flex w-full max-w-sm flex-col items-center lg:order-1 lg:mt-0 lg:items-start">
          <div className="flex items-center gap-2.5 text-[#4FA8FF]/85">
            <Droplet size={16} strokeWidth={1.9} />
            <span className="h-px w-8 bg-gradient-to-r from-[#258CEB]/70 to-transparent" aria-hidden="true" />
          </div>

          <h1 className="mt-3 text-4xl font-light tracking-[0.26em] text-ink uppercase sm:text-5xl lg:text-[3.4rem]">
            Last Drop
          </h1>

          <p className="mt-3 max-w-[22rem] text-[0.9rem] leading-relaxed font-normal text-mist/85">
            Pour more than your opponent to take the round. Every drop you spend is gone.
          </p>

          <div className="mt-8 flex w-full flex-col gap-3">
            <button type="button" className="btn btn-main w-full" onClick={onFriend}>
              <Users size={17} strokeWidth={1.9} />
              <span>Play with Friend</span>
            </button>
            <button type="button" className="btn w-full" onClick={onPlay}>
              <Bot size={17} strokeWidth={1.8} />
              <span>Play vs Computer</span>
            </button>
            <button type="button" className="btn w-full" disabled>
              <Globe size={17} strokeWidth={1.8} />
              <span>Play Online (Coming Soon)</span>
            </button>
          </div>

          <details className="group mt-7 w-full text-left">
            <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 text-[0.74rem] font-medium tracking-[0.18em] text-mist/80 uppercase transition-colors hover:text-ink lg:justify-start">
              <span>How to Play</span>
              <ChevronDown
                size={14}
                className="transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <ol className="panel mt-3 list-decimal space-y-2 rounded-2xl py-4 pl-8 pr-5 text-[0.82rem] leading-relaxed text-mist">
              <li>Hold your bottle or the Hold to Pour button to pour. Release to stop; pour as many times as you like before submitting.</li>
              <li>Even a quick tap spills a small amount. Pouring stops automatically when the glass is full.</li>
              <li>Glasses are revealed together. The fuller one scores. Equal pours score nothing.</li>
              <li>First to {c.targetScore} rounds wins. Your bottle never refills. If both run dry, the higher score wins.</li>
            </ol>
          </details>
        </div>
      </div>
    </div>
  );
}
