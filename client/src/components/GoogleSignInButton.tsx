import { useEffect, useRef, useState } from "react";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

interface GoogleIdentity {
  initialize(config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }): void;
  renderButton(parent: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

let scriptPromise: Promise<void> | null = null;

/** Loads Google's library once. It must come from Google: self-hosted copies are unsupported. */
function loadGoogleScript(): Promise<void> {
  if (window.google) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      scriptPromise = null; // Let the next visit to the page try again.
      reject(new Error("Google sign-in failed to load"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface Props {
  clientId: string;
  onCredential: (credential: string) => void;
}

export default function GoogleSignInButton({ clientId, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const latest = useRef(onCredential);
  latest.current = onCredential;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadGoogleScript()
      .then(() => {
        const google = window.google?.accounts.id;
        if (cancelled || !container.current) return;
        if (!google) throw new Error("Google sign-in did not initialize");
        google.initialize({
          client_id: clientId,
          callback: ({ credential }) => {
            // Google's window can outlive the button; a late answer must not start a second sign-in.
            if (credential && !cancelled) latest.current(credential);
          },
        });
        google.renderButton(container.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          // Google's maximum is 400px.
          width: Math.min(400, container.current.offsetWidth || 320),
        });
      })
      .catch((error) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (failed) {
    return (
      <p className="text-center text-sm text-gray-400">
        Google sign-in couldn't load. Use your email instead.
      </p>
    );
  }
  return <div ref={container} className="flex justify-center min-h-[44px]" />;
}
