import { Play } from 'lucide-react';
import { useRef, useState } from 'react';
import introVideo from '../assets/intro-am.mp4';
import introPoster from '../assets/intro-poster.jpg';
import type { Language } from '../types/document';
import type { Translations } from '../lib/i18n';

interface IntroVideoProps {
  t: Translations;
  language: Language;
  onToggleLanguage: () => void;
  onContinue: () => void;
}

/** One-minute explainer. Nothing is downloaded until the user taps play, to spare mobile data. */
export function IntroVideo({ t, language, onToggleLanguage, onContinue }: IntroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  const play = () => {
    setFailed(false);
    setStarted(true);
    const video = videoRef.current;
    if (video?.error) video.load();
    // A rejected play() is either a load error (handled by onError) or leaves the native controls.
    video?.play().catch(() => {});
  };

  return (
    <section className="welcome-screen" id="intro-video" aria-labelledby="intro-video-title">
      <div className="welcome-top">
        <h1 id="intro-video-title" className="welcome-title" style={{ fontSize: '1.3rem' }}>
          {t.videoTitle}
        </h1>
        <button
          id="btn-video-lang"
          type="button"
          className="lang-toggle"
          onClick={onToggleLanguage}
        >
          {language === 'en' ? 'አማርኛ' : 'English'}
        </button>
      </div>

      <div className="intro-video-frame">
        <video
          ref={videoRef}
          src={introVideo}
          poster={introPoster}
          preload="none"
          playsInline
          controls={started}
          aria-label={t.videoTitle}
          onError={() => {
            setStarted(false);
            setFailed(true);
          }}
        />
        {!started && (
          <button
            id="btn-video-play"
            type="button"
            className="intro-video-play"
            onClick={play}
            aria-label={t.videoPlay}
          >
            <span>
              <Play size={34} fill="currentColor" />
            </span>
          </button>
        )}
      </div>

      <div className="welcome-actions">
        <p className="field-hint" style={{ textAlign: 'center' }} role="status">
          {failed ? t.videoFailed : t.videoHint}
        </p>
        <button
          id="btn-video-continue"
          type="button"
          className="btn btn-primary btn-full"
          onClick={onContinue}
        >
          {t.guideNext}
        </button>
      </div>
    </section>
  );
}
