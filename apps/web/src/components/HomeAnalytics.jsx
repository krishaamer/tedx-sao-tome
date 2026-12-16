'use client';

import { useSyncExternalStore } from 'react';
import { choose, frameSource, readPreference, subscribe } from './home-analytics.mjs';

const button = {
  color: 'inherit', background: 'transparent', border: '1px solid currentColor',
  minHeight: 44, padding: '0.5rem 1rem', cursor: 'pointer', borderRadius: 6, font: 'inherit',
};

export default function HomeAnalytics() {
  const saved = useSyncExternalStore(subscribe, readPreference, () => '');
  if (!saved) return null;
  const source = frameSource(saved);
  return (
    <details style={{ width: 'min(calc(100% - 3rem), 73.75rem)', margin: '1rem auto', fontSize: 15, lineHeight: 1.5 }}>
      <summary style={{ cursor: 'pointer', paddingBlock: 12, textDecoration: 'underline' }}>Preferências de estatísticas</summary>
      <p style={{ maxWidth: '64ch', marginBlock: 12 }}>
        Podemos usar o Google Analytics para contar visitas a esta página inicial?
        Se aceitar, guardamos um identificador aleatório no navegador.
        Pode escolher «Recusar» a qualquer momento para apagar esse identificador e parar a contagem.
      </p>
      <button type="button" style={button} aria-pressed={!!source} onClick={() => choose(true)}>Aceitar</button>{' '}
      <button type="button" style={button} aria-pressed={saved === 'denied'} onClick={() => choose(false)}>Recusar</button>{' '}
      <span role="status">{source ? 'Ativadas' : saved === 'denied' ? 'Desativadas' : ''}</span>
      {source && (
        <iframe hidden title="Estatísticas da página inicial" sandbox="allow-scripts"
          referrerPolicy="no-referrer" srcDoc={source} />
      )}
    </details>
  );
}
