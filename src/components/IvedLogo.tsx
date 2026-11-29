import React, { useState } from 'react';

interface IvedLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  framed?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<IvedLogoProps['size']>, string> = {
  xs: 'h-9 w-11',
  sm: 'h-11 w-14',
  md: 'h-14 w-[72px]',
  lg: 'h-20 w-24'
};

export const IVED_LOGO_SRC = '/assets/aistudio/Logo_IVED_f6e1dde1.jpg';

export const IvedLogo: React.FC<IvedLogoProps> = ({ size = 'sm', framed = false, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg border border-[#C5A059] bg-[#5E1914] px-2.5 py-1 font-display text-sm font-bold tracking-wider text-white ${className}`}
      >
        IVED
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${SIZE_CLASSES[size]} ${
        framed ? 'rounded-lg border border-[#E7E2DA] bg-[#FAF9F6] p-0.5' : ''
      } ${className}`}
    >
      <img
        src={IVED_LOGO_SRC}
        alt="IVED — Instituto Vocare de Educação e Desenvolvimento"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full scale-110 object-cover object-center mix-blend-multiply"
      />
    </span>
  );
};
