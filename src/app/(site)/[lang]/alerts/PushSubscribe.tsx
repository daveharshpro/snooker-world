'use client';

import { useState } from 'react';

function b64ToBytes(b64: string) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function PushSubscribe({ lang, tournamentId, vapidKey, labels }: {
  lang: string; tournamentId: string | null; vapidKey: string; labels: { button: string; ok: string; error: string };
}) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'error'>('idle');
  async function go() {
    setState('busy');
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') throw new Error('denied');
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(vapidKey) });
      const res = await fetch('/api/alerts/push', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), lang, tournamentId }),
      });
      setState(res.ok ? 'ok' : 'error');
    } catch {
      setState('error');
    }
  }
  return (
    <div>
      <button type="button" className="btn btn-primary" onClick={go} disabled={state === 'busy' || state === 'ok'}>{labels.button}</button>
      <p role="status">{state === 'ok' ? labels.ok : state === 'error' ? labels.error : ''}</p>
    </div>
  );
}
