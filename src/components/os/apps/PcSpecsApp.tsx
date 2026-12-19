import { Cpu, HardDrive, Monitor, Gauge, RotateCw, ShoppingBag, MemoryStick, Layers, Fan, Zap, Thermometer, AlertTriangle, ShieldCheck } from 'lucide-react';
import { GameSaveData, OSAppId, UpgradeSlot } from '../../../types/game';
import { CATALOG_ITEMS } from '../../../data/catalog';
import { computePcTelemetry, computePcTier, computeSetupQuality } from '../../../game/rules';
import { getCachedHardwareCapabilities } from '../../../game/hardware';

export interface PerformanceStats {
  fps: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  culledCount: number;
  memoryMbEstimate: number;
}

interface PcSpecsAppProps {
  save: GameSaveData;
  perfStats: PerformanceStats;
  deskRotations: Partial<Record<UpgradeSlot, number>>;
  onRotateItem: (slot: UpgradeSlot, deg: number) => void;
  onOpenApp: (id: OSAppId) => void;
}

export function PcSpecsApp({
  save,
  perfStats,
  deskRotations,
  onRotateItem,
  onOpenApp,
}: PcSpecsAppProps) {
  const isAr = save.settings.language === 'ar';
  const pcItem = CATALOG_ITEMS.find((c) => c.id === save.equipped.pc);
  const monItem = CATALOG_ITEMS.find((c) => c.id === save.equipped.monitor);
  const quality = computeSetupQuality(save.equipped);
  const tier = computePcTier(save.equipped);
  const telemetry = computePcTelemetry(save.equipped);
  const caps = getCachedHardwareCapabilities();
  const s = pcItem?.pcSpecs;

  const cpuSpec = s?.cpu ?? (tier >= 4 ? 'Ryzen 9 9950X / i9-15900K' : tier === 3 ? 'Ryzen 7 7800X3D' : tier === 2 ? 'Core i5-13400F' : 'Dual-Core Legacy CPU');
  const gpuSpec = s?.gpu ?? (tier >= 4 ? 'RTX 4090 24GB' : tier === 3 ? 'RTX 4070 Super 12GB' : tier === 2 ? 'RTX 3060 12GB' : 'Integrated Graphics 2GB');
  const ramSpec = s?.ram ?? (tier >= 4 ? '64 GB DDR5 6400' : tier === 3 ? '32 GB DDR5 5600' : tier === 2 ? '16 GB DDR4' : '4 GB DDR3');
  const storageSpec = s?.storage ?? (tier >= 4 ? '4 TB Gen5 NVMe' : tier === 3 ? '2 TB NVMe SSD' : tier === 2 ? '1 TB SATA SSD' : '256 GB HDD');
  const boardSpec = s?.motherboard ?? (tier >= 3 ? 'X670E Creator Pro' : 'B760M Micro-ATX');
  const coolingSpec = s?.cooling ?? (tier >= 4 ? '360mm AIO Liquid + RGB' : tier >= 2 ? 'Dual-Tower Air Cooler' : 'Stock Fan');
  const psuSpec = s?.psu ?? (tier >= 4 ? '1000W 80+ Platinum' : tier >= 2 ? '650W 80+ Gold' : '400W Standard');
  const caseSpec = s?.caseName ?? (pcItem?.name ?? 'Starter Box');
  const resSpec = monItem?.name.includes('4K') ? '3840 × 2160' : monItem?.name.includes('Ultrawide') ? '3440 × 1440' : monItem?.name.includes('Dual') ? '2 × 1920 × 1080' : '1920 × 1080';

  const rotItems: { slot: UpgradeSlot; label: string; labelAr: string }[] = [
    { slot: 'pc', label: 'PC Tower Rotation', labelAr: 'تدوير صندوق الحاسوب' },
    { slot: 'sofa', label: 'Lounge Sofa Rotation', labelAr: 'تدوير الأريكة' },
    { slot: 'cabinet', label: 'Cabinet Rotation', labelAr: 'تدوير الخزانة' },
  ];

  const ramTargetMb = save.settings.lowMemoryMode ? 3072 : 4096;
  const memPct = Math.min(100, Math.round((perfStats.memoryMbEstimate / 512) * 100));

  return (
    <div className="h-full overflow-y-auto os-scroll p-4 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
            <Monitor className="w-4 h-4 text-sky-400" />
            {isAr ? 'مواصفات الجهاز والأداء' : 'Device & Hardware Specs'}
          </h3>
          <p className="text-[11px] text-slate-400">
            {isAr
              ? `نظام Windows 11 CreatorOS · جودة التجهيزات: ${quality}/100`
              : `Windows 11 CreatorOS · Setup Quality: ${quality}/100`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenApp('amazon')}
          className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" /> {isAr ? 'ترقية القطع' : 'Upgrade Parts'}
        </button>
      </div>

      {/* Host Device Hardware Capability Banner */}
      <div className="rounded-xl bg-sky-500/10 border border-sky-400/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Cpu className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-sky-200 truncate">
              {isAr ? `قدرة جهازك الحقيقي (${caps.tier.toUpperCase()})` : `Host Device Capability (${caps.tier.toUpperCase()})`}
            </div>
            <div className="text-[10px] text-slate-400 truncate">{caps.gpuLabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
          <span className="px-2 py-0.5 rounded bg-slate-900/80 border border-white/10 text-emerald-300">
            {isAr ? `أقصى دقة: ${caps.maxResolution}` : `Max: ${caps.maxResolution}`}
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900/80 border border-white/10 text-amber-300">
            {caps.maxFps} FPS
          </span>
        </div>
      </div>

      {/* Hardware Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <SpecCard icon={Cpu} label="CPU" value={cpuSpec} accent="text-sky-300" />
        <SpecCard icon={Layers} label="GPU" value={gpuSpec} accent="text-emerald-300" />
        <SpecCard icon={MemoryStick} label="RAM" value={ramSpec} accent="text-violet-300" />
        <SpecCard icon={HardDrive} label={isAr ? 'التخزين' : 'Storage'} value={storageSpec} accent="text-amber-300" />
        <SpecCard icon={Cpu} label={isAr ? 'اللوحة الأم' : 'Motherboard'} value={boardSpec} accent="text-indigo-300" />
        <SpecCard icon={Fan} label={isAr ? 'التبريد' : 'Cooling'} value={coolingSpec} accent="text-cyan-300" />
        <SpecCard icon={Zap} label={isAr ? 'مزود الطاقة' : 'Power Supply'} value={psuSpec} accent="text-yellow-300" />
        <SpecCard icon={Monitor} label={isAr ? 'الشاشة والصندوق' : 'Display & Case'} value={`${resSpec} · ${caseSpec}`} accent="text-rose-300" />
      </div>

      {/* Live PC Thermal, Wattage & Compatibility Simulation */}
      <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3 space-y-2.5" data-testid="pc-telemetry-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-slate-100 flex items-center gap-1.5">
            <Thermometer className="w-4 h-4 text-amber-400" />
            {isAr ? 'محاكاة الطاقة والحرارة والتوافق' : 'Thermal, Wattage & Stability Telemetry'}
          </span>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
              telemetry.bottleneckWarning
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {telemetry.bottleneckWarning ? <AlertTriangle className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
            {telemetry.bottleneckWarning
              ? (isAr ? 'تحذير توافق' : 'Bottleneck Alert')
              : (isAr ? 'توافق ممتاز' : 'Balanced Build')}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num text-[11px]">
          <Metric label={isAr ? 'استهلاك الطاقة' : 'Wattage / PSU'} value={`${telemetry.wattDraw}W / ${telemetry.psuCapacity}W`} />
          <Metric label={isAr ? 'حرارة المعالج/البطاقة' : 'Thermal Load'} value={`${telemetry.thermalC}°C`} />
          <Metric label={isAr ? 'الاستقرار' : 'Stability'} value={`${telemetry.stabilityPct}%`} />
          <Metric label={isAr ? 'سرعة المونتاج' : 'Render Speed'} value={`${telemetry.renderSpeedMult.toFixed(2)}×`} />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
            <span>{isAr ? 'حمل مزود الطاقة' : 'PSU Utilization'}</span>
            <span>{Math.min(100, Math.round((telemetry.wattDraw / Math.max(1, telemetry.psuCapacity)) * 100))}% · {isAr ? 'أقصى بث' : 'Stream Cap'}: {telemetry.streamQualityCap}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all ${
                telemetry.wattDraw > telemetry.psuCapacity * 0.85
                  ? 'bg-rose-500'
                  : telemetry.wattDraw > telemetry.psuCapacity * 0.65
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(100, Math.max(6, Math.round((telemetry.wattDraw / Math.max(1, telemetry.psuCapacity)) * 100)))}%` }}
            />
          </div>
        </div>

        {telemetry.bottleneckWarning && (
          <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{isAr ? (telemetry.bottleneckWarningAr ?? telemetry.bottleneckWarning) : telemetry.bottleneckWarning}</span>
          </div>
        )}
      </div>

      {/* Live 3D Engine Optimization & Memory Panel */}
      <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3 space-y-2.5">
        <div className="flex items-center justify-between font-bold text-slate-200">
          <span className="flex items-center gap-1.5"><Gauge className="w-4 h-4 text-emerald-400" /> {isAr ? 'الأداء المباشر والذاكرة' : 'Live Performance & Optimization'}</span>
          <span className="font-mono-num text-emerald-400">{perfStats.fps} FPS</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num text-[11px]">
          <Metric label="Draw Calls" value={String(perfStats.drawCalls)} />
          <Metric label="Triangles" value={perfStats.triangles.toLocaleString('en-US')} />
          <Metric label={isAr ? 'مجسمات مخفية' : 'Culled NPCs'} value={String(perfStats.culledCount)} />
          <Metric label="Est. WebGL" value={`${perfStats.memoryMbEstimate} MB`} />
        </div>
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
            <span>{isAr ? `وضع الذاكرة: ${save.settings.lowMemoryMode ? '3 GB اقتصادي' : 'قياسي'}` : `Memory Profile: ${save.settings.lowMemoryMode ? '3 GB Low-RAM Mode' : 'Standard'}`}</span>
            <span>{isAr ? `الهدف: <= ${Math.round(ramTargetMb / 1024)} GB` : `Target: <= ${Math.round(ramTargetMb / 1024)} GB`}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-emerald-400 to-sky-400" style={{ width: `${Math.max(8, memPct)}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px] text-slate-300">
          <span className="px-2 py-0.5 rounded bg-white/10">Frustum: {save.settings.frustumCulling !== false ? 'ON' : 'OFF'}</span>
          <span className="px-2 py-0.5 rounded bg-white/10">Occlusion: {save.settings.occlusionCulling !== false ? 'ON' : 'OFF'}</span>
          <span className="px-2 py-0.5 rounded bg-white/10">LOD: {save.settings.lodEnabled !== false ? 'ON' : 'OFF'}</span>
          <span className="px-2 py-0.5 rounded bg-white/10">Scale: {Math.round((save.settings.resolutionScale ?? 1) * 100)}%</span>
        </div>
      </div>

      {/* 3D Equipment Rotation Controls */}
      <div className="rounded-xl bg-slate-900/80 border border-white/10 p-3 space-y-2.5">
        <div className="font-bold text-slate-200 flex items-center gap-1.5">
          <RotateCw className="w-4 h-4 text-sky-400" />
          {isAr ? 'تدوير المعدات والأثاث ثلاثي الأبعاد' : 'Rotate 3D Equipment & Furniture'}
        </div>
        <div className="space-y-2">
          {rotItems.map((it) => {
            const val = deskRotations[it.slot] ?? 0;
            return (
              <label key={it.slot} className="flex items-center justify-between gap-3">
                <span className="text-slate-300 w-40">{isAr ? it.labelAr : it.label}</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={15}
                  value={val}
                  onChange={(e) => onRotateItem(it.slot, Number(e.target.value))}
                  className="flex-1"
                />
                <span className="font-mono-num text-sky-300 w-10 text-right">{val}°</span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SpecCard({ icon: Icon, label, value, accent }: { icon: typeof Cpu; label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl bg-slate-800/75 border border-white/10 p-3 flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg bg-slate-950/70 flex items-center justify-center shrink-0">
        <Icon className={`w-4 h-4 ${accent}`} />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] text-slate-400">{label}</div>
        <div className="font-semibold text-white truncate">{value}</div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-950/70 border border-white/10 p-2">
      <div className="text-[9px] text-slate-400">{label}</div>
      <div className="text-xs font-bold text-white">{value}</div>
    </div>
  );
}
