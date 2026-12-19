import { useState } from 'react';
import {
  Battery,
  Bell,
  Bluetooth,
  ChevronLeft,
  ChevronRight,
  Eye,
  Globe,
  Image as ImageIcon,
  Info,
  Moon,
  RotateCcw,
  Settings as SettingsIcon,
  Smartphone,
  Sun,
  Volume2,
  Wifi,
} from 'lucide-react';
import {
  IOSControlCenterState,
  IOSSettingsState,
  IOSSystemState,
  IOSWallpaperPosition,
} from '../types';
import { ThemeManager } from '../managers';
import { WallpaperManager } from '../wallpapers';

type SettingsSection =
  | 'root'
  | 'wifi'
  | 'bluetooth'
  | 'display'
  | 'wallpaper'
  | 'sounds'
  | 'notifications'
  | 'battery'
  | 'general'
  | 'language'
  | 'about'
  | 'accessibility';

interface IOSSettingsAppProps {
  state: IOSSystemState;
  onUpdateSettings: (patch: Partial<IOSSettingsState>) => void;
  onToggleControl: (key: keyof IOSControlCenterState) => void;
  onSetBrightness: (v: number) => void;
  onSetVolume: (v: number) => void;
  onResetIOS: () => void;
  onBackHome: () => void;
  onGameLanguageChange?: (lang: 'en' | 'ar') => void;
}

const WIFI_NETWORKS = ['StudioFiber_5G', 'CreatorLab_Guest', 'CityPark_FreeWiFi'];
const BT_DEVICES = ['CreatorPods Pro', 'StudioMic Wireless', 'RGB Desk Strip'];

