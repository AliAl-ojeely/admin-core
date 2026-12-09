import { useState } from 'react';
import { FiLayers } from 'react-icons/fi';
import { config } from '../app/context';
import { brandLogo } from '../app/branding';

/** Local public asset; a missing image falls back to initials, not a broken image. */
export function BrandMark() {
  const [failed, setFailed] = useState(false);
  const custom = brandLogo !== null && !failed;
  return (
    <span
      className={`brand-mark${custom ? ' brand-image' : ''}`}
      aria-hidden="true"
      data-testid="brand-mark"
    >
      {custom && brandLogo !== null ? (
        <img src={brandLogo} alt="" onError={() => setFailed(true)} />
      ) : config.name === 'AdminCore' && config.shortName === 'AC' ? (
        <FiLayers />
      ) : (
        <span className="brand-initials">{config.shortName}</span>
      )}
    </span>
  );
}
