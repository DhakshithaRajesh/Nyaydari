export type VerificationStatus =
  | "matched"
  | "needs_review"
  | "mismatch"
  | "unreadable";

export type VerificationResult = {
  status: VerificationStatus;
  explanation: string;
};

const checklistByCategory: Record<string, readonly string[]> = {
  rental_property: [
    "Rental or lease agreement",
    "Rent and security-deposit payment records",
    "Written communications with the landlord or property manager",
    "Repair requests, notices, or property-condition records",
  ],
  employment: [
    "Employment agreement or offer letter",
    "Recent payslips or wage records",
    "Work-related notices or communications",
    "Records of hours worked or attendance",
  ],
  consumer: [
    "Receipt, invoice, or order confirmation",
    "Warranty or service terms",
    "Written communications with the seller or service provider",
    "Photos or records documenting the product or service issue",
  ],
  family_domestic_violence: [
    "Marriage certificate or family relationship proof",
    "Medical reports, injury records, or hospital bills",
    "Messages, emails, call logs, or written threats",
    "Income records, bank statements, or expense receipts",
    "Police complaint, FIR, or Protection Officer report",
    "Proof of shared household or residence",
    "Proof of stridhan, jewelry, or withheld personal items",
    "Existing court or maintenance orders",
  ],
  cybercrime: [
    "Bank statements or unauthorized transaction records",
    "Screenshots of fraudulent messages, websites, or profiles",
    "Account recovery notices, emails, or device alerts",
    "Written complaint or acknowledgement from your bank or platform",
    "Identity or account ownership proof",
    "Unauthorized loan, credit card, or tax notices",
    "Telecom, SIM, or device compromise records",
  ],
};

type DocumentRule = {
  label: string;
  indicators: readonly RegExp[];
  minimumIndicators?: number;
  requiredIndicators?: readonly number[];
};

