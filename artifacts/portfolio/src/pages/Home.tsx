import { useCallback, useEffect, useRef, useState } from "react";
import { useSectionTheme } from "../hooks/useSectionTheme";
import ErrorBoundary from "@/components/ErrorBoundary";
import Taskbar from "@/components/Taskbar";
import Hero from "@/scenes/Hero";
import BrickGame from "@/scenes/BrickGame";
import Karaoke from "@/scenes/Karaoke";
import Journey from "@/scenes/Journey";
import Printout from "@/scenes/Printout";
import ProjectDiscs from "@/scenes/ProjectDiscs";
import Wartel from "@/scenes/Wartel";
import ExamPaper from "@/scenes/ExamPaper";
import ChatRoom from "@/scenes/ChatRoom";
import MixTape from "@/scenes/MixTape";
import Shutdown from "@/scenes/Shutdown";
import OperatorMessage from "@/components/OperatorMessage";
import { recordVisit } from "@/lib/adminAuth";
import { leaveMusic } from "@/lib/music";
import { PortfolioScrollController } from "../hooks/usePortfolioScroll";
import { scrollToSection } from "../lib/scroll";
import IntroAnimation from "@/components/IntroAnimation";
import { LazyMotion, domAnimation } from "framer-motion";
import RoomStage from "@/room/RoomStage";
import { pickRoomTier } from "@/room/tier";
import { drawAhead } from "@/lib/pixel";

export default function Home() {
  useSectionTheme();
  const [introFinished, setIntroFinished] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [roomLive, setRoomLive] = useState(() => pickRoomTier() === "live");
  // Behind the glass of the 3D room's TV: only there is there a computer to use.
  const [inside, setInside] = useState(false), [arrived, setArrived] = useState(false);
  const cross = useCallback((now: boolean) => { setInside(now); if (now) setArrived(true); }, []);
  const dropRoom = useCallback(() => setRoomLive(false), []);
  const revealHero = useCallback(() => setHeroReady(true), []);
  const finishIntro = useCallback(() => { setHeroReady(true); setIntroFinished(true); }, []);

  const atDesk = introFinished && (!roomLive || arrived);
  useEffect(() => atDesk ? drawAhead() : undefined, [atDesk]);

  const visitFired = useRef(false);

  /* Record visitor to Supabase once per session */
  useEffect(() => {
    if (!visitFired.current) {
      visitFired.current = true;
      recordVisit();
    }
  }, []);
  useEffect(() => leaveMusic, []);

  return (
    <LazyMotion features={domAnimation}>
    <div className="portfolio-shell">
      <a className="skip-to-content" href="#main-content" onClick={(event) => { event.preventDefault(); scrollToSection("#main-content"); }}>Lewati ke isi</a>
      <PortfolioScrollController />
      <div id="smooth-wrapper">
        <div id="smooth-content">
      <main inert={!introFinished} id="main-content">
        <RoomStage live={roomLive} open={introFinished} onCross={cross} onGiveUp={dropRoom}>
          <Hero ready={heroReady && (!roomLive || arrived)} />
        </RoomStage>

        <BrickGame />
        <ProjectDiscs />
        <Karaoke />
        <Journey />
        <Printout />

        <Wartel />
        <ExamPaper />
        <ErrorBoundary fallback={<p className="px-6 py-8 text-center" role="status">Komentar belum bisa dimuat.</p>}>
          <ChatRoom />
        </ErrorBoundary>
        <MixTape />
      </main>
      <Shutdown />
        </div>
      </div>
      <Taskbar hidden={!introFinished || (roomLive && !inside)} />
      <OperatorMessage />
      {!introFinished && <IntroAnimation live={roomLive} onReveal={revealHero} onFinish={finishIntro} />}
    </div>
    </LazyMotion>
  );
}