export function IOSSettingsApp({
  state,
  onUpdateSettings,
  onToggleControl,
  onSetBrightness,
  onSetVolume,
  onResetIOS,
  onBackHome,
  onGameLanguageChange,
}: IOSSettingsAppProps) {
  const [section, setSection] = useState<SettingsSection>('root');
  const [wpTarget, setWpTarget] = useState<'lock' | 'home'>('home');
  const t = ThemeManager.getTokens(state.settings.theme);
  const s = state.settings;
  const c = state.controls;
  const isAr = s.language === 'ar';

  const rowClass = `w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left text-xs border-b last:border-b-0 ${t.hairline} cursor-pointer hover:opacity-90`;
  const groupClass = `rounded-2xl border overflow-hidden ${t.surface}`;

  const Toggle = ({ checked, onClick, label }: { checked: boolean; onClick: () => void; label: string }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
        checked ? 'bg-emerald-500' : t.isDark ? 'bg-white/20' : 'bg-slate-300'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );

  const renderHeader = (title: string, onBack: () => void) => (
    <div className={`flex items-center justify-between px-3 py-2.5 border-b ${t.hairline} shrink-0`}>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-0.5 text-xs font-semibold text-sky-500 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
        <span>{section === 'root' ? (isAr ? 'الرئيسية' : 'Home') : isAr ? 'الإعدادات' : 'Settings'}</span>
      </button>
      <span className="text-xs font-bold truncate">{title}</span>
      <span className="w-12" />
    </div>
  );

  const menuItems: { id: SettingsSection; label: string; value?: string; icon: React.ReactNode; bg: string }[] = [
    { id: 'wifi', label: 'Wi-Fi', value: c.wifi ? s.wifiNetworkName : 'Off', icon: <Wifi className="w-3.5 h-3.5 text-white" />, bg: 'bg-sky-500' },
    { id: 'bluetooth', label: 'Bluetooth', value: c.bluetooth ? `${s.bluetoothDevicesConnected.length}` : 'Off', icon: <Bluetooth className="w-3.5 h-3.5 text-white" />, bg: 'bg-blue-600' },
    { id: 'display', label: isAr ? 'الشاشة والسطوع' : 'Display & Brightness', value: s.theme === 'dark' ? 'Dark' : 'Light', icon: <Sun className="w-3.5 h-3.5 text-white" />, bg: 'bg-indigo-500' },
    { id: 'wallpaper', label: isAr ? 'الخلفية' : 'Wallpaper', icon: <ImageIcon className="w-3.5 h-3.5 text-white" />, bg: 'bg-cyan-500' },
    { id: 'sounds', label: isAr ? 'الأصوات والاهتزاز' : 'Sounds & Haptics', value: `${c.volume}%`, icon: <Volume2 className="w-3.5 h-3.5 text-white" />, bg: 'bg-rose-500' },
    { id: 'notifications', label: isAr ? 'الإشعارات' : 'Notifications', value: s.notificationsEnabled ? 'On' : 'Off', icon: <Bell className="w-3.5 h-3.5 text-white" />, bg: 'bg-red-500' },
    { id: 'battery', label: isAr ? 'البطارية' : 'Battery', value: `${s.batteryLevel}%`, icon: <Battery className="w-3.5 h-3.5 text-white" />, bg: 'bg-emerald-500' },
    { id: 'general', label: isAr ? 'عام' : 'General', icon: <SettingsIcon className="w-3.5 h-3.5 text-white" />, bg: 'bg-slate-500' },
    { id: 'language', label: isAr ? 'اللغة' : 'Language', value: s.language === 'ar' ? 'العربية' : 'English', icon: <Globe className="w-3.5 h-3.5 text-white" />, bg: 'bg-teal-500' },
    { id: 'accessibility', label: isAr ? 'تسهيلات الاستخدام' : 'Accessibility', icon: <Eye className="w-3.5 h-3.5 text-white" />, bg: 'bg-blue-500' },
    { id: 'about', label: isAr ? 'حول الجهاز' : 'About Device', icon: <Info className="w-3.5 h-3.5 text-white" />, bg: 'bg-zinc-600' },
  ];

  return (
    <div data-testid="ios-settings-app" className={`flex-1 flex flex-col overflow-hidden ${t.appBg}`}>
      {renderHeader(
        section === 'root'
          ? isAr ? 'الإعدادات' : 'Settings'
          : menuItems.find((m) => m.id === section)?.label ?? 'Settings',
        section === 'root' ? onBackHome : () => setSection('root'),
      )}

      <div className="flex-1 overflow-y-auto os-scroll p-3 space-y-3">
        {section === 'root' && (
          <>
            <div className={`rounded-2xl border p-3 flex items-center gap-3 ${t.surface}`}>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">{s.deviceName}</div>
                <div className={`text-[10px] ${t.mutedText}`}>
                  {isAr ? 'حساب صانع المحتوى · متصل' : 'Creator ID · Local Synced'}
                </div>
              </div>
            </div>

            <div className={groupClass}>
              <div className={rowClass} onClick={() => onUpdateSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}>
                <span className="flex items-center gap-2 font-medium">
                  <span className="w-6 h-6 rounded-md bg-violet-600 flex items-center justify-center">
                    <Moon className="w-3.5 h-3.5 text-white" />
                  </span>
                  {isAr ? 'الوضع الداكن' : 'Dark Mode'}
                </span>
                <Toggle
                  checked={s.theme === 'dark'}
                  label="Dark Mode"
                  onClick={() => onUpdateSettings({ theme: s.theme === 'dark' ? 'light' : 'dark' })}
                />
              </div>
            </div>

            <div className={groupClass}>
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={rowClass}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-md ${item.bg} flex items-center justify-center shrink-0`}>
                      {item.icon}
                    </span>
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className={`flex items-center gap-1 text-[11px] ${t.mutedText} shrink-0`}>
                    {item.value && <span className="truncate max-w-[90px]">{item.value}</span>}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {section === 'wifi' && (
          <div className="space-y-3">
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span className="font-medium">Wi-Fi (Simulated)</span>
                <Toggle checked={c.wifi} label="Wi-Fi" onClick={() => onToggleControl('wifi')} />
              </div>
            </div>
            {c.wifi && (
              <div className={groupClass}>
                {WIFI_NETWORKS.map((net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => onUpdateSettings({ wifiNetworkName: net })}
                    className={rowClass}
                  >
                    <span>{net}</span>
                    <span className="text-sky-500 text-[11px] font-bold">
                      {s.wifiNetworkName === net ? 'Connected' : 'Select'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {section === 'bluetooth' && (
          <div className="space-y-3">
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span className="font-medium">Bluetooth (Simulated)</span>
                <Toggle checked={c.bluetooth} label="Bluetooth" onClick={() => onToggleControl('bluetooth')} />
              </div>
            </div>
            {c.bluetooth && (
              <div className={groupClass}>
                {BT_DEVICES.map((dev) => {
                  const connected = s.bluetoothDevicesConnected.includes(dev);
                  return (
                    <button
                      key={dev}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          bluetoothDevicesConnected: connected
                            ? s.bluetoothDevicesConnected.filter((x) => x !== dev)
                            : [...s.bluetoothDevicesConnected, dev],
                        })
                      }
                      className={rowClass}
                    >
                      <span>{dev}</span>
                      <span className={`text-[11px] font-semibold ${connected ? 'text-emerald-500' : t.mutedText}`}>
                        {connected ? 'Connected' : 'Pair'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {section === 'display' && (
          <div className="space-y-3">
            <div className={`rounded-2xl border p-3 grid grid-cols-2 gap-2 ${t.surface}`}>
              {(['light', 'dark'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`py-3 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                    s.theme === mode ? 'border-sky-500 bg-sky-500/15 text-sky-500' : t.subtleSurface
                  }`}
                >
                  {mode === 'dark' ? (isAr ? 'داكن' : 'Dark') : isAr ? 'فاتح' : 'Light'}
                </button>
              ))}
            </div>
            <div className={`rounded-2xl border p-3 space-y-2 ${t.surface}`}>
              <div className="flex justify-between text-xs">
                <span>{isAr ? 'السطوع' : 'Brightness'}</span>
                <span className="font-mono-num">{c.brightness}%</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                value={c.brightness}
                aria-label="Brightness"
                onChange={(e) => onSetBrightness(Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span>{isAr ? 'خط عريض' : 'Bold Text'}</span>
                <Toggle checked={s.boldText} label="Bold Text" onClick={() => onUpdateSettings({ boldText: !s.boldText })} />
              </div>
            </div>
          </div>
        )}

        {section === 'wallpaper' && (
          <div className="space-y-3">
            <div className={`rounded-xl p-1 grid grid-cols-2 gap-1 ${t.subtleSurface}`}>
              {(['home', 'lock'] as const).map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => setWpTarget(target)}
                  className={`py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    wpTarget === target ? 'bg-sky-500 text-white' : ''
                  }`}
                >
                  {target === 'lock' ? (isAr ? 'شاشة القفل' : 'Lock Screen') : isAr ? 'الرئيسية' : 'Home Screen'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {WallpaperManager.getAll().map((wp) => {
                const selected = (wpTarget === 'lock' ? s.lockWallpaperId : s.homeWallpaperId) === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    data-testid={`ios-wp-${wp.id}`}
                    onClick={() =>
                      onUpdateSettings(
                        wpTarget === 'lock' ? { lockWallpaperId: wp.id } : { homeWallpaperId: wp.id },
                      )
                    }
                    className={`rounded-xl overflow-hidden border-2 text-left cursor-pointer ${
                      selected ? 'border-sky-500 ring-2 ring-sky-500/35' : 'border-transparent'
                    }`}
                  >
                    <div className="h-20 w-full" style={{ backgroundImage: `${wp.overlayGradient}, ${wp.background}` }} />
                    <div className={`px-2 py-1 text-[10px] font-semibold truncate ${t.surface}`}>
                      {isAr ? wp.nameAr : wp.name}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className={`rounded-2xl border p-3 space-y-2.5 text-xs ${t.surface}`}>
              <div className="flex justify-between">
                <span>{isAr ? 'تكبير / قص' : 'Scale / Crop'}</span>
                <span className="font-mono-num">{s.wallpaperScale}%</span>
              </div>
              <input
                type="range"
                min={100}
                max={135}
                value={s.wallpaperScale}
                aria-label="Wallpaper scale"
                onChange={(e) => onUpdateSettings({ wallpaperScale: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
              <div className="grid grid-cols-3 gap-1.5">
                {(['top', 'center', 'bottom'] as IOSWallpaperPosition[]).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => onUpdateSettings({ wallpaperPosition: pos })}
                    className={`py-1 rounded-lg text-[10px] font-semibold capitalize cursor-pointer ${
                      s.wallpaperPosition === pos ? 'bg-sky-500 text-white' : t.subtleSurface
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'sounds' && (
          <div className="space-y-3">
            <div className={`rounded-2xl border p-3 space-y-2 text-xs ${t.surface}`}>
              <div className="flex justify-between">
                <span>{isAr ? 'مستوى الصوت العام' : 'Media Volume'}</span>
                <span className="font-mono-num">{c.volume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={c.volume}
                aria-label="Media Volume"
                onChange={(e) => onSetVolume(Number(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between pt-1">
                <span>{isAr ? 'نغمة الرنين' : 'Ringer Volume'}</span>
                <span className="font-mono-num">{s.ringVolume}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={s.ringVolume}
                aria-label="Ringer Volume"
                onChange={(e) => onUpdateSettings({ ringVolume: Number(e.target.value) })}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </div>
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span>{isAr ? 'الأصوات اللمسية (محاكاة)' : 'Haptics & Tap Sound'}</span>
                <Toggle
                  checked={s.hapticsEnabled}
                  label="Haptics"
                  onClick={() => onUpdateSettings({ hapticsEnabled: !s.hapticsEnabled })}
                />
              </div>
            </div>
          </div>
        )}

        {section === 'notifications' && (
          <div className={groupClass}>
            <div className="flex items-center justify-between px-3 py-2.5 text-xs border-b border-white/10">
              <span>{isAr ? 'السماح بالإشعارات' : 'Allow Notifications'}</span>
              <Toggle
                checked={s.notificationsEnabled}
                label="Allow Notifications"
                onClick={() => onUpdateSettings({ notificationsEnabled: !s.notificationsEnabled })}
              />
            </div>
            <div className="flex items-center justify-between px-3 py-2.5 text-xs">
              <span>{isAr ? 'معاينة في الجزيرة' : 'Dynamic Island Previews'}</span>
              <Toggle
                checked={s.bannerPreviews}
                label="Dynamic Island Previews"
                onClick={() => onUpdateSettings({ bannerPreviews: !s.bannerPreviews })}
              />
            </div>
          </div>
        )}

        {section === 'battery' && (
          <div className="space-y-3">
            <div className={`rounded-2xl border p-3 ${t.surface}`}>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span>{isAr ? 'مستوى البطارية' : 'Battery Level'}</span>
                <span className="font-mono-num text-emerald-500">{s.batteryLevel}%</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-500/25 overflow-hidden">
                <div
                  className={`h-full transition-all ${s.lowPowerMode ? 'bg-amber-400' : 'bg-emerald-500'}`}
                  style={{ width: `${s.batteryLevel}%` }}
                />
              </div>
            </div>
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs border-b border-white/10">
                <span>{isAr ? 'محاكاة الشحن' : 'Simulate Charging'}</span>
                <Toggle
                  checked={s.charging}
                  label="Simulate Charging"
                  onClick={() => onUpdateSettings({ charging: !s.charging })}
                />
              </div>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span>{isAr ? 'نمط الطاقة المنخفضة' : 'Low Power Mode'}</span>
                <Toggle
                  checked={s.lowPowerMode}
                  label="Low Power Mode"
                  onClick={() => onUpdateSettings({ lowPowerMode: !s.lowPowerMode })}
                />
              </div>
            </div>
          </div>
        )}

        {section === 'general' && (
          <div className="space-y-3">
            <div className={groupClass}>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs border-b border-white/10">
                <span>{isAr ? 'مزامنة ساعة اللعبة' : 'Sync with Game Clock'}</span>
                <Toggle
                  checked={s.useGameClock}
                  label="Sync with Game Clock"
                  onClick={() => onUpdateSettings({ useGameClock: !s.useGameClock })}
                />
              </div>
              <div className="flex items-center justify-between px-3 py-2.5 text-xs">
                <span>{isAr ? 'اسم الجهاز' : 'Device Name'}</span>
                <input
                  type="text"
                  value={s.deviceName}
                  onChange={(e) => onUpdateSettings({ deviceName: e.target.value })}
                  className={`w-36 text-right text-xs rounded px-2 py-0.5 border ${t.subtleSurface} ${t.hairline}`}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onResetIOS();
                setSection('root');
              }}
              className="w-full py-2.5 rounded-2xl bg-red-500/15 border border-red-500/35 text-red-500 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer hover:bg-red-500/25"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isAr ? 'إعادة ضبط إعدادات الهاتف' : 'Reset Phone Settings'}
            </button>
          </div>
        )}

        {section === 'language' && (
          <div className={groupClass}>
            {[
              { id: 'en' as const, label: 'English' },
              { id: 'ar' as const, label: 'العربية (Arabic)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onUpdateSettings({ language: item.id });
                  onGameLanguageChange?.(item.id);
                }}
                className={rowClass}
              >
                <span>{item.label}</span>
                {s.language === item.id && <span className="text-sky-500 font-bold">✓</span>}
              </button>
            ))}
          </div>
        )}

        {section === 'accessibility' && (
          <div className={groupClass}>
            <div className="flex items-center justify-between px-3 py-2.5 text-xs border-b border-white/10">
              <span>{isAr ? 'تقليل الحركة' : 'Reduce Motion'}</span>
              <Toggle
                checked={s.reduceMotion}
                label="Reduce Motion"
                onClick={() => onUpdateSettings({ reduceMotion: !s.reduceMotion })}
              />
            </div>
            <div className="flex items-center justify-between px-3 py-2.5 text-xs border-b border-white/10">
              <span>{isAr ? 'نص عريض' : 'Bold Text'}</span>
              <Toggle
                checked={s.boldText}
                label="Bold Text"
                onClick={() => onUpdateSettings({ boldText: !s.boldText })}
              />
            </div>
            <div className="flex items-center justify-between px-3 py-2.5 text-xs">
              <span>{isAr ? 'حجم النص' : 'Text Size'}</span>
              <button
                type="button"
                onClick={() => onUpdateSettings({ textScale: s.textScale === 'normal' ? 'large' : 'normal' })}
                className="px-2.5 py-1 rounded-lg bg-sky-500 text-white text-[11px] font-semibold cursor-pointer"
              >
                {s.textScale === 'normal' ? 'Standard' : 'Large'}
              </button>
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className={groupClass}>
            {[
              ['Device', s.deviceName],
              ['OS Concept', 'CreatorOS Mobile 1.0'],
              ['Disclaimer', 'Unofficial iOS-inspired UI'],
              ['Storage', 'Local browser storage'],
              ['Simulated HW', 'Radio, Camera, Haptics, Battery'],
            ].map(([k, v]) => (
              <div key={k} className={`flex items-center justify-between px-3 py-2.5 text-xs border-b last:border-b-0 ${t.hairline}`}>
                <span className={t.mutedText}>{k}</span>
                <span className="font-medium text-right">{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
