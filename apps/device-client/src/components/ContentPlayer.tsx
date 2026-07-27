interface ContentPlayerProps {
  content: {
    id: string;
    tipe: 'image' | 'video' | 'text';
    payload_url: string;
    judul: string;
  };
  onEnded?: () => void;
}

/**
 * ContentPlayer — renders content fullscreen based on type.
 * - image: <img> fullscreen
 * - video: <video autoPlay muted> (triggers onEnded callback for playlist cycling)
 * - text: styled fullscreen div
 */
export function ContentPlayer({ content, onEnded }: ContentPlayerProps) {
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
            key={`${content.id}-${content.payload_url}`}
            src={content.payload_url}
            className="content-player-media"
            autoPlay
            muted
            playsInline
            onEnded={onEnded}
          />
          <div className="content-player-title">{content.judul}</div>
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
