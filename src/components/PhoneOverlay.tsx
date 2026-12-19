import { GameSaveData } from '../types/game';
import { IOSPhoneShell } from './ios/IOSPhoneShell';

interface Props {
  save: GameSaveData;
  onClose: () => void;
  onSendMessage: (threadId: string, text: string) => void;
  onLikeTikTok: (postId: string) => void;
  onViewSnap: (snapId: string) => void;
  onSaveNow: () => void;
  onOpenPcApp: (app: 'messages' | 'tiktok' | 'snapchat' | 'spotify') => void;
  onAcceptFriendRequest?: (requestId: string) => void;
  onDeclineFriendRequest?: (requestId: string) => void;
  onStartFriendDm?: (friendId: string) => void;
  onGameLanguageChange?: (lang: 'en' | 'ar') => void;
}

export function PhoneOverlay(props: Props) {
  return <IOSPhoneShell {...props} />;
}
