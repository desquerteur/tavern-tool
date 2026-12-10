// Renders a stored character portrait or profile avatar inside an existing circle, else the fallback
// (initial / class icon). Storage and caching: src/lib/images.ts.
import type { ReactNode } from "react";
import { useAvatar, usePortrait } from "../lib/images";

export function PortraitImage({ uid, charId, rev, children }: {
  uid?: string | null; charId?: string | null; rev?: number | null; children?: ReactNode;
}) {
  const url = usePortrait(uid, charId, rev);
  return url ? <img className="portrait-img" src={url} alt="" /> : <>{children}</>;
}

/** The user's own avatar, else the Google photo, else the fallback. */
export function AvatarImage({ uid, photoURL, children }: { uid?: string | null; photoURL?: string | null; children?: ReactNode }) {
  const url = useAvatar(uid);
  if (url) return <img className="portrait-img" src={url} alt="" />;
  if (photoURL) return <img className="portrait-img" src={photoURL} alt="" referrerPolicy="no-referrer" />;
  return <>{children}</>;
}
