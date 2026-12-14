import * as React from 'react';
import { ArrowLeft } from 'lucide-react';
import { AiTemplateStudioModal } from '@/components/templates/ai-template-studio-modal';
import { profileHasContent } from '@/components/templates/template-shared';
import { Badge, Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import type { InitialOpportunityContext } from './types';
import { DesignModeCards } from './opportunity/design-mode-cards';
import { StyleTemplatePicker } from './opportunity/style-template-picker';
import { useOpportunityState } from './opportunity/use-opportunity-state';
import { VacancyCollapsibleSection } from './opportunity/vacancy-collapsible-section';

export interface OpportunityStepProps {
  profile: CareerProfile;
  initialOpportunity?: InitialOpportunityContext;
  onBackToVerify: () => void;
  onGenerated: (cvId: string) => void;
}

export function OpportunityStep({
  profile,
  initialOpportunity,
  onBackToVerify,
  onGenerated,
}: OpportunityStepProps) {
  const { t } = useI18n();
  const state = useOpportunityState(profile, onGenerated, initialOpportunity);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const companyPalette = state.analysisResult?.designRecommendation?.recommendedPalette;

  const focusCatalogSearch = () => {
    searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    searchInputRef.current?.focus();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2.5">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">03 · {t('create.stepOpportunity')}</Badge>
            <h2 className="font-display text-[20px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {t('create.styleTitle')}
            </h2>
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('create.styleSubtitle')}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onBackToVerify}
          leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('create.backToVerify')}
        </Button>
      </div>

      <DesignModeCards
        onFocusCatalog={focusCatalogSearch}
        onOpenAiCreate={() => state.openAiStudio(false)}
        onOpenCloneUpload={() => state.openAiStudio(true)}
      />

      <StyleTemplatePicker
        profile={profile}
        cvTitle={state.cvTitle}
        selectedStyle={state.selectedStyle}
        selectedTemplateId={state.templates.selectedTemplateId}
        recommendedTemplateId={state.analysisResult?.designRecommendation?.recommendedTemplateId}
        displayedTemplates={state.templates.displayedTemplates}
        allTemplates={state.templates.allTemplates}
        customTemplateIds={state.templates.customTemplateIds}
        totalCount={state.templates.totalCount}
        searchQuery={state.templates.searchQuery}
        showAll={state.templates.showAll}
        searchInputRef={searchInputRef}
        companyPalette={companyPalette}
        applyCompanyPalette={
          !state.templates.isCustomSelected && state.useCompanyDesign && Boolean(companyPalette)
        }
        generating={state.generating}
        generateError={state.generateError}
        onCvTitleChange={state.setCvTitle}
        onStyleChange={state.handleStyleChange}
        onSelectTemplate={state.templates.setSelectedTemplateId}
        onSearchQueryChange={state.templates.setSearchQuery}
        onToggleShowAll={() => state.templates.setShowAll((prev) => !prev)}
        onGenerate={() => {
          void state.handleGenerate().catch(() => {
            /* generateError state is already set inside useOpportunityState */
          });
        }}
      />

      <VacancyCollapsibleSection
        open={state.offerOpen}
        onToggleOpen={() => state.setOfferOpen((prev) => !prev)}
        jobTitle={state.jobTitle}
        companyName={state.companyName}
        jobDescription={state.jobDescription}
        analyzing={state.analyzing}
        analysisResult={state.analysisResult}
        useCompanyDesign={state.useCompanyDesign}
        onJobTitleChange={state.setJobTitle}
        onCompanyNameChange={state.setCompanyName}
        onJobDescriptionChange={state.setJobDescription}
        onAnalysisComplete={state.handleAnalysisComplete}
        onClearAnalysis={state.handleClearAnalysis}
        onAnalyzingChange={state.setAnalyzing}
        onUseCompanyDesignChange={state.setUseCompanyDesign}
      />

      <AiTemplateStudioModal
        open={state.aiStudioOpen}
        onClose={() => state.setAiStudioOpen(false)}
        userProfile={profile}
        hasRealProfileContent={profileHasContent(profile)}
        highlightClone={state.highlightClone}
        onSaved={state.handleCustomSaved}
        onSavedAndUse={state.handleCustomSavedAndUse}
      />
    </div>
  );
}
