import { useEffect, useRef } from 'react';

let youtubeApiPromise;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;

  youtubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const script = document.createElement('script');
    const timeout = window.setTimeout(() => reject(new Error('YouTube player API timed out')), 10000);
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReady === 'function') previousReady();
      window.clearTimeout(timeout);
      if (window.YT?.Player) resolve(window.YT);
      else reject(new Error('YouTube player API did not initialize'));
    };
    script.id = 'movieflix-youtube-iframe-api';
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error('YouTube player API could not be loaded'));
    };
    document.head.appendChild(script);
  }).catch((error) => {
    document.getElementById('movieflix-youtube-iframe-api')?.remove();
    youtubeApiPromise = null;
    throw error;
  });

  return youtubeApiPromise;
}

function YouTubePreviewPlayer({ videoKey, title, onUnavailable, onReady }) {
  const mountRef = useRef(null);
  const onUnavailableRef = useRef(onUnavailable);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    onUnavailableRef.current = onUnavailable;
    onReadyRef.current = onReady;
  }, [onUnavailable, onReady]);

  useEffect(() => {
    let cancelled = false;
    let player;

    loadYouTubeApi()
      .then((youtube) => {
        if (cancelled || !mountRef.current) return;
        player = new youtube.Player(mountRef.current, {
          width: '100%',
          height: '100%',
          videoId: videoKey,
          playerVars: {
            autoplay: 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              const iframe = event.target.getIframe();
              iframe.title = title;
              iframe.referrerPolicy = 'strict-origin-when-cross-origin';
              iframe.allow = 'accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
              iframe.setAttribute('allowfullscreen', '');
              onReadyRef.current?.();
            },
            onError: (event) => onUnavailableRef.current?.(event.data),
          },
        });
      })
      .catch(() => {
        if (!cancelled) onUnavailableRef.current?.('player_unavailable');
      });

    return () => {
      cancelled = true;
      player?.destroy();
    };
  }, [videoKey, title]);

  return <div className="youtube-preview-player" ref={mountRef} />;
}

export default YouTubePreviewPlayer;
