import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { INITIAL_HERO_BANNERS } from '../data/catalog';
import {
  HeroBannerAction,
  HeroBannerConfig,
  HeroBannerItem,
  HeroBannerTheme,
} from '../types/lign';
import { HERO_BANNER_THEMES, HeroStreetwearBanner } from './HeroStreetwearBanner';
import { SwipeableSheet } from './SwipeableSheet';

interface AdminBannersPanelProps {
  heroBanners: HeroBannerConfig;
  onUpdateHeroBanners: (next: HeroBannerConfig, toastText?: string) => void;
}

const SPEED_PRESETS = [
  { label: '2,0 s', ms: 2000 },
  { label: '3,0 s', ms: 3000 },
  { label: '4,0 s', ms: 4000 },
  { label: '5,0 s', ms: 5000 },
  { label: '6,0 s', ms: 6000 },
  { label: '8,0 s', ms: 8000 },
];

const ACTION_OPTIONS: { value: HeroBannerAction; label: string }[] = [
  { value: 'Nouveautés', label: 'Liste Nouvelles Collections (direct)' },
  { value: 'Best-sellers', label: 'Liste Articles les plus vendus (direct)' },
  { value: 'Tout', label: 'Ouvrir la boutique (Tout)' },
  { value: 'Vêtements', label: 'Ouvrir Vêtements' },
  { value: 'Chaussures', label: 'Ouvrir Chaussures' },
  { value: 'Accessoires', label: 'Ouvrir Accessoires' },
  { value: 'NONE', label: 'Aucune redirection (pop-up seul)' },
];

const THEME_KEYS: HeroBannerTheme[] = [
  'NAVY_EMERALD',
  'BEIGE_NAVY',
  'EMERALD_NAVY',
  'NAVY_CREAM',
];

