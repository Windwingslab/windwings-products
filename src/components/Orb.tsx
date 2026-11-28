import React from 'react';

const PALETTE = {
  pink: ['#FFE3FE', '#FFB8FC', '#E07ADB'],
  blue: ['#EEF5FF', '#C3DBFF', '#7FA6E8'],
  green: ['#F3FCDD', '#D1F48C', '#93C24A'],
  yellow: ['#FFFDD0', '#FFFA64', '#D9CF2A'],
} as const;

export type OrbColor = keyof typeof PALETTE;

interface OrbProps {
  color?: OrbColor;
  size?: number;
  className?: string;
  delay?: number;
}

/** 自绘的光泽 3D 小球（替代第三方气球素材，无版权风险） */
export const Orb: React.FC<OrbProps> = ({ color = 'pink', size = 64, className = '', delay = 0 }) => {
  const [hi, mid, low] = PALETTE[color];
  return (
    <span
      aria-hidden="true"
      className={`inline-block rounded-full orb-float ${className}`}
      style={{
        width: size,
        height: size,
        animationDelay: `${delay}s`,
        background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${hi} 18%, ${mid} 52%, ${low} 100%)`,
        boxShadow: `inset -${size * 0.08}px -${size * 0.1}px ${size * 0.22}px rgba(0,0,0,0.12), 0 ${size * 0.18}px ${size * 0.35}px -${size * 0.12}px rgba(24,24,27,0.25)`,
      }}
    />
  );
};
