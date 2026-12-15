import type { CSSProperties } from "react";
import type { Shot } from "../data/projects";

interface FrameProps {
  shot: Shot;
  className?: string;
  style?: CSSProperties;
  priority?: boolean;
  sizes?: string;
}

const Img = ({ shot, priority, sizes }: FrameProps) => (
  <img
    src={shot.src}
    alt={shot.alt}
    width={shot.w}
    height={shot.h}
    loading={priority ? "eager" : "lazy"}
    decoding="async"
    sizes={sizes}
    draggable={false}
  />
);

export function BrowserFrame(props: FrameProps) {
  const { shot, className = "", style } = props;
  return (
    <figure className={`frame frame-browser ${className}`} style={style}>
      <div className="frame-bar" aria-hidden="true">
        <span className="frame-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="frame-url">{shot.url ?? ""}</span>
      </div>
      <div className="frame-screen" style={{ aspectRatio: `${shot.w} / ${shot.h}` }}>
        <Img {...props} />
      </div>
      {shot.caption && <figcaption>{shot.caption}</figcaption>}
    </figure>
  );
}

export function PhoneFrame(props: FrameProps) {
  const { shot, className = "", style } = props;
  return (
    <figure className={`frame frame-phone ${className}`} style={style}>
      <div className="frame-phone-body">
        <span className="frame-island" aria-hidden="true" />
        <div className="frame-screen" style={{ aspectRatio: `${shot.w} / ${shot.h}` }}>
          <Img {...props} />
        </div>
      </div>
    </figure>
  );
}

export function TabletFrame(props: FrameProps) {
  const { shot, className = "", style } = props;
  return (
    <figure className={`frame frame-tablet ${className}`} style={style}>
      <div className="frame-tablet-body">
        <div className="frame-screen" style={{ aspectRatio: `${shot.w} / ${shot.h}` }}>
          <Img {...props} />
        </div>
      </div>
    </figure>
  );
}

export function DeviceFrame(props: FrameProps) {
  if (props.shot.device === "phone") return <PhoneFrame {...props} />;
  if (props.shot.device === "tablet") return <TabletFrame {...props} />;
  return <BrowserFrame {...props} />;
}
