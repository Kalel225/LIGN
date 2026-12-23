import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Scale,
  SlidersHorizontal,
  Volume2,
} from 'lucide-react';
import {
  BAT_CHECKLIST_ITEMS,
  BUDGET_FORMALITES,
  CEPICI_ROADMAP,
  COLOR_SPECS,
  GUILD_BRIEFS,
  LEGAL_DOCUMENTS,
  W3C_DESIGN_TOKENS,
} from '../data/catalog';
import { LegalDocKey } from '../types/lign';
import { playLignLockSound } from '../utils/sonicBranding';
import { LignMonogram, LignWordmark } from './LignWordmark';

interface BrandOpsHubViewProps {
  batChecks: Record<string, boolean>;
  onToggleBat: (id: string) => void;
  roadmapChecks: Record<string, boolean>;
  onToggleRoadmap: (id: string) => void;
}

type HubTab = 'brand' | 'studio' | 'cepici' | 'legal';

export const BrandOpsHubView: React.FC<BrandOpsHubViewProps> = ({
  batChecks,
  onToggleBat,
  roadmapChecks,
  onToggleRoadmap,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('brand');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [motionTestActive, setMotionTestActive] = useState(false);
  const [selectedLegalDoc, setSelectedLegalDoc] = useState<LegalDocKey>('cgv');

  const batValidatedCount = BAT_CHECKLIST_ITEMS.filter((i) => batChecks[i.id]).length;
  const roadmapValidatedCount = CEPICI_ROADMAP.filter((i) => roadmapChecks[i.id]).length;

  const handleDownloadTokens = () => {
    const blob = new Blob([JSON.stringify(W3C_DESIGN_TOKENS, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lign-design-tokens.w3c.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyBrief = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const triggerSonicMotionTest = () => {
    playLignLockSound();
    setMotionTestActive(true);
    window.setTimeout(() => setMotionTestActive(false), 650);
  };

  return (
    <div className="papier-mache-bg min-h-[calc(100svh-64px)] text-[#14213D]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 pb-6 sm:pb-8 border-b border-[#14213D]/10">
          <div>
            <p className="font-mono-tabular text-[11px] sm:text-xs text-[#3A4966]">
              Gouvernance LIGN · Pôle 1 (DA), Studio Abidjan, CEPICI/OAPI & Pack Juridique
            </p>
            <h1 className="lign-text-h1 font-bold tracking-[-0.02em] text-[#14213D] mt-1.5">
              Référentiel Opérationnel & Brand Book 360
            </h1>
          </div>

          <div className="flex items-center gap-1 p-1 ios-segmented-tray overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'brand' as HubTab, label: '01. Brand & Tokens' },
              { id: 'studio' as HubTab, label: '02. Studio & BAT' },
              { id: 'cepici' as HubTab, label: '03. CEPICI & OAPI' },
              { id: 'legal' as HubTab, label: '04. Contrats & ARTCI' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 text-xs font-semibold lign-transition whitespace-nowrap shrink-0 ${
                  activeTab === tab.id ? 'ios-segmented-active' : 'ios-segmented-idle'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* TAB 1: BRAND BOOK 360 & W3C DESIGN TOKENS */}
        {activeTab === 'brand' && (
          <div className="mt-6 sm:mt-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="lign-text-h2 font-bold">Système Logotype LIGN</h2>
                    <p className="text-xs text-[#3A4966] mt-1">
                      Tracking -0.04em · Wordmark épuré sans ligne inférieure · Bleu Marine sur
                      papier mâché.
                    </p>
                  </div>
                  <LignMonogram size={40} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="papier-mache-bg rounded-[18px] border border-dashed border-[#14213D]/25 p-8 flex flex-col items-center justify-center">
                    <LignWordmark size="lg" />
                    <span className="font-mono-tabular text-[10px] text-[#3A4966] mt-4">
                      Primaire (#14213D sur Papier Mâché)
                    </span>
                  </div>
                  <div className="bg-[#14213D] rounded-[18px] p-8 flex flex-col items-center justify-center shadow-[0_12px_28px_-12px_rgba(20,33,61,0.45)]">
                    <LignWordmark inverted size="lg" />
                    <span className="font-mono-tabular text-[10px] text-[#F5F1E8]/75 mt-4">
                      Inversée (#F5F1E8 sur #14213D)
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-[22px] ios-surface-card p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-[#14213D]">
                    <SlidersHorizontal className="w-4 h-4" strokeWidth={1.6} />
                    Sonic Branding (0,4 s) & Motion UI
                  </div>
                  <p className="text-xs text-[#3A4966] mt-2 leading-relaxed">
                    Double impulsion acoustique mate lors des webhooks Mobile Money et validation
                    OTP. Courbe iOS réactive{' '}
                    <span className="font-mono-tabular text-[#14213D]">
                      cubic-bezier(0.22, 1, 0.36, 1) · 115–175 ms
                    </span>
                    . Bannières art contemporain transparentes (5 s) &amp; Exposition mannequins
                    unifiée (10 s).
                  </p>
                </div>

                <div
                  className={`p-4 rounded-[16px] border flex flex-wrap items-center justify-between gap-3 transition-colors duration-200 ${
                    motionTestActive
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-[#EFE8DC]/85 text-[#14213D] border-[#14213D]/12'
                  }`}
                >
                  <span className="font-mono-tabular text-xs font-bold">
                    {motionTestActive ? 'WEBHOOK VALIDÉ · LOCK 0.4s' : 'ÉTAT NOMINAL · PRÊT'}
                  </span>
                  <button
                    type="button"
                    onClick={triggerSonicMotionTest}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14213D] text-[#F5F1E8] text-xs font-semibold rounded-[11px] lign-transition"
                  >
                    <Volume2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    Tester le son
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadTokens}
                  className="w-full py-3.5 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-mono-tabular font-bold rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.35)] flex items-center justify-center gap-2 lign-transition"
                >
                  <Download className="w-4 h-4" strokeWidth={1.6} />
                  Télécharger design-tokens.json (W3C)
                </button>
              </div>
            </div>

            <div className="rounded-[22px] ios-surface-card overflow-hidden">
              <div className="px-4 sm:px-6 py-4 border-b border-[#14213D]/10">
                <h2 className="lign-text-h2 font-bold">
                  Ingénierie Chromatique (4 Espaces) & Contraste WCAG 2.2
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#EFE8DC]/80 border-b border-[#14213D]/10 text-[#3A4966]">
                      <th className="py-3 px-4 font-semibold">Couleur</th>
                      <th className="py-3 px-4 font-semibold">HEX</th>
                      <th className="py-3 px-4 font-semibold">OKLCH</th>
                      <th className="py-3 px-4 font-semibold">CMJN (FOGRA39)</th>
                      <th className="py-3 px-4 font-semibold">Pantone</th>
                      <th className="py-3 px-4 font-semibold">WCAG Light</th>
                      <th className="py-3 px-4 font-semibold">WCAG Dark</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#14213D]/10">
                    {COLOR_SPECS.map((c) => (
                      <tr key={c.name} className="hover:bg-[#14213D]/[0.03] lign-transition">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <span
                              className="w-6 h-6 rounded-[7px] border border-[#14213D]/20 shrink-0 shadow-xs"
                              style={{ backgroundColor: c.hex }}
                            />
                            <div>
                              <p className="font-semibold text-[#14213D]">{c.name}</p>
                              <p className="text-[11px] text-[#3A4966]">{c.role}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono-tabular font-semibold">{c.hex}</td>
                        <td className="py-3 px-4 font-mono-tabular text-[#3A4966]">{c.oklch}</td>
                        <td className="py-3 px-4 font-mono-tabular text-[#3A4966]">{c.cmyk}</td>
                        <td className="py-3 px-4 text-[#3A4966]">{c.pantone}</td>
                        <td className="py-3 px-4 font-mono-tabular">{c.wcagLight}</td>
                        <td className="py-3 px-4 font-mono-tabular">{c.wcagDark}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STUDIO PHOTO, PACKAGING, BAT CHECKLIST & GUILD BRIEFS */}
        {activeTab === 'studio' && (
          <div className="mt-6 sm:mt-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              <div className="lg:col-span-7 rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#14213D]/10">
                  <div>
                    <h2 className="lign-text-h2 font-bold">
                      Checklist Bon à Tirer (BAT Physique Abidjan)
                    </h2>
                    <p className="text-xs text-[#3A4966] mt-1">
                      Validation obligatoire sur Chromalin avant tirage série · Coût cible 600–900
                      FCFA / commande.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-sm font-bold text-[#15803D] shrink-0">
                    {batValidatedCount} / {BAT_CHECKLIST_ITEMS.length} OK
                  </span>
                </div>

                <div className="divide-y divide-[#14213D]/10">
                  {BAT_CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(batChecks[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleBat(item.id)}
                        className="w-full py-3 px-2 -mx-2 rounded-[12px] flex items-start gap-3 text-left hover:bg-[#14213D]/[0.04] lign-transition"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 lign-transition ${
                            checked
                              ? 'bg-[#15803D] border-[#15803D] text-white'
                              : 'bg-[#F5F0E6] border-[#14213D]/30'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
                        </span>
                        <div className="flex-1">
                          <p className="text-xs font-bold text-[#14213D]">
                            <span className="font-mono-tabular text-[#3A4966] mr-1.5">
                              {item.id}.
                            </span>
                            {item.point}
                          </p>
                          <p className="text-xs text-[#3A4966] mt-0.5">{item.criteria}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4">
                  <h2 className="lign-text-h2 font-bold">Nomenclature Packaging (600–900 FCFA)</h2>
                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10">
                      <p className="font-bold text-[#14213D]">
                        1. Pochette Poly-mailer Bleu Marine Mat (32×42 cm)
                      </p>
                      <p className="text-[#3A4966] mt-0.5">
                        Bleu Marine #14213D · Sérigraphie 1 couleur Ivoire #F5F1E8 · MOQ 500 u.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10">
                      <p className="font-bold text-[#14213D]">2. Boîte Cannelure E Papier Brut</p>
                      <p className="text-[#3A4966] mt-0.5">
                        Sans impression directe · Habillage par scellé · MOQ 300 u.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10">
                      <p className="font-bold text-[#14213D]">
                        3. Sticker Scellé Sécurité (60×140 mm)
                      </p>
                      <p className="text-[#3A4966] mt-0.5">
                        Haute tack 30°C+ · Zone blanche étiquette thermique SKU · MOQ 1 000 u.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-[14px] bg-[#EFE8DC]/85 border border-[#14213D]/10">
                      <p className="font-bold text-[#14213D]">
                        4. Carte Unboxing A6 (350 g/m² Papier Texturé Mat)
                      </p>
                      <p className="text-[#3A4966] mt-0.5">
                        Recto « LIGN — MERCI » · Verso 3 engagements, QR SAV &amp; crédit Ouest Dynamics.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3 text-xs">
                  <h2 className="text-sm font-bold text-[#14213D]">
                    Matrice Visuelle Studio &amp; Exposition (WebP &lt; 180 Ko)
                  </h2>
                  <p className="text-[#3A4966]">
                    <strong className="text-[#14213D]">Exposition Homme &amp; Femme :</strong>{' '}
                    Cyclorama unifié #DDE1E6, transition ping-pong continue 10 s, compatibilité
                    totale avec tout article du catalogue et paiement outfit complet en 1 clic.
                  </p>
                  <p className="text-[#3A4966]">
                    <strong className="text-[#14213D]">Packshots Catégories :</strong> Visuels
                    réels bleu marine (#14213D) détourés optiquement (fond transparent) sur cartes
                    Papier Mâché.
                  </p>
                  <p className="text-[#3A4966]">
                    <strong className="text-[#14213D]">Catalogue Produits :</strong> Chaussures (5
                    plans + 360°) · Vêtements (4 plans) · Accessoires (3 plans).
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {GUILD_BRIEFS.map((brief) => (
                <div
                  key={brief.id}
                  className="rounded-[22px] ios-surface-card p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <h3 className="text-sm font-bold text-[#14213D] mb-3">{brief.title}</h3>
                    <pre className="whitespace-pre-wrap font-mono-tabular text-[11px] text-[#3A4966] bg-[#EFE8DC]/85 rounded-[14px] border border-[#14213D]/10 p-3.5 leading-relaxed">
                      {brief.content}
                    </pre>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyBrief(brief.id, brief.content)}
                    className="w-full py-2.5 px-3 bg-[#14213D] text-[#F5F1E8] hover:bg-[#0D172B] text-xs font-semibold rounded-[12px] flex items-center justify-center gap-2 lign-transition"
                  >
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.6} />
                    {copiedId === brief.id ? 'Brief copié ✓' : 'Copier le brief'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: CEPICI, DGI & OAPI */}
        {activeTab === 'cepici' && (
          <div className="mt-6 sm:mt-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
              <div className="lg:col-span-7 rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#14213D]/10">
                  <div>
                    <h2 className="lign-text-h2 font-bold">
                      Feuille de Route J+1 à J+30 (CEPICI · OAPI · DGI · ARTCI)
                    </h2>
                    <p className="text-xs text-[#3A4966] mt-1">
                      Forme retenue : SARLU « LIGN COMMERCE CI SARL » · Capital 1 000 000 FCFA ·
                      Cocody Deux-Plateaux.
                    </p>
                  </div>
                  <span className="font-mono-tabular text-sm font-bold text-[#15803D] shrink-0">
                    {roadmapValidatedCount} / {CEPICI_ROADMAP.length}
                  </span>
                </div>

                <div className="divide-y divide-[#14213D]/10">
                  {CEPICI_ROADMAP.map((step) => {
                    const done = Boolean(roadmapChecks[step.id]);
                    return (
                      <button
                        key={step.id}
                        type="button"
                        onClick={() => onToggleRoadmap(step.id)}
                        className="w-full py-3.5 px-2 -mx-2 rounded-[12px] flex items-start gap-3 text-left hover:bg-[#14213D]/[0.04] lign-transition"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-[6px] border flex items-center justify-center shrink-0 lign-transition ${
                            done
                              ? 'bg-[#15803D] border-[#15803D] text-white'
                              : 'bg-[#F5F0E6] border-[#14213D]/30'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" strokeWidth={2.2} />}
                        </span>
                        <div>
                          <p className="font-mono-tabular text-[11px] font-bold text-[#3A4966]">
                            {step.week}
                          </p>
                          <p className="text-xs text-[#14213D] mt-0.5 leading-relaxed">
                            {step.task}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-[#14213D]" strokeWidth={1.6} />
                    <h2 className="text-sm font-bold text-[#14213D]">
                      Dépôt Marque OAPI (17 Pays · 10 ans)
                    </h2>
                  </div>
                  <div className="space-y-2 text-xs text-[#3A4966]">
                    <p>
                      <strong className="font-mono-tabular text-[#14213D]">Classe 25 :</strong>{' '}
                      Vêtements, chaussures, baskets, articles de chapellerie (Priorité absolue).
                    </p>
                    <p>
                      <strong className="font-mono-tabular text-[#14213D]">Classe 35 :</strong>{' '}
                      Commerce de détail en ligne, gestion e-commerce mode (Priorité absolue).
                    </p>
                    <p>
                      <strong className="font-mono-tabular text-[#14213D]">Classe 18 & 14 :</strong>{' '}
                      Maroquinerie, sacs (secondaire) · Montres & horlogerie (optionnelle).
                    </p>
                  </div>
                </div>

                <div className="rounded-[22px] ios-surface-card p-5 sm:p-6 space-y-3">
                  <h2 className="text-sm font-bold text-[#14213D]">
                    Budget Indicatif des Formalités (Hors Capital)
                  </h2>
                  <div className="divide-y divide-[#14213D]/10 text-xs">
                    {BUDGET_FORMALITES.map((row) => (
                      <div
                        key={row.item}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-3"
                      >
                        <span className="text-[#3A4966]">{row.item}</span>
                        <span className="font-mono-tabular font-semibold text-[#14213D] whitespace-nowrap shrink-0">
                          {row.range}
                        </span>
                      </div>
                    ))}
                    <div className="pt-3 flex items-baseline justify-between gap-2 font-bold text-[#14213D]">
                      <span>TOTAL ESTIMATIF</span>
                      <span className="font-mono-tabular">595 000 — 1 235 000 FCFA</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PACK JURIDIQUE, CGV, ARTCI & CONTRATS */}
        {activeTab === 'legal' && (
          <div className="mt-6 sm:mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-4 space-y-2.5">
              {(Object.keys(LEGAL_DOCUMENTS) as LegalDocKey[]).map((key) => {
                const doc = LEGAL_DOCUMENTS[key];
                const active = selectedLegalDoc === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedLegalDoc(key)}
                    className={`w-full text-left p-4 rounded-[18px] border lign-transition ${
                      active
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.35)]'
                        : 'ios-surface-card text-[#14213D] hover:border-[#14213D]/30'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 shrink-0" strokeWidth={1.6} />
                      <span className="text-xs font-bold">{doc.title}</span>
                    </div>
                    <p
                      className={`text-[11px] mt-1 ${
                        active ? 'text-[#F5F1E8]/75' : 'text-[#3A4966]'
                      }`}
                    >
                      {doc.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 rounded-[24px] ios-surface-card p-5 sm:p-8 space-y-6">
              <div className="pb-4 border-b border-[#14213D]/10">
                <h2 className="lign-text-h1 font-bold text-[#14213D]">
                  {LEGAL_DOCUMENTS[selectedLegalDoc].title}
                </h2>
                <p className="text-xs text-[#3A4966] mt-1">
                  {LEGAL_DOCUMENTS[selectedLegalDoc].subtitle}
                </p>
              </div>
              <div className="space-y-5">
                {LEGAL_DOCUMENTS[selectedLegalDoc].sections.map((section) => (
                  <div key={section.heading}>
                    <h3 className="text-sm font-bold text-[#14213D] mb-1.5">{section.heading}</h3>
                    <p className="text-sm text-[#3A4966] leading-relaxed">{section.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