const rulesByCategory: Record<string, Record<string, DocumentRule>> = {
  rental_property: {
    "Rental or lease agreement": {
      label: "rental agreement",
      requiredIndicators: [0],
      indicators: [
        /\b(?:rental|lease|tenancy)\s+agreement\b|\b(?:lease|tenancy)\s+contract\b/i,
        /\b(?:landlord|lessor)\b/i,
        /\b(?:tenant|lessee|renter)\b/i,
        /\b(?:monthly rent|security deposit|rental period|lease term|property address)\b/i,
      ],
    },
    "Rent and security-deposit payment records": {
      label: "rental payment record",
      minimumIndicators: 3,
      requiredIndicators: [0, 2],
      indicators: [
        /\b(?:transaction|payment|receipt|transfer|upi|bank reference|transaction id)\b/i,
        /\b(?:amount|paid|payment date|date of payment|total)\b/i,
        /\b(?:security deposit|rental deposit|rent|tenancy)\b/i,
        /\b(?:landlord|property manager|tenant|rental property)\b/i,
      ],
    },
    "Written communications with the landlord or property manager": {
      label: "communication with a landlord or property manager",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:dear|from:|to:|subject:|message|email|whatsapp)\b/i,
        /\b(?:landlord|property manager|tenant|renter)\b/i,
        /\b(?:requested|replied|responded|please|regarding|following up)\b/i,
      ],
    },
    "Repair requests, notices, or property-condition records": {
      label: "property repair or condition record",
      requiredIndicators: [0],
      indicators: [
        /\b(?:repair|maintenance|inspection|condition report|damage|leak|mould|mold)\b/i,
        /\b(?:property|apartment|house|rental|tenant|landlord)\b/i,
        /\b(?:reported|request|notice|photograph|before|after|issue)\b/i,
      ],
    },
  },
  employment: {
    "Employment agreement or offer letter": {
      label: "employment agreement or offer letter",
      requiredIndicators: [0],
      indicators: [
        /\b(?:employment|appointment|offer)\s+(?:agreement|letter)\b|\bterms of employment\b/i,
        /\b(?:employer|company|employee|candidate)\b/i,
        /\b(?:position|job title|role|joining date|start date)\b/i,
        /\b(?:salary|wage|compensation|work location|notice period)\b/i,
      ],
    },
    "Recent payslips or wage records": {
      label: "salary or wage record",
      minimumIndicators: 3,
      requiredIndicators: [0],
      indicators: [
        /\b(?:salary|wage|payroll|payslip|pay slip|earnings)\b/i,
        /\b(?:employee name|employee id|employee number|staff id)\b/i,
        /\b(?:employer|company|pay period|salary period|month of)\b/i,
        /\b(?:net pay|gross pay|deduction|amount paid|payment date)\b/i,
      ],
    },
    "Work-related notices or communications": {
      label: "employment-related communication",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:email|message|letter|notice|communication|from:|to:|subject:)\b/i,
        /\b(?:employer|employee|manager|human resources|hr department)\b/i,
        /\b(?:resignation|termination|salary|workplace|employment|attendance)\b/i,
      ],
    },
    "Records of hours worked or attendance": {
      label: "work-hours or attendance record",
      requiredIndicators: [0],
      indicators: [
        /\b(?:attendance|timesheet|time sheet|working hours|hours worked|clock in|clock out)\b/i,
        /\b(?:employee|staff|worker|employer|company)\b/i,
        /\b(?:date|shift|total hours|overtime|present|absent)\b/i,
      ],
    },
  },
  consumer: {
    "Receipt, invoice, or order confirmation": {
      label: "purchase invoice or receipt",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:invoice|tax invoice|receipt|order confirmation|purchase order)\b/i,
        /\b(?:seller|merchant|store|supplier|vendor)\b/i,
        /\b(?:invoice number|receipt number|order number|transaction id)\b/i,
        /\b(?:product|item|description|quantity|total amount|purchase date)\b/i,
      ],
    },
    "Warranty or service terms": {
      label: "warranty or service terms",
      requiredIndicators: [0],
      indicators: [
        /\b(?:warranty|guarantee|service terms|terms and conditions|service plan)\b/i,
        /\b(?:coverage|covered|exclusions|repair|replacement|valid until)\b/i,
        /\b(?:product|service|manufacturer|provider|customer)\b/i,
      ],
    },
    "Written communications with the seller or service provider": {
      label: "communication with a seller or service provider",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:email|message|letter|complaint|from:|to:|subject:)\b/i,
        /\b(?:seller|merchant|service provider|customer support|company)\b/i,
        /\b(?:refund|return|replacement|defect|service|request|response)\b/i,
      ],
    },
    "Photos or records documenting the product or service issue": {
      label: "product or service issue record",
      requiredIndicators: [0],
      indicators: [
        /\b(?:product complaint|defective|damaged|faulty|not working|service issue)\b/i,
        /\b(?:product|item|service|model|serial number)\b/i,
        /\b(?:reported|issue|damage|description|date|photograph|photo)\b/i,
      ],
    },
  },
  family_domestic_violence: {
    "Marriage certificate or family relationship proof": {
      label: "marriage or family relationship proof",
      requiredIndicators: [0],
      indicators: [
        /\b(?:marriage certificate|marriage registration|certificate of marriage|nikahnama|family certificate|birth certificate|legal heir|ration card|family id)\b/i,
        /\b(?:spouse|husband|wife|bride|groom|married|date of marriage|shared household|domestic relationship)\b/i,
        /\b(?:registrar|registration number|certificate number|parents|dependent|son|daughter|father|mother)\b/i,
      ],
    },
    "Medical reports, injury records, or hospital bills": {
      label: "medical or injury record",
      requiredIndicators: [0],
      indicators: [
        /\b(?:medical report|injury report|discharge summary|hospital bill|mlc|medico-legal|prescription|emergency room|opd|outpatient)\b/i,
        /\b(?:patient|doctor|physician|hospital|clinic|treatment|diagnosis|medical officer)\b/i,
        /\b(?:injury|injuries|bruise|bruises|fracture|assault|swelling|examination|admission date|medical expenses)\b/i,
      ],
    },
    "Messages, emails, call logs, or written threats": {
      label: "threatening or abusive communication",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:message|text message|email|whatsapp|sms|call log|chat|voice note|voicemail)\b|\b(?:from|to|subject):/i,
        /\b(?:threat|threaten|threatening|abuse|abusive|harass|harassment|intimidat\w*|domestic|hurt|hit|slap|beat|kick\w*\s+out|leave the house|dowry|stridhan|maintenance)\b/i,
        /\b(?:date|sent|received|husband|wife|spouse|partner|in-laws|mother-in-law|father-in-law|family)\b/i,
      ],
    },
    "Income records, bank statements, or expense receipts": {
      label: "income, bank, or household expense record",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:bank statement|account statement|income tax|itr|form 16|salary slip|payslip|pension|expense receipt|school fee|tuition fee|utility bill|electricity bill|rent receipt|grocery bill|medical bill)\b/i,
        /\b(?:opening balance|closing balance|gross income|net pay|taxable income|monthly expense|maintenance|alimony|household|dependent|child care|school fees|medicines)\b/i,
        /\b(?:account number|statement period|assessment year|financial year|amount paid|balance|date|employer|spouse|child|parent)\b/i,
      ],
    },
    "Police complaint, FIR, or Protection Officer report": {
      label: "police complaint, FIR, or Protection Officer report",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:fir|first information report|police complaint|non-cognizable|nc report|gd entry|general diary|domestic incident report|\bdir\b|protection officer|one stop centre|women helpline|181)\b/i,
        /\b(?:police station|complaint number|fir number|sho|magistrate|protection officer|shelter home|domestic violence|dowry|harassment|assault|maintenance)\b/i,
        /\b(?:complainant|respondent|reported|filed|date|acknowledg\w*|signed)\b/i,
      ],
    },
    "Proof of shared household or residence": {
      label: "shared household or residence proof",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:shared household|residence proof|address proof|ration card|utility bill|electricity bill|water bill|gas bill|rental agreement|lease agreement|tenancy agreement|property deed|voter id|aadhaar|domicile)\b/i,
        /\b(?:address|residence|residing|household|flat|apartment|house|tenant|owner|joint|marital home)\b/i,
        /\b(?:date|period|bill number|consumer number|meter|spouse|husband|wife|family|issued)\b/i,
      ],
    },
    "Proof of stridhan, jewelry, or withheld personal items": {
      label: "proof of stridhan, jewelry, or withheld personal items",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:stridhan|streedhan|jewelry|jewellery|gold|ornament\w*|wedding gift\w*|dowry list|list of articles|passport|educational certificate\w*|degree certificate|original certificate\w*|personal item\w*)\b/i,
        /\b(?:receipt|invoice|bill|list|inventory|photograph|photo|marriage|wedding|withheld|retained|refus\w*\s+to\s+return|copy|serial|hallmark|carat|grams?)\b/i,
        /\b(?:spouse|husband|wife|in-laws|mother-in-law|father-in-law|value|amount|weight|date|name|issued)\b/i,
      ],
    },
    "Existing court or maintenance orders": {
      label: "court or maintenance order",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:court order|interim order|maintenance order|protection order|residence order|family court|magistrate|judicial order|ex[\s-]?parte order|decree|judgment|order sheet)\b/i,
        /\b(?:maintenance|alimony|interim|protection|residence|domestic violence|section 125|section 144|bnss|pwdva|directed|ordered|pay|monthly)\b/i,
        /\b(?:case number|petition|crl\.?m|mc no|hon'ble|judge|magistrate|petitioner|respondent|dated|date|signed)\b/i,
      ],
    },
  },
  cybercrime: {
    "Bank statements or unauthorized transaction records": {
      label: "bank statement or unauthorized transaction record",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:bank statement|account statement|transaction record|transaction alert|upi|imps|neft|rtgs|card statement|net banking)\b/i,
        /\b(?:unauthorized|unauthorised|disputed|fraud|fraudulent|scam|unknown merchant|suspicious transaction|chargeback|compromised|debited without|stolen)\b/i,
        /\b(?:transaction id|utr|rrn|reference number|account number|amount|balance|beneficiary|debited|transfer)\b/i,
      ],
    },
    "Screenshots of fraudulent messages, websites, or profiles": {
      label: "fraudulent message, website, or profile record",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:phishing|scam|fraudulent|fake profile|fake account|impersonation|cloned|spoofed|morph\w*|blackmail|sextortion|extortion|kyc\s+(?:update|blocked|suspended)|account\s+(?:will be )?blocked|urgent\s+cash|lottery\s+prize|task\s+scam)\b/i,
        /\b(?:screenshot|sms|message|email|website|link|https?:\/\/|social media|profile|username|whatsapp|telegram|instagram|facebook)\b/i,
        /\b(?:otp|qr code|upi|payment|threat|harass|money|account|click|verify|link|dm|direct message)\b/i,
      ],
    },
    "Account recovery notices, emails, or device alerts": {
      label: "account security or recovery notice",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:password reset|password changed|recovery email|recovery phone|security alert|login alert|suspicious login|new sign-in|unrecognized device|sign-in attempt|two-factor|2fa|authenticator|sim swap|email changed|phone number changed|locked out)\b/i,
        /\b(?:account|email|device|ip address|location|unauthorized access|unauthorised access|compromised|hacked|session)\b/i,
        /\b(?:from|to|subject):|\b(?:date|time|verify|secure your account|if this was not you|not you|alert|notice|security team|support)\b/i,
      ],
    },
    "Written complaint or acknowledgement from your bank or platform": {
      label: "cybercrime, bank, or platform complaint acknowledgement",
      minimumIndicators: 3,
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:complaint|acknowledgement|acknowledgment|ticket number|reference number|case id|grievance|fir|ncrp|1930|cybercrime\.gov\.in|dispute form|chargeback)\b/i,
        /\b(?:bank|cyber|cybercrime|police|platform|support|portal|fraud department|nodal officer|freeze account)\b/i,
        /\b(?:reported|submitted|date|unauthorized|unauthorised|transaction|account|under review|registered)\b/i,
      ],
    },
    "Identity or account ownership proof": {
      label: "identity or account ownership proof",
      requiredIndicators: [0],
      indicators: [
        /\b(?:aadhaar|pan card|passport|voter id|driving licen[cs]e|account ownership|registered mobile|registered email|kyc document|domain ownership|profile id)\b/i,
        /\b(?:holder|owner|name|verified|linked to|registered|issued by|account number|id number)\b/i,
        /\b(?:identity|address|date of birth|email|mobile|phone|account|username)\b/i,
      ],
    },
    "Unauthorized loan, credit card, or tax notices": {
      label: "unauthorized loan, credit card, or tax notice",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:loan|credit card|cibil|credit report|credit bureau|equifax|experian|crif|tax notice|income tax|it notice|digital wallet|instant loan|personal loan|emi)\b/i,
        /\b(?:unauthorized|unauthorised|fraud|fraudulent|not applied|never opened|never authorized|identity theft|sanctioned|disbursed|overdue|statement|notice|alert|inquiry|enquiry)\b/i,
        /\b(?:pan|aadhaar|account number|loan account|card number|assessment year|amount|balance|due|date|lender|bank|nbfc)\b/i,
      ],
    },
    "Telecom, SIM, or device compromise records": {
      label: "telecom, SIM, or device compromise record",
      requiredIndicators: [0, 1],
      indicators: [
        /\b(?:sim swap|duplicate sim|sim replacement|port[\s-]?out|e-?sim|cdr|call detail record\w*|isp log\w*|ip log\w*|remote[\s-]?access|anydesk|teamviewer|rustdesk|malware|spyware|stalkerware|imei|device log\w*)\b/i,
        /\b(?:telecom|carrier|network|mobile number|sim|device|phone|handset|ip address|session|connection|unauthorized|unauthorised|deactivated|no signal|installed|access)\b/i,
        /\b(?:date|time|timestamp|duration|location|tower|subscriber|provider|airtel|jio|vi|bsnl|log|ticket|request|serial)\b/i,
      ],
    },
  },
};

