import React from 'react';
import {
  Camera,
  Compass,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageCircle,
  Share2,
  Video,
} from 'lucide-react';

export interface PredefinedSocialPlatformConfig {
  platform: string;
  name: string;
  icon: string;
  placeholder: string;
}

export const PREDEFINED_SOCIAL_PLATFORMS: PredefinedSocialPlatformConfig[] = [
  {
    platform: 'instagram',
    name: 'Instagram',
    icon: 'instagram',
    placeholder: 'https://www.instagram.com/escapde.planners',
  },
  {
    platform: 'facebook',
    name: 'Facebook',
    icon: 'facebook',
    placeholder: 'https://www.facebook.com/yourpage',
  },
  {
    platform: 'youtube',
    name: 'YouTube',
    icon: 'youtube',
    placeholder: 'https://www.youtube.com/@yourchannel',
  },
  {
    platform: 'linkedin',
    name: 'LinkedIn',
    icon: 'linkedin',
    placeholder: 'https://www.linkedin.com/company/yourcompany',
  },
  {
    platform: 'pinterest',
    name: 'Pinterest',
    icon: 'pinterest',
    placeholder: 'https://www.pinterest.com/yourprofile',
  },
  {
    platform: 'x',
    name: 'X (Twitter)',
    icon: 'x',
    placeholder: 'https://x.com/yourhandle',
  },
  {
    platform: 'whatsapp',
    name: 'WhatsApp',
    icon: 'whatsapp',
    placeholder: 'https://wa.me/919342731932',
  },
  {
    platform: 'telegram',
    name: 'Telegram',
    icon: 'telegram',
    placeholder: 'https://t.me/yourchannel',
  },
  {
    platform: 'tiktok',
    name: 'TikTok',
    icon: 'tiktok',
    placeholder: 'https://www.tiktok.com/@yourhandle',
  },
  {
    platform: 'threads',
    name: 'Threads',
    icon: 'threads',
    placeholder: 'https://www.threads.net/@yourhandle',
  },
];

export const CUSTOM_SOCIAL_ICON_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'globe', label: 'Website / Globe' },
  { id: 'share', label: 'Social Share' },
  { id: 'message', label: 'Messaging' },
  { id: 'camera', label: 'Photography' },
  { id: 'video', label: 'Video Channel' },
  { id: 'compass', label: 'Travel Guide' },
  { id: 'map-pin', label: 'Reviews / Map' },
  { id: 'mail', label: 'Newsletter' },
  { id: 'link', label: 'External Link' },
];

export const SocialPlatformIcon: React.FC<{
  icon: string;
  className?: string;
}> = ({ icon, className = 'h-4 w-4' }) => {
  switch (icon.toLowerCase()) {
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
          <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case 'pinterest':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <path d="M8.5 14.5c-.6-2.5.7-5.5 3.8-5.5 2.5 0 4.2 1.8 4.2 4.2 0 2.5-1.4 4.3-3.2 4.3-1 0-1.7-.7-1.5-1.6l.9-3.6" />
          <path d="m10 21 1.6-6.2" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 4l16 16" />
          <path d="M20 4L4 20" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          <path d="M9.5 9.5c.3 1.7 1.8 3.2 3.5 3.5l1.2-.8 1.5.7c-.2 1-.9 1.6-1.9 1.6-2.7 0-5.3-2.6-5.3-5.3 0-1 .6-1.7 1.6-1.9l.7 1.5-.8 1.2z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4Z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M19 12a7 7 0 1 0-3 5.7" />
          <path d="M12 12a3 3 0 1 0 3 3c0-3.5-2-5.5-5-5.5" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case 'share':
      return <Share2 className={className} />;
    case 'message':
      return <MessageCircle className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'map-pin':
      return <MapPin className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'link':
      return <Link2 className={className} />;
    case 'globe':
    default:
      return <Globe className={className} />;
  }
};
