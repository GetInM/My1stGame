import React from 'react';
import type { ItemRarity } from './types';

export function rarityBadgeStyle(rarity: ItemRarity): string {
  switch (rarity) {
    case 'Common':
      return 'text-slate-600';
    case 'Uncommon':
      return 'text-emerald-700';
    case 'Rare':
      return 'text-sky-700';
    case 'Epic':
      return 'text-amber-700';
    case 'Mystery':
      return 'text-rose-700';
  }
}

export function ItemIllustration({
  itemId,
  className = 'w-16 h-16',
  silhouette = false,
}: {
  itemId: string;
  className?: string;
  silhouette?: boolean;
}) {
  const filterClass = silhouette ? 'brightness-0 opacity-25' : '';

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} ${filterClass}`}
      fill="none"
      aria-hidden="true"
    >
      {itemId === 'tin_can' && (
        <g>
          <rect x="18" y="14" width="28" height="36" rx="4" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
          <ellipse cx="32" cy="14" rx="14" ry="4" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" />
          <rect x="18" y="24" width="28" height="16" fill="#EF4444" stroke="#334155" strokeWidth="2" />
          <path d="M24 32h16" stroke="#FEF3C7" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {itemId === 'bottle_cap' && (
        <g>
          <circle cx="32" cy="32" r="18" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" strokeDasharray="4 2" />
          <circle cx="32" cy="32" r="13" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
          <path d="M32 22l2.8 5.8 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2-4.5-4.4 6.2-.9z" fill="#D97706" />
        </g>
      )}
      {itemId === 'brass_key' && (
        <g transform="rotate(-30 32 32)">
          <circle cx="20" cy="32" r="9" fill="#FBBF24" stroke="#78350F" strokeWidth="2.5" />
          <circle cx="20" cy="32" r="3.5" fill="#FFFBEB" stroke="#78350F" strokeWidth="2" />
          <rect x="28" y="29.5" width="24" height="5" rx="2" fill="#FBBF24" stroke="#78350F" strokeWidth="2.5" />
          <path d="M44 34v8M50 34v6" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {itemId === 'bicycle_bell' && (
        <g>
          <path d="M14 36c0-10 8-18 18-18s18 8 18 18H14z" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" />
          <rect x="16" y="36" width="32" height="7" rx="3" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
          <circle cx="32" cy="16" r="3" fill="#F59E0B" stroke="#334155" strokeWidth="2" />
          <path d="M22 26c3-3 7-4 10-4" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {itemId === 'horseshoe' && (
        <g>
          <path
            d="M18 16v20c0 8 6.5 14 14 14s14-6 14-14V16h-7v19c0 4-3 7-7 7s-7-3-7-7V16h-7z"
            fill="#64748B"
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="21.5" cy="21" r="1.5" fill="#F8FAFC" />
          <circle cx="42.5" cy="21" r="1.5" fill="#F8FAFC" />
          <circle cx="23" cy="38" r="1.5" fill="#F8FAFC" />
          <circle cx="41" cy="38" r="1.5" fill="#F8FAFC" />
        </g>
      )}
      {itemId === 'fishing_tackle_box' && (
        <g>
          <rect x="12" y="22" width="40" height="26" rx="4" fill="#0D9488" stroke="#134E4A" strokeWidth="2.5" />
          <path d="M24 22v-5c0-2 2-3 8-3s8 1 8 3v5" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <rect x="12" y="30" width="40" height="5" fill="#14B8A6" stroke="#134E4A" strokeWidth="2" />
          <rect x="28" y="28" width="8" height="8" rx="1.5" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
        </g>
      )}
      {itemId === 'vintage_compass' && (
        <g>
          <circle cx="32" cy="14" r="4" stroke="#92400E" strokeWidth="2.5" />
          <circle cx="32" cy="35" r="18" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
          <circle cx="32" cy="35" r="13.5" fill="#FFFBEB" stroke="#92400E" strokeWidth="2" />
          <polygon points="32,24 36,35 32,33 28,35" fill="#DC2626" />
          <polygon points="32,46 36,35 32,37 28,35" fill="#2563EB" />
          <circle cx="32" cy="35" r="2" fill="#78350F" />
        </g>
      )}
      {itemId === 'tin_robot' && (
        <g>
          <line x1="32" y1="8" x2="32" y2="15" stroke="#475569" strokeWidth="2.5" />
          <circle cx="32" cy="8" r="2.5" fill="#EF4444" />
          <rect x="22" y="15" width="20" height="14" rx="3" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="28" cy="22" r="2.2" fill="#FEF08A" stroke="#1E293B" strokeWidth="1.5" />
          <circle cx="36" cy="22" r="2.2" fill="#FEF08A" stroke="#1E293B" strokeWidth="1.5" />
          <rect x="18" y="30" width="28" height="19" rx="3" fill="#0284C7" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="24" y="35" width="16" height="8" rx="1.5" fill="#FDE047" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M24 49v6M40 49v6" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {itemId === 'silver_locket' && (
        <g>
          <path d="M22 14c4-4 16-4 20 0" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M32 50S15 39 15 26c0-5.5 4.2-9.5 9.2-9.5 3.4 0 6.2 1.9 7.8 4.6 1.6-2.7 4.4-4.6 7.8-4.6 5 0 9.2 4 9.2 9.5 0 13-17 24-17 24z"
            fill="#E2E8F0"
            stroke="#334155"
            strokeWidth="2.5"
          />
          <circle cx="32" cy="30" r="4.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
        </g>
      )}
      {itemId === 'mystery_crate' && (
        <g>
          <rect x="12" y="20" width="40" height="30" rx="4" fill="#B45309" stroke="#451A03" strokeWidth="2.5" />
          <path d="M12 28h40" stroke="#451A03" strokeWidth="2.5" />
          <rect x="18" y="20" width="5" height="30" fill="#F59E0B" stroke="#451A03" strokeWidth="2" />
          <rect x="41" y="20" width="5" height="30" fill="#F59E0B" stroke="#451A03" strokeWidth="2" />
          <rect x="27" y="24" width="10" height="10" rx="2" fill="#FDE047" stroke="#451A03" strokeWidth="2" />
          <text x="32" y="45" textAnchor="middle" fill="#FEF3C7" fontSize="11" fontWeight="bold">?</text>
        </g>
      )}
    </svg>
  );
}