const unrelatedDocumentRules: readonly DocumentRule[] = [
  {
    label: "bank statement",
    indicators: [
      /\b(?:bank statement|account statement|statement period)\b/i,
      /\b(?:opening balance|closing balance|account number|available balance)\b/i,
      /\b(?:debit|credit|withdrawal|deposit|transaction date)\b/i,
    ],
  },
  {
    label: "medical record",
    indicators: [
      /\b(?:medical report|patient|diagnosis|clinical|hospital)\b/i,
      /\b(?:doctor|physician|prescription|treatment|medical record)\b/i,
    ],
  },
];

function indicatorCount(text: string, indicators: readonly RegExp[]) {
  return indicators.reduce(
    (count, indicator) => count + Number(indicator.test(text)),
    0,
  );
}

function hasRuleEvidence(rule: DocumentRule, text: string) {
  const requiredIndicators = rule.minimumIndicators ?? 2;
  const hasRequiredIndicators = (rule.requiredIndicators ?? []).every((index) =>
    rule.indicators[index].test(text),
  );
  return (
    indicatorCount(text, rule.indicators) >= requiredIndicators &&
    hasRequiredIndicators
  );
}

export function isSupportedDocumentType(category: string, documentType: string) {
  if (!Object.prototype.hasOwnProperty.call(checklistByCategory, category)) {
    return false;
  }
  return checklistByCategory[category].includes(documentType);
}

