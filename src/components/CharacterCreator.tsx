import { useEffect, useState } from 'react';
import {
  Box,
  ChevronLeft,
  Image as ImageIcon,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BeardStyle,
  CharacterBottomStyle,
  CharacterCustomization,
  CharacterHairStyle,
  CharacterShoeStyle,
  CharacterSkinTexture,
  CharacterTopStyle,
  Language,
} from '../types/game';
import { isRtl, t } from '../data/i18n';
import { AvatarPreview } from './AvatarPreview';
import { CameraFocusPreset, Character3DViewport } from './Character3DViewport';
import { soundEngine } from '../game/audio';
import {
  CHARACTER_PRESETS,
  EYE_COLORS_EXTENDED,
  NATURAL_HAIR_COLORS,
  NATURAL_SKIN_TONES,
  applyCharacterPreset,
} from '../data/characterPresets';
import { deleteSavedCharacter, normalizeCharacter, upsertSavedCharacter } from '../game/rules';

interface Props {
  initial: CharacterCustomization;
  savedCharacters?: CharacterCustomization[];
  lang: Language;
  editMode?: boolean;
  onBack: () => void;
  onConfirm: (char: CharacterCustomization, roster: CharacterCustomization[]) => void;
}

const CLOTH_COLORS = ['#1e3a5f', '#dc2626', '#0f766e', '#334155', '#d97706', '#f8fafc', '#111827', '#db2777'];
const BOTTOM_COLORS = ['#1e293b', '#1e3a8a', '#374151', '#0f172a', '#78350f', '#d6d3d1', '#4c1d95', '#064e3b'];
const SHOE_COLORS = ['#e2e8f0', '#111827', '#78350f', '#dc2626', '#2563eb', '#f59e0b', '#374151', '#ec4899'];

const TOP_STYLES: CharacterTopStyle[] = ['hoodie', 'tshirt', 'shirt', 'jacket', 'coat', 'sweater', 'jersey'];
const BOTTOM_STYLES: CharacterBottomStyle[] = ['jeans', 'trousers', 'shorts', 'joggers', 'skirt'];
const SHOE_STYLES: CharacterShoeStyle[] = ['sneakers', 'high_tops', 'boots', 'loafers'];
const SKIN_TEXTURES: CharacterSkinTexture[] = ['smooth', 'natural', 'freckled'];

const HAIR_STYLES: CharacterHairStyle[] = [
  'short',
  'fade',
  'curly',
  'long',
  'bob',
  'ponytail',
  'wavy',
  'buzz',
  'fluffy_wavy',
  'afro_curls',
  'twin_buns',
  'pigtails',
  'top_bun',
  'curly_bob',
  'messy_bangs',
];
const BEARD_STYLES: BeardStyle[] = [
  'none',
  'stubble',
  'goatee',
  'short_beard',
  'full_beard',
  'mustache',
  'handlebar',
  'beard_mustache',
];

