import type { RedyeMessages } from "./types.ts";

export const en = {
  meta: {
    calculatorTitle: "Re-dye Cost Calculator | Color Brain",
    calculatorDescription:
      "Answer a few questions about your factory and see what re-dyes cost you each year.",
    privacyTitle: "Privacy Note | Color Brain",
    privacyDescription:
      "How Color Brain collects, uses, and protects the information you enter in the re-dye cost calculator.",
  },
  header: {
    brandName: "Color Brain",
    languageAriaPrefix: "Language",
    currencyAriaLabel: "Currency",
    currencies: {
      USD: "USD",
      VND: "VND",
    },
    fxRateCaptionTemplate: "Rate: Vietcombank, {date}",
    fxFallbackCaptionTemplate: "Reference rate, {date}",
  },
  hero: {
    headline: "What are re-dyes costing your company?",
    subheadline:
      "Answer a few questions about your factory and see what re-dyes cost you each year.",
    freeNote: "Free.",
    videoPlaceholderLabel: "Video: Luis, under 60 seconds",
    videoSubtitlesNote: "English subtitles",
  },
  wizard: {
    stepCounterTemplate: "Step {current} of {total}",
    nextButton: "Next",
    backButton: "Back",
    seeResultButton: "See my re-dye cost",
    selectPlaceholder: "Select",
    selectOnePlaceholder: "Select one",
    otherInputPlaceholder: "Type your answer",
    requiredFieldError: "Please answer this question to continue.",
    invalidNumberError: "Please enter a valid number.",
    rftRangeError: "Please enter a number between 1 and 100.",
  },
  step1: {
    progressLabel: "Production volume",
    heading: "Your production",
    dyesInHouseLabel: "Do you dye material in-house?",
    dyesInHouseOptions: {
      yes: "Yes",
      no: "No",
    },
    kgPerDayLabel: "In production, how many kg of material do you dye per day?",
    kgPerDaySuffix: "kg/day",
    mainMaterialsLabel: "Main materials",
    mainMaterialsHint: "(pick all that apply)",
    mainMaterialsPlaceholder: "Select materials",
    mainMaterialsOptions: {
      polyester: "Polyester",
      recycled_polyester: "Recycled polyester",
      nylon: "Nylon",
      polyester_spandex: "Polyester with spandex",
      nylon_spandex: "Nylon with spandex",
      cotton: "Cotton",
      poly_cotton_blend: "Poly-cotton blend",
      other: "Other",
    },
    otherMaterialLabel: "Other material",
  },
  step2: {
    progressLabel: "Production costs",
    heading: "Your costs",
    rftLabel: "Right first time % (RFT%)",
    avgCostLabel: "Avg. cost per kg",
    perKgSuffix: "per kg",
    avgCostHelper:
      "An average total cost, per kg in a production run. Edit it here, or open the cost breakdown below.",
    highCostWarning: "Is that per kg?",
    overrideBanner: "Using your total. The breakdown is off.",
    useBreakdownButton: "Use breakdown",
    advancedEditsSummary: "Edit cost breakdown",
    advancedEditsHint: "7 cost lines",
    breakdownLabels: {
      material: "Material (including discarded material)",
      dye: "Dye",
      chemicals: "Chemicals",
      machineTime: "Machine time",
      water: "Water",
      energy: "Energy",
      labor: "Labor",
    },
  },
  step3: {
    progressLabel: "General info",
    heading: "About you",
    spectrophotometerLabel: "Do you have a color lab with a spectrophotometer?",
    spectrophotometerOptions: {
      yes: "Yes",
      no: "No",
      planning_to_buy: "Planning to buy",
    },
    spectrophotometerCalloutTitle: "We can help you get one.",
    spectrophotometerCalloutBody:
      "We have partnerships with vendors. We don't take a markup and pass the savings to you.",
    recordsLabel:
      "Do you keep records of your dye recipes, production settings and batch results?",
    recordsOptions: {
      yes_all: "Yes, all of it",
      some: "Some of it",
      no: "No",
    },
    recordsCalloutTitle: "We can help you start tracking.",
    recordsCalloutBody:
      "Better records are the first step to better results. We'll talk about it on the call.",
    roleLabel: "Your role",
    rolePlaceholder: "Select your role",
    roleOptions: {
      owner: "Owner",
      gm: "GM",
      operations: "Operations",
      color_technician: "Color technician",
      sales: "Sales",
      other: "Other",
    },
    otherRoleLabel: "Your role",
  },
  result: {
    eyebrow: "Your result",
    editNumbersLink: "Edit numbers",
    basedOnInputsLabel: "Based on your numbers:",
    inputsSummaryTemplate: "{kgPerDay} kg/day, {rft} RFT, {costPerKg}/kg",
    annualCostLabel: "Re-dyes cost you about, per year",
    ranking: {
      label: "Where you stand",
      bands: {
        bottom:
          "Below the range we see. Factories we've worked with run from about 80% to 95% right first time. Closing that gap is your biggest saving.",
        middle:
          "Middle of the pack. Factories we've worked with run from about 80% to 95% right first time. The best reach 95% or more.",
        top:
          "Near the top. You're among the best factories we've seen. The gains are in holding it on new shades and new brands.",
      },
      valueLineTemplate: "Each point closer to 95% is worth about {value} a year.",
      zones: { bottom: "Below 80%", middle: "80% to 95%", top: "95% and up" },
    },
    annualRedyedKgLabel: "Material you re-dye, per year",
    savingsHeading: "What Color Brain could save you",
    savingsLabels: {
      low: "Low",
      expected: "Expected",
      high: "High",
    },
    savingsFootnote:
      "Based on cutting your re-dyes by about a third, your numbers and typical costs. An estimate, not a quote.",
    rftBandHeadlines: {
      below_85: "Re-dyes are costing you more than most factories.",
      mid_85_to_95:
        "You're in the same range as most factories, with real money still being left on the table. We can help get you there!",
      above_95: "You're ahead of most factories. Every point you gain still pays.",
    },
  },
  reportForm: {
    heading: "Get your full re-dye cost report",
    subheading:
      "A PDF with where your re-dye costs come from and what cutting them would save.",
    fields: {
      nameLabel: "Name",
      companyLabel: "Company",
      emailLabel: "Email",
      mobileLabel: "Mobile number",
      mobileOptionalHint: "(optional)",
      referralSourceLabel: "How did you hear about us?",
      otherReferralLabel: "How you heard about us",
    },
    referralOptions: {
      google: "Google",
      ai_assistant: "ChatGPT or another AI",
      linkedin: "LinkedIn",
      website: "Color Brain website",
      referral: "Referral",
      other: "Other",
    },
    privacyAssurance:
      "Your numbers are only used to create your report. We never share or sell them.",
    consentText:
      "I agree that Color Brain can contact me about this report.",
    privacyLinkLabel: "Privacy note",
    submitButton: "Send me the report",
    submittingButton: "Sending...",
    submitError:
      "Something went wrong. Please try again or email info@colorbrain.co.",
    invalidEmailError: "Please enter a valid email address.",
    submitted: {
      eyebrow: "Report sent",
      heading: "Your report is on its way.",
      body: "Next step: a 15-minute call with Luis to walk through your report.",
      bookCallButton: "Book a call with Luis",
      followUpNote: "Luis will contact you within 24 hours.",
    },
  },
  partner: {
    stepLabel: "Step 1: Production volume",
    heading: "Work with dye factories? Let's partner.",
    body: "Color Brain helps factories cut costs, waste less, and produce more by reducing re-dyes. If you work with dye factories as an agent, brand, trading company or Tier-1 factory, we'd like to talk.",
    companyTypeLabel: "What does your company do?",
    companyTypeOptions: {
      agent_or_sourcing: "Agent or sourcing",
      brand: "Brand",
      trading_company: "Trading company",
      tier1_factory: "Tier-1 factory",
      other: "Other",
    },
    otherCompanyTypeLabel: "What your company does",
    consentText: "I agree that Color Brain can contact me.",
    submitButton: "Get in touch",
    submittingButton: "Sending...",
    submitted: {
      heading: "Thanks, we'll be in touch.",
      body: "Luis will contact you within 24 hours.",
    },
  },
  assessment: {
    eyebrow: "Free on-site visit",
    heading: "Free on-site color assessment",
    whatItIs:
      "A free visit of 2 hours or more to your lab and floor, on a production day. Luis (CEO), Ken (CTO) & Kevin (factory expert) visit.",
    whatYouGetLabel: "What you get",
    whatYouGet:
      "Written findings in 2 days: what re-dyes cost you, where they likely start, what's missing, and estimated savings. If there's a fit, a pilot proposal.",
    detailsToggleLabel: "How the visit works",
    detailsToggleHint: "3 details",
    details: [
      {
        title: "Why it matters",
        body: "Your team knows color. We know the data behind it: how recipes and batch results are recorded, and how that affects results. We look for where re-dyes start and what in your data holds results back. More time means more questions, more information and more fixes.",
      },
      {
        title: "What we observe",
        body: "How a color moves from lab sample to production, how your team measures it and how results are recorded. We also review recent re-dye records.",
      },
      {
        title: "Before the visit",
        body: "Pick a production day. Have recent re-dye records and a lab contact ready.",
      },
    ],
    bookCallButton: "Book a call with Luis",
    orEmailPrefix: "Or email",
  },
  howItWorks: {
    eyebrow: "How it works",
    heading: "How Color Brain works",
    steps: [
      {
        title: "Your data",
        body: "We read the recipes and color results your factory already has.",
      },
      {
        title: "Better starting recipes",
        body: "Color Brain suggests the recipe most likely to pass the first time, based on what has worked before in your factory.",
      },
      {
        title: "Start free",
        body: "See your yearly re-dye cost in 2 minutes, then book a free on-site assessment.",
      },
    ],
    ctaButton: "Calculate my re-dye cost",
  },
  whyColorBrain: {
    heading: "Why Color Brain",
    companyLine:
      "Color Brain helps factories cut costs, waste less, and produce more by reducing re-dyes using their own recipe and production data.",
    learnMoreLabel: "Learn more at colorbrain.co",
    proofEyebrow: "Proof",
    proofText: "Built on over 12,000 real production records.",
    recognitionEyebrow: "Recognition",
    recognitions: [
      {
        title: "LaunchPad Elite 8",
        organization: "Footwear Innovation Foundation",
        href: "https://footwearinnovation.com",
      },
      {
        title: "Global Change Award Nominee",
        organization: "H&M Foundation",
        href: "https://hmfoundation.com/gca/",
      },
    ],
    contactEyebrow: "Contact",
    contactName: "Luis Aloma",
    contactRole: "CEO and Co-founder, Color Brain",
    contactLinkedinLabel: "Connect on LinkedIn",
    contactLinkedinHref: "https://www.linkedin.com/in/luisaloma/",
    contactEmail: "luis@colorbrain.co",
    contactImageAlt: "Luis Aloma",
    bookingHref: "https://calendar.app.google/U5J1QPMgSAekM2B78",
  },
  footer: {
    companyLegalName: "Color Brain, Corp.",
    email: "info@colorbrain.co",
    websiteLabel: "colorbrain.co",
    websiteHref: "https://colorbrain.co",
    linkedinLabel: "LinkedIn",
    linkedinHref: "https://www.linkedin.com/company/color-brain/",
    privacyNoteLabel: "Privacy note",
  },
  privacyNote: {
    heading: "Privacy note",
    backToCalculatorLabel: "Back to re-dye cost calculator",
    sections: [
      {
        title: "Who we are",
        body: 'Color Brain, Corp. ("Color Brain", "we") runs this page. Contact: info@colorbrain.co.',
      },
      {
        title: "What we collect",
        body: "Your calculator answers (production volume, costs, RFT and details about your factory) and the details you give us for the report: name, company, email, mobile number, and how you heard about us.",
      },
      {
        title: "Why we collect it",
        body: "To calculate your result, send your report, contact you about it and improve our service. We don't sell your data or use it for advertising.",
      },
      {
        title: "Who we share it with",
        body: "Only the service providers that help us run this page and send your report, such as our email, messaging and cloud storage providers. They may store data on servers outside Vietnam.",
      },
      {
        title: "How long we keep it",
        body: "Up to 12 months after our last contact with you, or until you ask us to delete it.",
      },
      {
        title: "Your rights",
        body: "You can ask to see, correct or delete your data, or withdraw your consent, by writing to info@colorbrain.co.",
      },
    ],
  },
} as const satisfies RedyeMessages;
