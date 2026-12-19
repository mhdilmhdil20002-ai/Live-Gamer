import {
  Phone,
  MessageCircle,
  Users,
  Video,
  Ghost,
  Settings,
  Image as ImageIcon,
  Camera,
  Music,
  Calculator,
  Clock,
  Calendar,
  FileText,
  CloudSun,
  ShoppingBag,
} from 'lucide-react';
import { IOSAppId } from './types';
import { ApplicationManager } from './managers';

interface IOSAppIconProps {
  appId: IOSAppId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  badgeCount?: number;
  showLabel?: boolean;
  label?: string;
  labelColorClass?: string;
  jiggle?: boolean;
  boldText?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<NonNullable<IOSAppIconProps['size']>, { box: string; icon: string; radius: string }> = {
  xs: { box: 'w-4 h-4', icon: 'w-2.5 h-2.5', radius: 'rounded-[5px]' },
  sm: { box: 'w-8 h-8', icon: 'w-4 h-4', radius: 'rounded-[9px]' },
  md: { box: 'w-[52px] h-[52px]', icon: 'w-6 h-6', radius: 'rounded-[14px]' },
  lg: { box: 'w-14 h-14', icon: 'w-7 h-7', radius: 'rounded-[16px]' },
};

export function renderAppGlyph(appId: IOSAppId, className: string) {
  switch (appId) {
    case 'phone':
      return <Phone className={className} />;
    case 'messages':
      return <MessageCircle className={className} />;
    case 'friends':
      return <Users className={className} />;
    case 'tiktok':
      return <Video className={className} />;
    case 'snap':
      return <Ghost className={`${className} text-slate-900`} />;
    case 'settings':
      return <Settings className={className} />;
    case 'photos':
      return <ImageIcon className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'notes':
      return <FileText className={className} />;
    case 'weather':
      return <CloudSun className={className} />;
    case 'appstore':
      return <ShoppingBag className={className} />;
  }
}

export function IOSAppIcon({
  appId,
  size = 'md',
  badgeCount = 0,
  showLabel = false,
  label,
  labelColorClass = 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]',
  jiggle = false,
  boldText = false,
  onClick,
  ariaLabel,
}: IOSAppIconProps) {
  const meta = ApplicationManager.getAppMeta(appId);
  const sz = SIZE_CLASSES[size];
  const displayLabel = label ?? meta.label;

  const visual = (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 ${sz.box} ${sz.radius} text-white shadow-[0_6px_14px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.28)] border border-white/15`}
      style={{ background: meta.gradient }}
    >
      {renderAppGlyph(appId, sz.icon)}
      {badgeCount > 0 && (
        <span
          className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow ring-1 ring-black/20"
          aria-label={`${badgeCount} unread`}
        >
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </span>
  );

  if (!onClick) {
    return visual;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? displayLabel}
      className={`group flex flex-col items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-xl transition-transform active:scale-90 ${
        jiggle ? 'animate-[pulse_1.1s_ease-in-out_infinite] -rotate-1' : 'hover:scale-[1.04]'
      }`}
    >
      {visual}
      {showLabel && (
        <span
          className={`text-[10px] leading-tight text-center truncate max-w-[66px] ${
            boldText ? 'font-bold' : 'font-medium'
          } ${labelColorClass}`}
        >
          {displayLabel}
        </span>
      )}
    </button>
  );
}