export function CharacterCreator({
  initial,
  savedCharacters,
  lang,
  editMode = false,
  onBack,
  onConfirm,
}: Props) {
  const initialNormalized = normalizeCharacter(initial);
  const [char, setChar] = useState<CharacterCustomization>(initialNormalized);
  const [roster, setRoster] = useState<CharacterCustomization[]>(() =>
    savedCharacters && savedCharacters.length > 0
      ? upsertSavedCharacter(savedCharacters.map(normalizeCharacter), initialNormalized)
      : [initialNormalized],
  );
  const [previewMode, setPreviewMode] = useState<'3d' | 'portrait'>('3d');
  const [focusPreset, setFocusPreset] = useState<CameraFocusPreset>('full');
  const [yaw, setYaw] = useState(0);
  const [tilt, setTilt] = useState(4);
  const [autoSpin, setAutoSpin] = useState(false);
  const [slotNotice, setSlotNotice] = useState('');
  const rtl = isRtl(lang);
  const isAr = lang === 'ar';

  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      setYaw((prev) => ((prev + 2.5 + 180) % 360) - 180);
    }, 32);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  useEffect(() => {
    if (!slotNotice) return;
    const id = window.setTimeout(() => setSlotNotice(''), 2000);
    return () => window.clearTimeout(id);
  }, [slotNotice]);

  const set = <K extends keyof CharacterCustomization>(key: K, val: CharacterCustomization[K]) => {
    soundEngine.playClick();
    setChar((prev) => ({ ...prev, [key]: val }));
  };

  const setTopStyle = (val: CharacterTopStyle) => {
    soundEngine.playClick();
    const legacyClothing: CharacterCustomization['clothing'] =
      val === 'shirt' ? 'tshirt' : val === 'coat' ? 'jacket' : val;
    setChar((prev) => ({ ...prev, topStyle: val, clothing: legacyClothing }));
  };

  const handleSaveSlot = () => {
    soundEngine.playClick();
    const updated = upsertSavedCharacter(roster, char);
    setRoster(updated);
    setSlotNotice(isAr ? 'تم حفظ الشخصية في القائمة' : 'Character saved to roster');
  };

  const handleNewSlot = () => {
    soundEngine.playClick();
    const newId = `char_${Date.now()}`;
    const newName = isAr ? `شخصية ${roster.length + 1}` : `Creator ${roster.length + 1}`;
    const nextChar = normalizeCharacter({
      ...char,
      id: newId,
      name: newName,
    });
    const updated = upsertSavedCharacter(roster, nextChar);
    setRoster(updated);
    setChar(nextChar);
    setSlotNotice(isAr ? 'تم إنشاء شخصية جديدة' : 'Created new character slot');
  };

  const handleDeleteSlot = (id: string) => {
    if (roster.length <= 1) return;
    soundEngine.playClick();
    const nextRoster = deleteSavedCharacter(roster, id);
    setRoster(nextRoster);
    if (char.id === id) {
      setChar(nextRoster[0]);
    }
    setSlotNotice(isAr ? 'تم حذف الشخصية' : 'Character removed');
  };

  const presetsForGender = CHARACTER_PRESETS.filter((p) => p.gender === char.gender);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-30 bg-slate-950 text-slate-100 flex flex-col overflow-hidden"
    >
      <header className="px-6 py-4 border-b border-white/10 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="glass-btn px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          {t(lang, 'back')}
        </button>
        <h1 className="font-display text-lg md:text-xl font-bold">{t(lang, 'characterCreation')}</h1>
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            const normalized = normalizeCharacter(char);
            const finalRoster = upsertSavedCharacter(roster, normalized);
            onConfirm(normalized, finalRoster);
          }}
          className="glass-accent px-5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <span>{editMode ? (isAr ? 'حفظ التغييرات' : 'Save Changes') : t(lang, 'startCareer')}</span>
          {editMode ? <Save className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto os-scroll p-6 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 max-w-6xl w-full mx-auto">
        {/* Live Interactive 3D & Portrait Preview Column */}
        <div className="flex flex-col items-center gap-3 lg:sticky lg:top-0 lg:self-start">
          {/* Preview Mode Switcher */}
          <div className="w-full grid grid-cols-2 gap-1.5 bg-black/70 border border-white/10 rounded-xl p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPreviewMode('3d');
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                previewMode === '3d'
                  ? 'glass-accent'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              {isAr ? 'نموذج 3D' : '3D Model'}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPreviewMode('portrait');
              }}
              className={`py-1.5 rounded-lg flex items-center justify-center gap-1.5 font-semibold cursor-pointer transition-colors ${
                previewMode === 'portrait'
                  ? 'glass-accent'
                  : 'text-slate-300 hover:bg-white/5'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {isAr ? 'صورة الوجه' : 'Portrait'}
            </button>
          </div>

          {previewMode === '3d' ? (
            <Character3DViewport
              character={char}
              rotationDeg={yaw}
              tiltDeg={tilt}
              focusPreset={focusPreset}
              onRotate={(ny, nt) => {
                setAutoSpin(false);
                setYaw(ny);
                setTilt(nt);
              }}
              onChangeFocus={(preset) => {
                soundEngine.playClick();
                setFocusPreset(preset);
              }}
              lang={lang}
            />
          ) : (
            <AvatarPreview
              character={char}
              size={252}
              rotationDeg={yaw}
              tiltDeg={tilt}
              interactive
              onRotate={(ny, nt) => {
                setAutoSpin(false);
                setYaw(ny);
                if (typeof nt === 'number') setTilt(nt);
              }}
            />
          )}

          {/* Angle / Rotation Turntable Controls */}
          <div className="w-full bg-slate-900/70 border border-white/10 rounded-xl p-2.5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>
                {previewMode === '3d'
                  ? (isAr ? 'اسحب للتدوير · مرر للتكبير' : 'Drag to rotate · Scroll to zoom')
                  : (isAr ? 'اسحب لتدوير الشخصية' : 'Drag preview to rotate')}
              </span>
              <span className="font-mono-num text-sky-300">{Math.round(yaw)}°</span>
            </div>
            <input
              type="range"
              aria-label={isAr ? 'زاوية دوران الشخصية' : 'Character rotation angle'}
              min={-180}
              max={180}
              value={yaw}
              onChange={(e) => {
                setAutoSpin(false);
                setYaw(Number(e.target.value));
              }}
              className="w-full"
            />
            <div className="grid grid-cols-4 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => { setAutoSpin(false); setYaw(-45); }}
                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 flex items-center justify-center gap-0.5 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" /> -45°
              </button>
              <button
                type="button"
                onClick={() => { setAutoSpin(false); setYaw(0); setTilt(4); }}
                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 cursor-pointer"
              >
                {isAr ? 'أمام' : 'Front'}
              </button>
              <button
                type="button"
                onClick={() => { setAutoSpin(false); setYaw(45); }}
                className="py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 flex items-center justify-center gap-0.5 cursor-pointer"
              >
                +45° <RotateCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                className={`py-1 rounded-lg cursor-pointer font-semibold ${
                  autoSpin ? 'glass-accent' : 'glass-btn'
                }`}
              >
                {isAr ? 'دوران' : 'Spin'}
              </button>
            </div>
          </div>

          <label className="w-full flex flex-col gap-1.5 text-sm">
            <span className="text-slate-400 text-xs">{isAr ? 'اسم صانع المحتوى' : 'Creator Name'}</span>
            <input
              type="text"
              value={char.name}
              maxLength={20}
              onChange={(e) => setChar((p) => ({ ...p, name: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/70 border border-white/15 text-white focus:outline-none"
            />
          </label>
          <div className="w-full grid grid-cols-2 gap-2">
            {(['male', 'female'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setChar((prev) => ({
                    ...prev,
                    gender: g,
                    beardStyle: g === 'male' ? prev.beardStyle : 'none',
                  }));
                }}
                className={`min-h-[42px] rounded-xl text-sm font-semibold cursor-pointer ${
                  char.gender === g
                    ? 'glass-accent'
                    : 'glass-btn'
                }`}
              >
                {t(lang, g)}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 leading-relaxed text-center">{t(lang, 'creatorNote')}</p>
        </div>

        {/* Customization Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 content-start pb-8">
          {/* Saved Characters Roster */}
          <div className="md:col-span-2 bg-slate-900/70 border border-white/10 rounded-xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-sky-400" />
                <span>{isAr ? `الشخصيات المحفوظة (${roster.length})` : `Saved Characters (${roster.length})`}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {slotNotice && <span className="text-[11px] text-emerald-400 font-medium">{slotNotice}</span>}
                <button
                  type="button"
                  onClick={handleSaveSlot}
                  className="px-2.5 py-1 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3 h-3" /> {isAr ? 'حفظ' : 'Save Slot'}
                </button>
                <button
                  type="button"
                  onClick={handleNewSlot}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> {isAr ? 'شخصية جديدة' : 'New Slot'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {roster.map((slot) => {
                const active = slot.id === char.id;
                return (
                  <div
                    key={slot.id}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-white'
                        : 'bg-slate-800/70 border-white/10 text-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setChar(normalizeCharacter(slot));
                      }}
                      className="flex items-center gap-1.5 cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/30"
                        style={{ backgroundColor: slot.skinColor }}
                      />
                      <span className="font-semibold">{slot.name}</span>
                      <span className="text-[10px] text-slate-400 capitalize">({slot.gender})</span>
                    </button>
                    {roster.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete ${slot.name}`}
                        onClick={() => slot.id && handleDeleteSlot(slot.id)}
                        className="text-slate-400 hover:text-rose-400 cursor-pointer ml-1"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reference Character Selection Gallery */}
          <div className="md:col-span-2 bg-slate-900/70 border border-white/10 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  {char.gender === 'male'
                    ? (isAr ? `اختر شخصية ذكورية (${presetsForGender.length} شخصيات)` : `Choose Male Character (${presetsForGender.length} Characters)`)
                    : (isAr ? `اختر شخصية أنثوية (${presetsForGender.length} شخصية)` : `Choose Female Character (${presetsForGender.length} Characters)`)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setChar((p) => ({ ...p, portraitId: 'custom', portraitSrc: undefined }));
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] border cursor-pointer ${
                  !char.portraitSrc
                    ? 'bg-sky-500 text-slate-950 border-sky-400 font-semibold'
                    : 'bg-slate-800 text-slate-300 border-white/10 hover:bg-slate-700'
                }`}
              >
                {isAr ? 'شخصية مخصصة' : 'Classic Custom'}
              </button>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {presetsForGender.map((preset) => {
                const selected = char.portraitId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setYaw(0);
                      setTilt(4);
                      setChar((prev) => applyCharacterPreset(prev, preset));
                    }}
                    className={`group rounded-xl p-1.5 border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                      selected
                        ? 'bg-sky-500/20 border-sky-400 ring-2 ring-sky-400/50'
                        : 'bg-slate-800/75 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <img
                      src={preset.portraitSrc}
                      alt={isAr ? preset.labelAr : preset.label}
                      className="w-16 h-16 object-contain rounded-lg bg-slate-900/70"
                    />
                    <span className="text-[10px] leading-tight text-center text-slate-200 truncate w-full">
                      {isAr ? preset.labelAr.split(' · ')[0] : preset.label.split(' · ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <ColorGroup
            label={isAr ? 'لون البشرة الطبيعي (فاتح ← داكن)' : 'Natural Skin Tone (Light → Dark)'}
            colors={NATURAL_SKIN_TONES}
            value={char.skinColor}
            onChange={(v) => set('skinColor', v)}
          />
          <OptionGroup
            label={isAr ? 'ملمس البشرة' : 'Skin Texture'}
            options={SKIN_TEXTURES}
            value={char.skinTexture ?? 'natural'}
            onChange={(v) => set('skinTexture', v as CharacterSkinTexture)}
          />

          <OptionGroup
            label={isAr ? 'شكل الوجه' : 'Face Shape'}
            options={['oval', 'round', 'square', 'heart', 'diamond']}
            value={char.faceShape}
            onChange={(v) => set('faceShape', v as CharacterCustomization['faceShape'])}
          />
          <OptionGroup
            label={isAr ? 'النمش أو الشامة' : 'Freckles & Beauty Marks'}
            options={['none', 'freckles', 'beauty_mark']}
            value={char.freckles}
            onChange={(v) => set('freckles', v as CharacterCustomization['freckles'])}
          />

          {/* Beard & Mustache Customization (Male Characters) */}
          {char.gender === 'male' && (
            <>
              <OptionGroup
                label={isAr ? 'اللحية والشارب' : 'Beard & Mustache'}
                options={BEARD_STYLES}
                value={char.beardStyle ?? 'none'}
                onChange={(v) => set('beardStyle', v as BeardStyle)}
              />
              <ColorGroup
                label={isAr ? 'لون اللحية والشارب' : 'Beard & Mustache Color'}
                colors={NATURAL_HAIR_COLORS}
                value={char.beardColor ?? char.hairColor}
                onChange={(v) => set('beardColor', v)}
              />
            </>
          )}

          {/* Facial Structure & Body Proportions Sliders */}
          <div className="md:col-span-2 bg-slate-900/70 border border-white/10 rounded-xl p-3.5">
            <div className="text-xs font-medium text-slate-400 mb-3">
              {isAr ? 'تفاصيل الوجه وتناسق الجسم' : 'Facial Structure & Body Proportions'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-[11px]">
              <SliderControl label={isAr ? 'عرض الوجه' : 'Face Width'} value={char.faceWidth ?? 1} min={0.85} max={1.18} onChange={(v) => setChar((p) => ({ ...p, faceWidth: v }))} />
              <SliderControl label={isAr ? 'طول الفك' : 'Jaw Length'} value={char.jawHeight ?? 1} min={0.88} max={1.14} onChange={(v) => setChar((p) => ({ ...p, jawHeight: v }))} />
              <SliderControl label={isAr ? 'حجم العيون' : 'Eye Size'} value={char.eyeSize ?? 1} min={0.85} max={1.2} onChange={(v) => setChar((p) => ({ ...p, eyeSize: v }))} />
              <SliderControl label={isAr ? 'حجم الأنف' : 'Nose Size'} value={char.noseSize ?? 1} min={0.8} max={1.25} onChange={(v) => setChar((p) => ({ ...p, noseSize: v }))} />
              <SliderControl label={isAr ? 'امتلاء الشفاه' : 'Lip Fullness'} value={char.lipSize ?? 1} min={0.8} max={1.28} onChange={(v) => setChar((p) => ({ ...p, lipSize: v }))} />
              <SliderControl label={isAr ? 'كثافة الحواجب' : 'Brow Thickness'} value={char.browThickness ?? 1} min={0.75} max={1.4} onChange={(v) => setChar((p) => ({ ...p, browThickness: v }))} />
              <SliderControl label={isAr ? 'حمرة الخدود' : 'Cheek Blush'} value={char.blush ?? 0.2} min={0} max={1} onChange={(v) => setChar((p) => ({ ...p, blush: v }))} />
              <SliderControl label={isAr ? 'بنية الجسم' : 'Body Build'} value={char.bodyBuild ?? 1} min={0.86} max={1.16} onChange={(v) => setChar((p) => ({ ...p, bodyBuild: v }))} />
              <SliderControl label={isAr ? 'الطول' : 'Height'} value={char.heightScale ?? 1} min={0.94} max={1.06} onChange={(v) => setChar((p) => ({ ...p, heightScale: v }))} />
            </div>
          </div>

          <OptionGroup
            label={isAr ? 'تسريحة الشعر' : 'Hairstyle'}
            options={HAIR_STYLES}
            value={char.hairStyle}
            onChange={(v) => set('hairStyle', v as CharacterCustomization['hairStyle'])}
          />
          <ColorGroup
            label={isAr ? 'لون الشعر' : 'Hair Color'}
            colors={NATURAL_HAIR_COLORS}
            value={char.hairColor}
            onChange={(v) => set('hairColor', v)}
          />
          <OptionGroup
            label={isAr ? 'شكل الحواجب' : 'Eyebrow Shape'}
            options={['natural', 'thick', 'arched', 'sharp']}
            value={char.eyebrows}
            onChange={(v) => set('eyebrows', v as CharacterCustomization['eyebrows'])}
          />
          <ColorGroup
            label={isAr ? 'لون الحواجب' : 'Eyebrow Color'}
            colors={NATURAL_HAIR_COLORS}
            value={char.eyebrowColor ?? char.hairColor}
            onChange={(v) => set('eyebrowColor', v)}
          />
          <OptionGroup
            label={isAr ? 'شكل العيون' : 'Eye Shape'}
            options={['almond', 'round', 'hooded', 'wide']}
            value={char.eyeShape}
            onChange={(v) => set('eyeShape', v as CharacterCustomization['eyeShape'])}
          />
          <ColorGroup
            label={isAr ? 'لون العيون' : 'Eye Color'}
            colors={EYE_COLORS_EXTENDED}
            value={char.eyeColor}
            onChange={(v) => set('eyeColor', v)}
          />
          <OptionGroup
            label={isAr ? 'الرموش' : 'Eyelashes'}
            options={['subtle', 'long', 'bold']}
            value={char.eyelashes}
            onChange={(v) => set('eyelashes', v as CharacterCustomization['eyelashes'])}
          />
          <OptionGroup
            label={isAr ? 'الأنف' : 'Nose Shape'}
            options={['straight', 'button', 'wide', 'sharp']}
            value={char.noseShape}
            onChange={(v) => set('noseShape', v as CharacterCustomization['noseShape'])}
          />
          <OptionGroup
            label={isAr ? 'الفم والشفاه' : 'Mouth & Lips'}
            options={['smile', 'neutral', 'wide', 'full']}
            value={char.mouthShape}
            onChange={(v) => set('mouthShape', v as CharacterCustomization['mouthShape'])}
          />
          <OptionGroup
            label={isAr ? 'الإكسسوارات' : 'Accessories'}
            options={['none', 'glasses', 'headphones', 'cap', 'watch', 'earrings']}
            value={char.accessory}
            onChange={(v) => set('accessory', v as CharacterCustomization['accessory'])}
          />

          {/* Full 3D Outfit: Top, Bottoms, Shoes */}
          <OptionGroup
            label={isAr ? 'الملابس العلوية' : 'Top Clothing'}
            options={TOP_STYLES}
            value={char.topStyle ?? char.clothing}
            onChange={(v) => setTopStyle(v as CharacterTopStyle)}
          />
          <ColorGroup
            label={isAr ? 'لون الملابس العلوية' : 'Top Color'}
            colors={CLOTH_COLORS}
            value={char.clothingColor}
            onChange={(v) => set('clothingColor', v)}
          />
          <OptionGroup
            label={isAr ? 'البنطال / التنورة' : 'Bottoms'}
            options={BOTTOM_STYLES}
            value={char.bottomStyle ?? 'jeans'}
            onChange={(v) => set('bottomStyle', v as CharacterBottomStyle)}
          />
          <ColorGroup
            label={isAr ? 'لون البنطال' : 'Bottom Color'}
            colors={BOTTOM_COLORS}
            value={char.bottomColor ?? '#1e293b'}
            onChange={(v) => set('bottomColor', v)}
          />
          <OptionGroup
            label={isAr ? 'الحذاء' : 'Footwear'}
            options={SHOE_STYLES}
            value={char.shoeStyle ?? 'sneakers'}
            onChange={(v) => set('shoeStyle', v as CharacterShoeStyle)}
          />
          <ColorGroup
            label={isAr ? 'لون الحذاء' : 'Shoe Color'}
            colors={SHOE_COLORS}
            value={char.shoeColor ?? '#e2e8f0'}
            onChange={(v) => set('shoeColor', v)}
          />
        </div>
      </div>
    </div>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <div className="flex justify-between text-slate-300">
        <span>{label}</span>
        <span className="font-mono-num text-sky-300">{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={0.02}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function OptionGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="bg-slate-900/70 border border-white/10 rounded-xl p-3.5">
      <div className="text-xs font-medium text-slate-400 mb-2.5">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`px-3 py-1.5 rounded-lg text-xs capitalize cursor-pointer transition-colors ${
              value === opt
                ? 'glass-accent font-semibold'
                : 'glass-btn'
            }`}
          >
            {opt.replace(/_/g, ' ')}
          </button>
        ))}
      </div>
    </div>
  );
}

function ColorGroup({
  label,
  colors,
  value,
  onChange,
}: {
  label: string;
  colors: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="bg-slate-900/70 border border-white/10 rounded-xl p-3.5">
      <div className="text-xs font-medium text-slate-400 mb-2.5">{label}</div>
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Color ${c}`}
            onClick={() => onChange(c)}
            className={`w-8 h-8 rounded-lg border-2 cursor-pointer transition-transform ${
              value === c ? 'border-sky-400 scale-110' : 'border-white/20'
            }`}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}
