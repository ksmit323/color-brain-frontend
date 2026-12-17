import type {
  CostBreakdownKey,
  CurrencyCode,
  RecordsKeepingAnswer,
  RftBand,
  RftRankingBand,
  SavingsScenario,
} from "../../lib/redye/model.ts";
import type {
  MaterialOption,
  MillRoleOption,
  PartnerCompanyTypeOption,
  ReferralSourceOption,
  SpectrophotometerAnswer,
} from "../../lib/redye/payload.ts";

export interface RedyeRecognitionItem {
  readonly title: string;
  readonly organization: string;
  readonly href: string;
}

export interface RedyePrivacySection {
  readonly title: string;
  readonly body: string;
}

export interface RedyeAssessmentDetail {
  readonly title: string;
  readonly body: string;
}

export interface RedyeHowItWorksStep {
  readonly title: string;
  readonly body: string;
}

export interface RedyeMessages {
  readonly meta: {
    readonly calculatorTitle: string;
    readonly calculatorDescription: string;
    readonly privacyTitle: string;
    readonly privacyDescription: string;
  };
  readonly header: {
    readonly brandName: string;
    readonly languageAriaPrefix: string;
    readonly currencyAriaLabel: string;
    readonly currencies: Readonly<Record<CurrencyCode, string>>;
    /** Placeholder `{date}` is replaced with the Vietcombank rate date. */
    readonly fxRateCaptionTemplate: string;
    /** Placeholder `{date}` is replaced with the fallback reference rate date when live/cached Vietcombank FX rate is unavailable. */
    readonly fxFallbackCaptionTemplate: string;
  };
  readonly hero: {
    readonly headline: string;
    readonly subheadline: string;
    readonly freeNote: string;
    readonly videoPlaceholderLabel: string;
    readonly videoSubtitlesNote: string;
  };
  readonly wizard: {
    /** Placeholders `{current}` and `{total}` are replaced with step indices. */
    readonly stepCounterTemplate: string;
    readonly nextButton: string;
    readonly backButton: string;
    readonly seeResultButton: string;
    readonly selectPlaceholder: string;
    readonly selectOnePlaceholder: string;
    readonly otherInputPlaceholder: string;
    readonly requiredFieldError: string;
    readonly invalidNumberError: string;
    readonly rftRangeError: string;
  };
  readonly step1: {
    readonly progressLabel: string;
    readonly heading: string;
    readonly dyesInHouseLabel: string;
    readonly dyesInHouseOptions: {
      readonly yes: string;
      readonly no: string;
    };
    readonly kgPerDayLabel: string;
    readonly kgPerDaySuffix: string;
    readonly mainMaterialsLabel: string;
    readonly mainMaterialsHint: string;
    readonly mainMaterialsPlaceholder: string;
    readonly mainMaterialsOptions: Readonly<Record<MaterialOption, string>>;
    readonly otherMaterialLabel: string;
  };
  readonly step2: {
    readonly progressLabel: string;
    readonly heading: string;
    readonly rftLabel: string;
    readonly avgCostLabel: string;
    readonly perKgSuffix: string;
    readonly avgCostHelper: string;
    readonly highCostWarning: string;
    readonly overrideBanner: string;
    readonly useBreakdownButton: string;
    readonly advancedEditsSummary: string;
    readonly advancedEditsHint: string;
    readonly breakdownLabels: Readonly<Record<CostBreakdownKey, string>>;
  };
  readonly step3: {
    readonly progressLabel: string;
    readonly heading: string;
    readonly spectrophotometerLabel: string;
    readonly spectrophotometerOptions: Readonly<
      Record<SpectrophotometerAnswer, string>
    >;
    readonly spectrophotometerCalloutTitle: string;
    readonly spectrophotometerCalloutBody: string;
    readonly recordsLabel: string;
    readonly recordsOptions: Readonly<Record<RecordsKeepingAnswer, string>>;
    readonly recordsCalloutTitle: string;
    readonly recordsCalloutBody: string;
    readonly roleLabel: string;
    readonly rolePlaceholder: string;
    readonly roleOptions: Readonly<Record<MillRoleOption, string>>;
    readonly otherRoleLabel: string;
  };
  readonly result: {
    readonly eyebrow: string;
    readonly editNumbersLink: string;
    readonly basedOnInputsLabel: string;
    /** Placeholders `{kgPerDay}`, `{rft}`, and `{costPerKg}`. */
    readonly inputsSummaryTemplate: string;
    readonly annualCostLabel: string;
    readonly ranking: {
      readonly label: string;
      readonly bands: Readonly<Record<RftRankingBand, string>>;
      /** Placeholder `{value}` is the rounded annual value of one RFT point. */
      readonly valueLineTemplate: string;
      readonly zones: Readonly<Record<RftRankingBand, string>>;
    };
    readonly annualRedyedKgLabel: string;
    readonly savingsHeading: string;
    readonly savingsLabels: Readonly<Record<SavingsScenario, string>>;
    readonly savingsFootnote: string;
    readonly rftBandHeadlines: Readonly<Record<RftBand, string>>;
  };
  readonly reportForm: {
    readonly heading: string;
    readonly subheading: string;
    readonly fields: {
      readonly nameLabel: string;
      readonly companyLabel: string;
      readonly emailLabel: string;
      readonly mobileLabel: string;
      readonly mobileOptionalHint: string;
      readonly referralSourceLabel: string;
      readonly otherReferralLabel: string;
    };
    readonly referralOptions: Readonly<Record<ReferralSourceOption, string>>;
    readonly privacyAssurance: string;
    readonly consentText: string;
    readonly privacyLinkLabel: string;
    readonly submitButton: string;
    readonly submittingButton: string;
    readonly submitError: string;
    readonly invalidEmailError: string;
    readonly submitted: {
      readonly eyebrow: string;
      readonly heading: string;
      readonly body: string;
      readonly bookCallButton: string;
      readonly followUpNote: string;
    };
  };
  readonly partner: {
    readonly stepLabel: string;
    readonly heading: string;
    readonly body: string;
    readonly companyTypeLabel: string;
    readonly companyTypeOptions: Readonly<
      Record<PartnerCompanyTypeOption, string>
    >;
    readonly otherCompanyTypeLabel: string;
    readonly consentText: string;
    readonly submitButton: string;
    readonly submittingButton: string;
    readonly submitted: {
      readonly heading: string;
      readonly body: string;
    };
  };
  readonly assessment: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly whatItIs: string;
    readonly whatYouGetLabel: string;
    readonly whatYouGet: string;
    readonly detailsToggleLabel: string;
    readonly detailsToggleHint: string;
    readonly details: readonly RedyeAssessmentDetail[];
    readonly bookCallButton: string;
    readonly orEmailPrefix: string;
  };
  readonly howItWorks: {
    readonly eyebrow: string;
    readonly heading: string;
    readonly steps: readonly RedyeHowItWorksStep[];
    readonly ctaButton: string;
  };
  readonly whyColorBrain: {
    readonly heading: string;
    readonly companyLine: string;
    readonly learnMoreLabel: string;
    readonly proofEyebrow: string;
    readonly proofText: string;
    readonly recognitionEyebrow: string;
    readonly recognitions: readonly RedyeRecognitionItem[];
    readonly contactEyebrow: string;
    readonly contactName: string;
    readonly contactRole: string;
    readonly contactLinkedinLabel: string;
    readonly contactLinkedinHref: string;
    readonly contactEmail: string;
    readonly contactImageAlt: string;
    readonly bookingHref: string;
  };
  readonly footer: {
    readonly companyLegalName: string;
    readonly email: string;
    readonly websiteLabel: string;
    readonly websiteHref: string;
    readonly linkedinLabel: string;
    readonly linkedinHref: string;
    readonly privacyNoteLabel: string;
  };
  readonly privacyNote: {
    readonly heading: string;
    readonly backToCalculatorLabel: string;
    readonly sections: readonly RedyePrivacySection[];
  };
}