export function verifyDocumentType(
  category: string,
  documentType: string,
  text: string,
): VerificationResult {
  if (!text.trim()) {
    return {
      status: "unreadable",
      explanation: "The PDF has no extractable text. Upload a text-based PDF or review the file yourself.",
    };
  }

  const categoryRules = Object.prototype.hasOwnProperty.call(
    rulesByCategory,
    category,
  )
    ? rulesByCategory[category]
    : undefined;
  const requestedRule =
    categoryRules &&
    Object.prototype.hasOwnProperty.call(categoryRules, documentType)
      ? categoryRules[documentType]
      : undefined;
  if (!requestedRule) {
    return {
      status: "needs_review",
      explanation: "The requested checklist type could not be verified. Please review the document yourself.",
    };
  }

  const requestedMatches = hasRuleEvidence(requestedRule, text);
  if (requestedMatches) {
    return {
      status: "matched",
      explanation: `The extracted text contains several indicators associated with a ${requestedRule.label}. This is a preliminary type match only.`,
    };
  }

  const otherRules = [
    ...Object.entries(rulesByCategory).flatMap(([ruleCategory, rules]) =>
      Object.entries(rules)
        .filter(
          ([otherType]) =>
            ruleCategory !== category || otherType !== documentType,
        )
        .map(([, rule]) => rule),
    ),
    ...unrelatedDocumentRules,
  ];
  const likelyOtherType = otherRules.find(
    (rule) => hasRuleEvidence(rule, text),
  );

  if (likelyOtherType && !requestedMatches) {
    return {
      status: "mismatch",
      explanation: `The extracted text appears more consistent with a ${likelyOtherType.label} than the requested ${requestedRule.label}. Please review or replace the file.`,
    };
  }

  return {
    status: "needs_review",
    explanation: `Some text was extracted, but it does not provide enough indicators to determine whether this is a ${requestedRule.label}. Please review it yourself.`,
  };
}
