import React from 'react';

interface ProductBrandProps {
  compact?: boolean;
}

export const ProductBrand: React.FC<ProductBrandProps> = ({ compact = false }) => (
  <span className={`${compact ? 'text-base' : 'text-lg'} font-semibold tracking-[-0.03em] text-white`}>
    Cinder
  </span>
);
