interface ContentPlayerProps {
  content: {
    id: string;
    tipe: 'image' | 'video' | 'url' | 'text';
    payload_url: string;
    judul: string;
  };
}

/**
 * ContentPlayer — renders content fullscreen based on type.
 * - image: <img> fullscreen
 * - video: <video autoPlay loop muted>
 * - url: <iframe>
 * - text: styled fullscreen div
 */
export function ContentPlayer({ content }: ContentPlayerProps) {
  switch (content.tipe) {
    case 'image':
      return (
        <div className="content-player">
          <img
            src={content.payload_url}
            alt={content.judul}
            className="content-player-media"
          />
          <div className="content-player-title">{content.judul}</div>
        </div>
      );

    case 'video':
      return (
        <div className="content-player">
          <video
            src={content.payload_url}
            className="content-player-media"
            autoPlay
            loop
            muted
            playsInline
          />
          <div className="content-player-title">{content.judul}</div>
        </div>
      );

    case 'url':
      return (
        <div className="content-player">
          <iframe
            src={content.payload_url}
            className="content-player-iframe"
            title={content.judul}
            sandbox="allow-scripts allow-same-origin allow-popups"
          />
        </div>
      );

    case 'text':
      return (
        <div className="content-player content-player-text">
          <div className="content-player-text-content">
            {content.payload_url}
          </div>
          <div className="content-player-title">{content.judul}</div>
        </div>
      );

    default:
      return (
        <div className="content-player content-player-text">
          <div className="content-player-text-content">
            Unsupported content type
          </div>
        </div>
      );
  }
}