export const AdminBannersPanel: React.FC<AdminBannersPanelProps> = ({
  heroBanners,
  onUpdateHeroBanners,
}) => {
  const [previewPaused, setPreviewPaused] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [bStamp, setBStamp] = useState('');
  const [bTitle, setBTitle] = useState('');
  const [bSubtitle, setBSubtitle] = useState('');
  const [bTheme, setBTheme] = useState<HeroBannerTheme>('NAVY_EMERALD');
  const [bAction, setBAction] = useState<HeroBannerAction>('Tout');
  const [bActive, setBActive] = useState(true);
  const [bPopupTitle, setBPopupTitle] = useState('');
  const [bPopupDescription, setBPopupDescription] = useState('');
  const [bPopupPointsText, setBPopupPointsText] = useState('');
  const [bPopupCtaLabel, setBPopupCtaLabel] = useState('');
  const [formError, setFormError] = useState('');

  const activeCount = heroBanners.items.filter((i) => i.active).length;

  const openCreateModal = () => {
    setEditingId(null);
    setBStamp('DROP ABJ');
    setBTitle('');
    setBSubtitle('');
    setBTheme('NAVY_EMERALD');
    setBAction('Tout');
    setBActive(true);
    setBPopupTitle('');
    setBPopupDescription('');
    setBPopupPointsText('');
    setBPopupCtaLabel('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item: HeroBannerItem) => {
    setEditingId(item.id);
    setBStamp(item.stamp);
    setBTitle(item.title);
    setBSubtitle(item.subtitle);
    setBTheme(item.theme);
    setBAction(item.actionCategory);
    setBActive(item.active);
    setBPopupTitle(item.popupTitle || '');
    setBPopupDescription(item.popupDescription || '');
    setBPopupPointsText((item.popupPoints || []).join('\n'));
    setBPopupCtaLabel(item.popupCtaLabel || '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bStamp.trim() || !bTitle.trim() || !bSubtitle.trim()) {
      setFormError('Renseignez le chiffre choc, le titre principal et le sous-titre.');
      return;
    }

    const parsedPoints = bPopupPointsText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const nextItem: HeroBannerItem = {
      id: editingId || `banner-${Date.now()}`,
      stamp: bStamp.trim(),
      title: bTitle.trim(),
      subtitle: bSubtitle.trim(),
      theme: bTheme,
      actionCategory: bAction,
      active: bActive,
      popupTitle: bPopupTitle.trim() || undefined,
      popupDescription: bPopupDescription.trim() || undefined,
      popupPoints: parsedPoints.length > 0 ? parsedPoints : undefined,
      popupCtaLabel: bPopupCtaLabel.trim() || undefined,
    };

    const nextItems = editingId
      ? heroBanners.items.map((it) => (it.id === editingId ? nextItem : it))
      : [...heroBanners.items, nextItem];

    onUpdateHeroBanners(
      { ...heroBanners, items: nextItems },
      editingId
        ? `Bannière « ${nextItem.title} » mise à jour.`
        : `Bannière « ${nextItem.title} » ajoutée à la vitrine.`
    );
    setModalOpen(false);
  };

  const handleToggleActive = (id: string) => {
    const nextItems = heroBanners.items.map((it) =>
      it.id === id ? { ...it, active: !it.active } : it
    );
    const toggled = nextItems.find((it) => it.id === id);
    onUpdateHeroBanners(
      { ...heroBanners, items: nextItems },
      toggled
        ? `Bannière « ${toggled.title} » ${toggled.active ? 'activée' : 'masquée'}.`
        : undefined
    );
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= heroBanners.items.length) return;
    const nextItems = [...heroBanners.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(targetIdx, 0, moved);
    onUpdateHeroBanners({ ...heroBanners, items: nextItems }, 'Ordre des bannières mis à jour.');
  };

  const handleDelete = (id: string) => {
    const target = heroBanners.items.find((it) => it.id === id);
    const nextItems = heroBanners.items.filter((it) => it.id !== id);
    setConfirmDeleteId(null);
    onUpdateHeroBanners(
      { ...heroBanners, items: nextItems },
      target ? `Bannière « ${target.title} » supprimée.` : undefined
    );
  };

  const handleChangeSpeed = (ms: number) => {
    const clamped = Math.max(1000, Math.min(15000, Math.round(ms)));
    onUpdateHeroBanners(
      { ...heroBanners, intervalMs: clamped },
      `Vitesse de défilement réglée sur ${(clamped / 1000).toFixed(1).replace('.', ',')} s.`
    );
  };

  const handleResetDefaults = () => {
    onUpdateHeroBanners(
      INITIAL_HERO_BANNERS,
      'Bannières streetwear par défaut restaurées (cadence 5,0 s).'
    );
  };

  const draftPoints = bPopupPointsText
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const draftPreviewConfig: HeroBannerConfig = {
    intervalMs: heroBanners.intervalMs,
    items: [
      {
        id: 'draft-preview',
        stamp: bStamp.trim() || '0 FCFA',
        title: bTitle.trim() || 'TITRE DE LA BANNIÈRE',
        subtitle: bSubtitle.trim() || 'Sous-titre d’accroche LIGN Abidjan',
        theme: bTheme,
        actionCategory: bAction,
        active: true,
        popupTitle: bPopupTitle.trim() || bTitle.trim() || 'Détails de l’annonce',
        popupDescription:
          bPopupDescription.trim() ||
          bSubtitle.trim() ||
          'Explications détaillées affichées au clic sur la bannière.',
        popupPoints: draftPoints,
        popupCtaLabel: bPopupCtaLabel.trim() || undefined,
      },
    ],
  };

  return (
    <div className="space-y-6">
      {/* LIVE PREVIEW & SPEED CONTROL */}
      <div className="border papier-mache-surface ios-surface-card rounded-[22px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-mono-tabular text-[11px] font-bold uppercase text-[#3A4966]">
              Bannières Streetwear Hero · Synchronisation Vitrine en direct
            </p>
            <h2 className="lign-text-h2 font-bold text-[#14213D] mt-0.5">
              Aperçu temps réel ({activeCount} active{activeCount > 1 ? 's' : ''} /{' '}
              {heroBanners.items.length})
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewPaused((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 papier-mache-bg hover:border-[#14213D] text-[#14213D] text-xs font-semibold rounded-[11px] lign-transition"
            >
              {previewPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Reprendre
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Pause aperçu
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 papier-mache-bg hover:border-[#14213D] text-[#3A4966] hover:text-[#14213D] text-xs font-semibold rounded-[11px] lign-transition"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              Défaut
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              Nouvelle bannière
            </button>
          </div>
        </div>

        {/* Live Banner Stage */}
        <div className="p-4 sm:p-5 rounded-[18px] papier-mache-bg border border-[#14213D]/10 space-y-3">
          {activeCount > 0 ? (
            <HeroStreetwearBanner config={heroBanners} pausedOverride={previewPaused} />
          ) : (
            <div className="min-h-[96px] sm:min-h-[108px] rounded-[16px] border border-dashed border-[#14213D]/25 flex items-center justify-center text-xs text-[#3A4966] px-4 text-center">
              Aucune bannière active — activez-en au moins une ci-dessous pour l’afficher sur la
              vitrine.
            </div>
          )}

          {/* Switch Interval Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#14213D]/10">
            <div>
              <p className="text-xs font-bold text-[#14213D]">
                Cadence de rotation automatique :{' '}
                <span className="font-mono-tabular text-[#15803D]">
                  {(heroBanners.intervalMs / 1000).toFixed(1).replace('.', ',')} s (
                  {heroBanners.intervalMs} ms)
                </span>
              </p>
              <p className="text-[11px] text-[#3A4966] mt-0.5">
                Temps d’affichage avant de passer à la bannière suivante (recommandé : 5,0 s).
              </p>
            </div>

            <div className="ios-segmented-tray inline-flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
              {SPEED_PRESETS.map((preset) => (
                <button
                  key={preset.ms}
                  type="button"
                  onClick={() => handleChangeSpeed(preset.ms)}
                  className={`px-3 py-1.5 font-mono-tabular text-[11px] font-semibold whitespace-nowrap shrink-0 lign-transition ${
                    heroBanners.intervalMs === preset.ms
                      ? 'ios-segmented-active'
                      : 'ios-segmented-idle'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* BANNER CARDS LIST */}
      <div className="space-y-3">
        {heroBanners.items.map((item, idx) => {
          const themeInfo = HERO_BANNER_THEMES[item.theme] ?? HERO_BANNER_THEMES.NAVY_EMERALD;
          const actionLabel =
            ACTION_OPTIONS.find((a) => a.value === item.actionCategory)?.label || 'Aucune';

          return (
            <div
              key={item.id}
              className={`border papier-mache-surface ios-surface-card rounded-[20px] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 lign-transition ${
                item.active ? '' : 'opacity-65'
              }`}
            >
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-tabular text-[11px] text-[#3A4966]">
                  <span className="font-bold text-[#14213D]">
                    #{String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{themeInfo.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>Pop-up : {actionLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className={item.active ? 'text-[#15803D] font-bold' : 'text-[#B45309] font-bold'}>
                    {item.active ? 'Visible vitrine' : 'Masquée'}
                  </span>
                </div>

                {/* Single-item real-style mini preview */}
                <div className="max-w-xl">
                  <HeroStreetwearBanner
                    config={{ intervalMs: 5000, items: [{ ...item, active: true }] }}
                    pausedOverride
                    disablePopup
                  />
                </div>
              </div>

              {/* Controls: Reorder, iOS UISwitch, Edit, Delete */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMove(idx, -1)}
                    aria-label="Monter la bannière"
                    className="w-9 h-9 rounded-[11px] border border-[#14213D]/18 papier-mache-bg hover:border-[#14213D] disabled:opacity-35 flex items-center justify-center text-[#14213D] lign-transition"
                  >
                    <ArrowUp className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === heroBanners.items.length - 1}
                    onClick={() => handleMove(idx, 1)}
                    aria-label="Descendre la bannière"
                    className="w-9 h-9 rounded-[11px] border border-[#14213D]/18 papier-mache-bg hover:border-[#14213D] disabled:opacity-35 flex items-center justify-center text-[#14213D] lign-transition"
                  >
                    <ArrowDown className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                </div>

                {/* Native iOS UISwitch for active/inactive */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.active}
                  aria-label={item.active ? 'Masquer cette bannière' : 'Activer cette bannière'}
                  onClick={() => handleToggleActive(item.id)}
                  className={`relative inline-flex h-[28px] w-[48px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-200 ${
                    item.active ? 'bg-[#15803D]' : 'bg-[#14213D]/20'
                  }`}
                >
                  <span
                    className={`inline-block h-[24px] w-[24px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.22)] transition-transform duration-200 ${
                      item.active ? 'translate-x-[20px]' : 'translate-x-0'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#14213D]/20 papier-mache-bg hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] text-xs font-semibold rounded-[11px] lign-transition"
                >
                  <Edit3 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Modifier
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="px-3 py-2 bg-[#DC2626] text-white text-xs font-semibold rounded-[11px]"
                    >
                      Confirmer
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-2 border border-[#14213D]/20 text-xs font-semibold text-[#3A4966] rounded-[11px]"
                    >
                      Non
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label="Supprimer la bannière"
                    className="w-9 h-9 rounded-[11px] border border-[#DC2626]/25 text-[#DC2626] hover:bg-[#DC2626] hover:text-white flex items-center justify-center lign-transition"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {heroBanners.items.length === 0 && (
          <div className="border papier-mache-surface ios-surface-card rounded-[22px] p-8 text-center space-y-3">
            <p className="text-sm font-bold text-[#14213D]">Aucune bannière configurée</p>
            <p className="text-xs text-[#3A4966]">
              Créez une bannière streetwear ou restaurez les 3 bannières LIGN par défaut.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#14213D] text-[#F5F1E8] text-xs font-semibold rounded-[12px]"
              >
                <Plus className="w-4 h-4" />
                Créer une bannière
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#14213D]/20 text-[#14213D] text-xs font-semibold rounded-[12px]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurer par défaut
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL — NATIVE iOS BOTTOM SHEET */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <SwipeableSheet
            onClose={() => setModalOpen(false)}
            className="papier-mache-surface w-full max-w-xl max-h-[92dvh] rounded-t-[28px] sm:rounded-[26px] ios-sheet-shadow ios-sheet-enter flex flex-col overflow-hidden text-[#14213D]"
          >
            <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
              <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>

              <div className="ios-glass-bar px-5 sm:px-6 py-3.5 border-b border-[#14213D]/10 flex items-center justify-between gap-3">
                <div>
                  <h3 className="lign-text-h2 font-bold text-[#14213D]">
                    {editingId ? 'Modifier la bannière' : 'Nouvelle bannière streetwear'}
                  </h3>
                  <p className="text-xs text-[#3A4966] mt-0.5">
                    Rendu immédiat dans le thème LIGN au-dessus des catégories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Fermer"
                  className="w-9 h-9 rounded-full bg-[#14213D]/8 hover:bg-[#14213D]/15 text-[#14213D] flex items-center justify-center lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-5 sm:p-6 pb-safe overflow-y-auto flex-1 space-y-5 text-xs"
            >
              {/* Live Draft Preview */}
              <div className="space-y-1.5">
                <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                  Aperçu en direct
                </p>
                <HeroStreetwearBanner config={draftPreviewConfig} pausedOverride />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block font-semibold mb-1.5">Pastille / Chiffre choc *</label>
                  <input
                    type="text"
                    value={bStamp}
                    onChange={(e) => setBStamp(e.target.value)}
                    maxLength={14}
                    placeholder="Ex: 0 FCFA"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-mono-tabular font-bold rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1.5">Titre principal *</label>
                  <input
                    type="text"
                    value={bTitle}
                    onChange={(e) => setBTitle(e.target.value)}
                    maxLength={38}
                    placeholder="Ex: LIVRAISON OFFERTE"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg font-bold rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Sous-titre / Détail *</label>
                <input
                  type="text"
                  value={bSubtitle}
                  onChange={(e) => setBSubtitle(e.target.value)}
                  maxLength={65}
                  placeholder="Ex: Grand Abidjan · 0 FCFA"
                  className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-bg rounded-[12px] focus:outline-none focus:border-[#14213D]"
                />
              </div>

              {/* Theme Colorway Picker (Strictly LIGN Palette) */}
              <div className="space-y-2">
                <label className="block font-semibold">Palette Streetwear LIGN</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {THEME_KEYS.map((key) => {
                    const entry = HERO_BANNER_THEMES[key];
                    const selected = bTheme === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBTheme(key)}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-[14px] border text-left lign-transition ${
                          selected
                            ? 'border-[#14213D] bg-[#14213D]/[0.07] ring-1 ring-[#14213D]'
                            : 'border-[#14213D]/15 papier-mache-bg hover:border-[#14213D]/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-[7px] border shrink-0 flex items-center justify-center text-[9px] font-bold ${entry.previewSwatch}`}
                          >
                            A
                          </span>
                          <span className="font-semibold text-[#14213D] truncate">
                            {entry.label}
                          </span>
                        </div>
                        {selected && <Check className="w-3.5 h-3.5 text-[#14213D] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* EDITABLE POP-UP DETAILS SECTION */}
              <div className="p-4 rounded-[18px] papier-mache-bg border border-[#14213D]/12 space-y-3.5">
                <div>
                  <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                    Pop-up d’explication au clic sur la bannière
                  </p>
                  <p className="text-[11px] text-[#3A4966] mt-0.5">
                    Cliquez sur l’aperçu ci-dessus pour tester le rendu du pop-up en direct.
                  </p>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Titre du pop-up</label>
                  <input
                    type="text"
                    value={bPopupTitle}
                    onChange={(e) => setBPopupTitle(e.target.value)}
                    maxLength={80}
                    placeholder="Laissez vide pour reprendre le titre de la bannière"
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-surface font-semibold rounded-[12px] focus:outline-none focus:border-[#14213D]"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Explications détaillées</label>
                  <textarea
                    value={bPopupDescription}
                    onChange={(e) => setBPopupDescription(e.target.value)}
                    rows={3}
                    placeholder="Expliquez en détail l'offre, la collection ou les conditions affichées dans cette bannière..."
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-surface rounded-[12px] focus:outline-none focus:border-[#14213D] resize-y"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">
                    Points clés (1 point par ligne)
                  </label>
                  <textarea
                    value={bPopupPointsText}
                    onChange={(e) => setBPopupPointsText(e.target.value)}
                    rows={3}
                    placeholder={'Stock physique disponible à Abidjan\nLivraison offerte Zones 1 à 4\nRemise sécurisée par PIN & QR'}
                    className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-surface rounded-[12px] focus:outline-none focus:border-[#14213D] resize-y"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-semibold mb-1.5">
                      Redirection (bouton du pop-up)
                    </label>
                    <select
                      value={bAction}
                      onChange={(e) => setBAction(e.target.value as HeroBannerAction)}
                      className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-surface rounded-[12px] focus:outline-none focus:border-[#14213D]"
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1.5">
                      Libellé du bouton du pop-up
                    </label>
                    <input
                      type="text"
                      value={bPopupCtaLabel}
                      onChange={(e) => setBPopupCtaLabel(e.target.value)}
                      maxLength={36}
                      disabled={bAction === 'NONE'}
                      placeholder="Ex: Découvrir les nouveautés"
                      className="w-full px-3.5 py-2.5 border border-[#14213D]/18 papier-mache-surface rounded-[12px] focus:outline-none focus:border-[#14213D] disabled:opacity-45"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[14px] papier-mache-bg border border-[#14213D]/12">
                <span className="font-semibold text-[#14213D]">Visible sur la vitrine</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={bActive}
                  onClick={() => setBActive((prev) => !prev)}
                  className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full p-[2px] transition-colors duration-200 ${
                    bActive ? 'bg-[#15803D]' : 'bg-[#14213D]/20'
                  }`}
                >
                  <span
                    className={`inline-block h-[22px] w-[22px] rounded-full bg-white shadow transition-transform duration-200 ${
                      bActive ? 'translate-x-[20px]' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {formError && (
                <p className="text-xs font-semibold text-[#DC2626] bg-[#DC2626]/10 px-3.5 py-2.5 rounded-[12px]">
                  {formError}
                </p>
              )}

              <div className="pt-2 border-t border-[#14213D]/10 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 border border-[#14213D]/20 text-[#14213D] font-semibold rounded-[12px]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] font-semibold rounded-[12px] shadow-[0_6px_16px_rgba(20,33,61,0.16)] lign-transition"
                >
                  <Check className="w-4 h-4" strokeWidth={2} />
                  {editingId ? 'Enregistrer' : 'Publier la bannière'}
                </button>
              </div>
            </form>
          </SwipeableSheet>
        </div>
      )}
    </div>
  );
};
