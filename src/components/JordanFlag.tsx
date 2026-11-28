import React from 'react';

interface JordanFlagProps {
  className?: string;
  width?: number | string;
  height?: number | string;
}

export const JordanFlag: React.FC<JordanFlagProps> = ({
  className = 'w-10 h-5',
  width,
  height
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 10080 5040"
      className={`inline-block shrink-0 shadow-sm rounded-sm overflow-hidden border border-slate-700/30 ${className}`}
      style={{ width, height, aspectRatio: '2 / 1' }}
      aria-label="Flag of Jordan - علم الأردن"
      role="img"
    >
      <title>علم المملكة الأردنية الهاشمية - Flag of the Hashemite Kingdom of Jordan</title>
      {/* 1. White base & middle stripe */}
      <rect width="10080" height="5040" fill="#ffffff" />

      {/* 2. Top black stripe */}
      <rect width="10080" height="1680" fill="#000000" />

      {/* 3. Bottom green stripe */}
      <rect y="3360" width="10080" height="1680" fill="#007a3d" />

      {/* 4. Red chevron (isosceles triangle from hoist to center) */}
      <polygon points="0,0 5040,2520 0,5040" fill="#ce1126" />

      {/* 5. Official White Seven-Pointed Star (النجمة السباعية البيضاء) */}
      <polygon
        points="1557,2160 1479,2358 1276,2296 1382,2480 1206,2600 1417,2632 1401,2844 1557,2700 1714,2844 1698,2632 1908,2600 1733,2480 1839,2296 1636,2358"
        fill="#ffffff"
      />
    </svg>
  );
};
