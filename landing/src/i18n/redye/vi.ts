import type { RedyeMessages } from "./types.ts";

export const vi = {
  meta: {
    calculatorTitle: "Công cụ tính chi phí nhuộm lại | Color Brain",
    calculatorDescription:
      "Trả lời vài câu hỏi ngắn về nhà máy của bạn để xem chi phí nhuộm lại mỗi năm là bao nhiêu.",
    privacyTitle: "Thông báo bảo mật | Color Brain",
    privacyDescription:
      "Cách Color Brain thu thập, sử dụng và bảo vệ thông tin bạn nhập trong công cụ tính chi phí nhuộm lại.",
  },
  header: {
    brandName: "Color Brain",
    languageAriaPrefix: "Ngôn ngữ",
    currencyAriaLabel: "Tiền tệ",
    currencies: {
      USD: "USD",
      VND: "VND",
    },
    fxRateCaptionTemplate: "Tỷ giá: Vietcombank, {date}",
    fxFallbackCaptionTemplate: "Tỷ giá tham khảo, {date}",
  },
  hero: {
    headline: "Nhuộm lại hay sửa lại màu đang khiến công ty bạn tốn bao nhiêu?",
    subheadline:
      "Trả lời vài câu hỏi ngắn về nhà máy của bạn để xem chi phí nhuộm lại, sửa lại màu mỗi năm là bao nhiêu.",
    freeNote: "Miễn phí.",
    videoPlaceholderLabel: "Video: Luis giới thiệu dưới 60 giây",
    videoSubtitlesNote: "Phụ đề tiếng Việt",
  },
  wizard: {
    stepCounterTemplate: "Bước {current} / {total}",
    nextButton: "Tiếp theo",
    backButton: "Quay lại",
    seeResultButton: "Xem chi phí nhuộm lại",
    selectPlaceholder: "Chọn",
    selectOnePlaceholder: "Chọn một mục",
    otherInputPlaceholder: "Nhập câu trả lời của bạn",
    requiredFieldError: "Vui lòng trả lời câu hỏi này để tiếp tục.",
    invalidNumberError: "Vui lòng nhập một số hợp lệ.",
    rftRangeError: "Vui lòng nhập một số từ 1 đến 100.",
  },
  step1: {
    progressLabel: "Sản lượng sản xuất",
    heading: "Sản xuất của nhà máy",
    dyesInHouseLabel: "Công ty bạn có tự nhuộm nguyên liệu tại nhà máy không?",
    dyesInHouseOptions: {
      yes: "Có",
      no: "Không",
    },
    kgPerDayLabel:
      "Trong sản xuất đại trà, nhà máy bạn nhuộm bao nhiêu kg nguyên liệu mỗi ngày?",
    kgPerDaySuffix: "kg/ngày",
    mainMaterialsLabel: "Nguyên liệu chính",
    mainMaterialsHint: "(chọn tất cả các mục phù hợp)",
    mainMaterialsPlaceholder: "Chọn nguyên liệu",
    mainMaterialsOptions: {
      polyester: "Polyester",
      recycled_polyester: "Polyester tái chế",
      nylon: "Nylon",
      polyester_spandex: "Polyester pha spandex",
      nylon_spandex: "Nylon pha spandex",
      cotton: "Cotton",
      poly_cotton_blend: "Vải pha poly-cotton",
      other: "Khác",
    },
    otherMaterialLabel: "Nguyên liệu khác",
  },
  step2: {
    progressLabel: "Chi phí sản xuất",
    heading: "Chi phí của bạn",
    rftLabel: "Tỷ lệ đạt ngay lần đầu % (RFT%)",
    avgCostLabel: "Chi phí trung bình mỗi kg",
    perKgSuffix: "mỗi kg",
    avgCostHelper:
      "Tổng chi phí trung bình cho mỗi kg trong một mẻ nhuộm. Bạn có thể sửa trực tiếp tại đây hoặc mở bảng chi tiết bên dưới.",
    highCostWarning: "Đây có đúng là chi phí cho mỗi kg không?",
    overrideBanner: "Đang dùng tổng chi phí bạn nhập. Bảng chi tiết đã tạm tắt.",
    useBreakdownButton: "Dùng bảng chi tiết",
    advancedEditsSummary: "Chỉnh chi tiết chi phí",
    advancedEditsHint: "7 hạng mục",
    breakdownLabels: {
      material: "Nguyên liệu (bao gồm phần hư bỏ)",
      dye: "Thuốc nhuộm",
      chemicals: "Hóa chất",
      machineTime: "Thời gian máy",
      water: "Nước",
      energy: "Năng lượng",
      labor: "Nhân công",
    },
  },
  step3: {
    progressLabel: "Thông tin chung",
    heading: "Về nhà máy của bạn",
    spectrophotometerLabel:
      "Nhà máy bạn có phòng lab màu với thiết bị đo màu không?",
    spectrophotometerOptions: {
      yes: "Có",
      no: "Không",
      planning_to_buy: "Đang có kế hoạch mua",
    },
    spectrophotometerCalloutTitle: "Chúng tôi có thể hỗ trợ bạn mua thiết bị.",
    spectrophotometerCalloutBody:
      "Chúng tôi có đối tác cung cấp thiết bị, không thu chênh lệch giá và chuyển toàn bộ mức ưu đãi cho bạn.",
    recordsLabel:
      "Bạn có lưu hồ sơ công thức nhuộm, thông số sản xuất và kết quả từng mẻ nhuộm không?",
    recordsOptions: {
      yes_all: "Có, lưu đầy đủ",
      some: "Chỉ lưu một phần",
      no: "Không",
    },
    recordsCalloutTitle: "Chúng tôi có thể giúp bạn bắt đầu theo dõi dữ liệu.",
    recordsCalloutBody:
      "Dữ liệu đầy đủ hơn là bước đầu tiên để cải thiện kết quả. Chúng ta sẽ trao đổi thêm trong cuộc gọi.",
    roleLabel: "Vai trò của bạn",
    rolePlaceholder: "Chọn vai trò của bạn",
    roleOptions: {
      owner: "Chủ nhà máy",
      gm: "Tổng giám đốc (GM)",
      operations: "Vận hành sản xuất",
      color_technician: "Kỹ thuật viên màu",
      sales: "Kinh doanh",
      other: "Khác",
    },
    otherRoleLabel: "Vai trò của bạn",
  },
  result: {
    eyebrow: "Kết quả của bạn",
    editNumbersLink: "Sửa số liệu",
    basedOnInputsLabel: "Dựa trên số liệu bạn nhập:",
    inputsSummaryTemplate: "{kgPerDay} kg/ngày, {rft} RFT, {costPerKg}/kg",
    annualCostLabel: "Chi phí nhuộm lại ước tính mỗi năm",
    ranking: {
      label: "Vị trí của bạn",
      bands: {
        bottom:
          "Thấp hơn mức chúng tôi thường thấy. Các nhà máy chúng tôi làm việc đạt màu lần đầu từ khoảng 80% đến 95%. Thu hẹp khoảng cách này là khoản tiết kiệm lớn nhất của bạn.",
        middle:
          "Ở mức trung bình. Các nhà máy chúng tôi làm việc đạt màu lần đầu từ khoảng 80% đến 95%. Nhà máy tốt nhất đạt 95% trở lên.",
        top:
          "Gần nhóm dẫn đầu. Bạn thuộc nhóm nhà máy tốt nhất chúng tôi từng thấy. Cơ hội nằm ở việc giữ mức này với màu mới và brand mới.",
      },
      valueLineTemplate: "Mỗi điểm tiến gần 95% có giá trị khoảng {value} mỗi năm.",
      zones: { bottom: "Dưới 80%", middle: "80% đến 95%", top: "Từ 95% trở lên" },
    },
    annualRedyedKgLabel: "Lượng nguyên liệu phải nhuộm lại mỗi năm",
    savingsHeading: "Mức tiết kiệm Color Brain có thể mang lại",
    savingsLabels: {
      low: "Thấp",
      expected: "Kỳ vọng",
      high: "Cao",
    },
    savingsFootnote:
      "Ước tính dựa trên việc giảm khoảng một phần ba lượng nhuộm lại, số liệu bạn nhập và mức chi phí phổ biến. Đây là ước tính, không phải báo giá.",
    rftBandHeadlines: {
      below_85: "Chi phí nhuộm lại của bạn đang cao hơn phần lớn các nhà máy khác.",
      mid_85_to_95:
        "Bạn đang ở mức tương đương phần lớn các nhà máy, nhưng vẫn còn khoản tiết kiệm đáng kể chưa khai thác. Chúng tôi có thể giúp bạn đạt được điều đó!",
      above_95:
        "Bạn đang dẫn trước phần lớn các nhà máy. Mỗi điểm phần trăm cải thiện thêm vẫn mang lại giá trị rõ rệt.",
    },
  },
  reportForm: {
    heading: "Nhận báo cáo chi phí nhuộm lại đầy đủ",
    subheading:
      "Báo cáo PDF phân tích chi phí nhuộm lại đến từ đâu và bạn có thể tiết kiệm bao nhiêu khi cắt giảm.",
    fields: {
      nameLabel: "Họ và tên",
      companyLabel: "Công ty",
      emailLabel: "Email",
      mobileLabel: "Số điện thoại di động",
      mobileOptionalHint: "(không bắt buộc)",
      referralSourceLabel: "Bạn biết đến chúng tôi qua đâu?",
      otherReferralLabel: "Nguồn bạn biết đến chúng tôi",
    },
    referralOptions: {
      google: "Google",
      ai_assistant: "ChatGPT hoặc công cụ AI khác",
      linkedin: "LinkedIn",
      website: "Website Color Brain",
      referral: "Được giới thiệu",
      other: "Khác",
    },
    privacyAssurance:
      "Số liệu của bạn chỉ dùng để tạo báo cáo. Chúng tôi không bao giờ chia sẻ hay bán dữ liệu của bạn.",
    consentText:
      "Tôi đồng ý để Color Brain liên hệ với tôi về báo cáo này.",
    privacyLinkLabel: "Thông báo bảo mật",
    submitButton: "Gửi báo cáo cho tôi",
    submittingButton: "Đang gửi...",
    submitError:
      "Đã có lỗi xảy ra. Vui lòng thử lại hoặc gửi email tới info@colorbrain.co.",
    invalidEmailError: "Vui lòng nhập địa chỉ email hợp lệ.",
    submitted: {
      eyebrow: "Đã gửi báo cáo",
      heading: "Báo cáo của bạn đang được gửi tới.",
      body: "Bước tiếp theo: một cuộc gọi 15 phút với Luis để cùng xem qua báo cáo của bạn.",
      bookCallButton: "Đặt lịch gọi với Luis",
      followUpNote: "Luis sẽ liên hệ với bạn trong vòng 24 giờ.",
    },
  },
  partner: {
    stepLabel: "Bước 1: Sản lượng sản xuất",
    heading: "Làm việc với các nhà máy nhuộm? Hãy hợp tác cùng chúng tôi.",
    body: "Color Brain giúp các nhà máy giảm chi phí, giảm lãng phí và tăng sản lượng bằng cách cắt giảm nhuộm lại. Nếu bạn làm việc với các nhà máy nhuộm với vai trò đại lý, brand, công ty thương mại hoặc nhà máy cấp 1 (Tier-1), chúng tôi muốn trao đổi với bạn.",
    companyTypeLabel: "Công ty bạn hoạt động trong lĩnh vực nào?",
    companyTypeOptions: {
      agent_or_sourcing: "Đại lý hoặc tìm nguồn hàng",
      brand: "Thương hiệu",
      trading_company: "Công ty thương mại",
      tier1_factory: "Nhà máy cấp 1 (Tier-1)",
      other: "Khác",
    },
    otherCompanyTypeLabel: "Lĩnh vực hoạt động của công ty bạn",
    consentText: "Tôi đồng ý để Color Brain liên hệ với tôi.",
    submitButton: "Liên hệ với chúng tôi",
    submittingButton: "Đang gửi...",
    submitted: {
      heading: "Cảm ơn bạn, chúng tôi sẽ sớm liên hệ.",
      body: "Luis sẽ liên hệ với bạn trong vòng 24 giờ.",
    },
  },
  assessment: {
    eyebrow: "Đánh giá tại xưởng miễn phí",
    heading: "Đánh giá màu tại xưởng miễn phí",
    whatItIs:
      "Một buổi đến thăm miễn phí từ 2 giờ trở lên tại phòng lab và xưởng của bạn, vào ngày sản xuất. Luis (CEO), Ken (CTO) và Kevin (chuyên gia nhà máy) sẽ đến.",
    whatYouGetLabel: "Bạn nhận được gì",
    whatYouGet:
      "Báo cáo kết quả bằng văn bản trong 2 ngày: sửa màu tốn bạn bao nhiêu, có thể bắt đầu từ đâu, còn thiếu gì và khoản tiết kiệm ước tính. Nếu phù hợp, một đề xuất thí điểm.",
    detailsToggleLabel: "Chi tiết buổi đánh giá",
    detailsToggleHint: "3 mục",
    details: [
      {
        title: "Vì sao quan trọng",
        body: "Đội ngũ của bạn hiểu màu. Chúng tôi hiểu dữ liệu đằng sau nó: công thức và kết quả từng mẻ được ghi lại thế nào, và điều đó ảnh hưởng đến kết quả ra sao. Chúng tôi tìm nơi bắt đầu sửa màu và những gì trong dữ liệu đang kìm hãm kết quả. Càng nhiều thời gian, càng nhiều câu hỏi, thông tin và giải pháp.",
      },
      {
        title: "Chúng tôi quan sát gì",
        body: "Một màu đi từ mẫu lab đến sản xuất thế nào, đội ngũ của bạn đo màu ra sao và kết quả được ghi lại thế nào. Chúng tôi cũng xem các hồ sơ sửa màu gần đây.",
      },
      {
        title: "Trước buổi đánh giá",
        body: "Chọn một ngày sản xuất. Chuẩn bị hồ sơ sửa màu gần đây và một người liên hệ ở phòng lab.",
      },
    ],
    bookCallButton: "Đặt lịch gọi với Luis",
    orEmailPrefix: "Hoặc gửi email tới",
  },
  howItWorks: {
    eyebrow: "Cách hoạt động",
    heading: "Cách Color Brain hoạt động",
    steps: [
      {
        title: "Dữ liệu của bạn",
        body: "Chúng tôi đọc các công thức và kết quả màu mà nhà máy của bạn đã có sẵn.",
      },
      {
        title: "Công thức khởi đầu tốt hơn",
        body: "Color Brain gợi ý công thức có khả năng đạt ngay lần đầu cao nhất, dựa trên những mẻ đã đạt trước đây tại nhà máy của bạn.",
      },
      {
        title: "Bắt đầu miễn phí",
        body: "Xem chi phí nhuộm lại mỗi năm trong 2 phút, sau đó đặt lịch đánh giá tại xưởng miễn phí.",
      },
    ],
    ctaButton: "Tính chi phí nhuộm lại của bạn",
  },
  whyColorBrain: {
    heading: "Vì sao chọn Color Brain",
    companyLine:
      "Color Brain giúp các nhà máy cắt giảm chi phí, giảm lãng phí và tăng sản lượng bằng cách giảm nhuộm lại dựa trên chính dữ liệu công thức và sản xuất của nhà máy.",
    learnMoreLabel: "Tìm hiểu thêm tại colorbrain.co",
    proofEyebrow: "Bằng chứng",
    proofText: "Được xây dựng trên hơn 12.000 hồ sơ sản xuất thực tế.",
    recognitionEyebrow: "Ghi nhận",
    recognitions: [
      {
        title: "LaunchPad Elite 8",
        organization: "Footwear Innovation Foundation",
        href: "https://footwearinnovation.com",
      },
      {
        title: "Đề cử Global Change Award",
        organization: "H&M Foundation",
        href: "https://hmfoundation.com/gca/",
      },
    ],
    contactEyebrow: "Liên hệ",
    contactName: "Luis Aloma",
    contactRole: "CEO & Đồng sáng lập, Color Brain",
    contactLinkedinLabel: "Kết nối trên LinkedIn",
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
    privacyNoteLabel: "Thông báo bảo mật",
  },
  privacyNote: {
    heading: "Thông báo bảo mật",
    backToCalculatorLabel: "Quay lại công cụ tính chi phí nhuộm lại",
    sections: [
      {
        title: "Chúng tôi là ai",
        body: 'Color Brain, Corp. ("Color Brain", "chúng tôi") vận hành trang này. Liên hệ: info@colorbrain.co.',
      },
      {
        title: "Thông tin chúng tôi thu thập",
        body: "Các câu trả lời trong công cụ tính (sản lượng sản xuất, chi phí, tỷ lệ RFT và thông tin về nhà máy của bạn) cùng thông tin bạn cung cấp để nhận báo cáo: họ tên, công ty, email, số điện thoại di động và nguồn bạn biết đến chúng tôi.",
      },
      {
        title: "Mục đích thu thập",
        body: "Để tính kết quả, gửi báo cáo, liên hệ với bạn về báo cáo đó và cải thiện dịch vụ của chúng tôi. Chúng tôi không bán dữ liệu của bạn hay dùng cho mục đích quảng cáo.",
      },
      {
        title: "Đối tượng chia sẻ thông tin",
        body: "Chỉ các nhà cung cấp dịch vụ hỗ trợ chúng tôi vận hành trang này và gửi báo cáo, chẳng hạn như dịch vụ email, nhắn tin và lưu trữ đám mây. Họ có thể lưu trữ dữ liệu trên các máy chủ đặt ngoài Việt Nam.",
      },
      {
        title: "Thời gian lưu trữ",
        body: "Tối đa 12 tháng kể từ lần liên hệ gần nhất với bạn, hoặc cho đến khi bạn yêu cầu chúng tôi xóa dữ liệu.",
      },
      {
        title: "Quyền của bạn",
        body: "Bạn có thể yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu của mình, hoặc rút lại sự đồng ý, bằng cách gửi email tới info@colorbrain.co.",
      },
    ],
  },
} as const satisfies RedyeMessages;
