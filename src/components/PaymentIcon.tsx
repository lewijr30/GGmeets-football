import React, { useState } from 'react';

interface PaymentIconProps {
  icon?: string;
  name?: string;
  imgClassName?: string;
  textClassName?: string;
}

export function isImageIconValue(icon?: string): boolean {
  if (!icon) return false;
  const trimmed = icon.trim().toLowerCase();
  return (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  );
}

export const PaymentIcon: React.FC<PaymentIconProps> = ({
  icon,
  name = 'Payment Method',
  imgClassName = 'w-6 h-6 rounded-lg object-contain shrink-0',
  textClassName = 'text-base leading-none shrink-0',
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const trimmed = (icon || '').trim() || '💳';
  const showImage = isImageIconValue(trimmed) && failedUrl !== trimmed;

  if (showImage) {
    return (
      <img
        src={trimmed}
        alt={name}
        onError={() => setFailedUrl(trimmed)}
        className={imgClassName}
      />
    );
  }

  return <span className={textClassName}>{isImageIconValue(trimmed) ? '💳' : trimmed}</span>;
};
