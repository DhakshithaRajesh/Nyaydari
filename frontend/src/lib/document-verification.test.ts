import assert from "node:assert/strict";
import test from "node:test";
import {
  isSupportedDocumentType,
  verifyDocumentType,
} from "./document-verification.ts";
import { calculateDocumentReadiness } from "./document-readiness.ts";

test("validates a checklist document against its complaint category", () => {
  assert.equal(
    isSupportedDocumentType("rental_property", "Rental or lease agreement"),
    true,
  );
  assert.equal(
    isSupportedDocumentType("consumer", "Rental or lease agreement"),
    false,
  );
  assert.equal(
    isSupportedDocumentType("employment", "Recent payslips or wage records"),
    true,
  );
  assert.equal(
    isSupportedDocumentType("consumer", "Receipt, invoice, or order confirmation"),
    true,
  );
  assert.equal(
    isSupportedDocumentType(
      "family_domestic_violence",
      "Marriage certificate or family relationship proof",
    ),
    true,
  );
  assert.equal(
    isSupportedDocumentType(
      "cybercrime",
      "Screenshots of fraudulent messages, websites, or profiles",
    ),
    true,
  );
  assert.equal(isSupportedDocumentType("other", "Rental or lease agreement"), false);
  assert.equal(isSupportedDocumentType("__proto__", "__proto__"), false);
});

test("recognizes a rental agreement from multiple indicators", () => {
  const result = verifyDocumentType(
    "rental_property",
    "Rental or lease agreement",
    "Rental agreement between landlord and tenant. Property address is 8 Main Road. Monthly rent and security deposit are listed for the lease term.",
  );

  assert.equal(result.status, "matched");
  assert.match(result.explanation, /preliminary type match/i);
});

test("flags a bank statement as a mismatch for a rental agreement", () => {
  const result = verifyDocumentType(
    "rental_property",
    "Rental or lease agreement",
    "Bank statement for account number 1234. Statement period: June. Opening balance 500 and closing balance 300. Debit and credit transactions are listed by date.",
  );

  assert.equal(result.status, "mismatch");
  assert.match(result.explanation, /bank statement/i);
});

test("matches a security-deposit receipt using payment and rental indicators", () => {
  const result = verifyDocumentType(
    "rental_property",
    "Rent and security-deposit payment records",
    "Payment receipt. Transaction ID UPI-44. Amount paid: 20,000. Payment date: 4 June. Security deposit for rental property paid to landlord.",
  );

  assert.equal(result.status, "matched");
});

test("sends an ambiguous payment record for manual review", () => {
  const result = verifyDocumentType(
    "rental_property",
    "Rent and security-deposit payment records",
    "Payment transaction dated 4 June. Amount paid: 20,000.",
  );

  assert.equal(result.status, "needs_review");
});

test("matches a salary slip using employment and pay-period indicators", () => {
  const result = verifyDocumentType(
    "employment",
    "Recent payslips or wage records",
    "Payslip. Employee ID 45. Employer: Example Company. Salary period: June. Net pay 50,000 after deductions.",
  );

  assert.equal(result.status, "matched");
});

test("matches a consumer purchase invoice from multiple indicators", () => {
  const result = verifyDocumentType(
    "consumer",
    "Receipt, invoice, or order confirmation",
    "Tax invoice. Seller: Example Store. Invoice number 123. Product: Desk lamp. Purchase date 4 June. Total amount 2,500.",
  );

  assert.equal(result.status, "matched");
});

test("returns a mismatch for a strongly unrelated document", () => {
  const result = verifyDocumentType(
    "consumer",
    "Receipt, invoice, or order confirmation",
    "Medical report for patient A. Diagnosis and treatment were provided by the hospital physician.",
  );

  assert.equal(result.status, "mismatch");
});

test("marks empty and very short text as needing review or unreadable conservatively", () => {
  assert.equal(
    verifyDocumentType(
      "employment",
      "Recent payslips or wage records",
      "   ",
    ).status,
    "unreadable",
  );
  assert.equal(
    verifyDocumentType(
      "employment",
      "Recent payslips or wage records",
      "Payment",
    ).status,
    "needs_review",
  );
});

test("matches a marriage certificate for family and domestic violence", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Marriage certificate or family relationship proof",
    "Certificate of marriage issued by the registrar. Husband and wife date of marriage 10 May. Registration number 9981.",
  );

  assert.equal(result.status, "matched");
});

test("matches a threatening message record for family and domestic violence", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Messages, emails, call logs, or written threats",
    "WhatsApp message received from spouse: Leave the house or I will hurt you. Threats sent on 12 June.",
  );

  assert.equal(result.status, "matched");
});

test("matches a threatening email with header fields for family and domestic violence", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Messages, emails, call logs, or written threats",
    "From: spouse@example.com Subject: Warning I will kick you out and hurt you if you do not bring dowry money.",
  );

  assert.equal(result.status, "matched");
});

test("matches a Police complaint or Protection Officer report for family and domestic violence", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Police complaint, FIR, or Protection Officer report",
    "Domestic Incident Report filed with the Protection Officer on 14 May regarding domestic violence and harassment. Complaint number 2026-114.",
  );

  assert.equal(result.status, "matched");
});

test("matches an unauthorized transaction record for cybercrime", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Bank statements or unauthorized transaction records",
    "Bank statement showing unauthorized debit UPI transfer. Transaction ID 445566. Account number 1234. Amount 15,000.",
  );

  assert.equal(result.status, "matched");
});

test("does not false-match an ordinary bank statement as unauthorized cybercrime transactions", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Bank statements or unauthorized transaction records",
    "Bank statement for April. Account number 1234. Debit 500 at grocery store. Balance 12,000. Date 05 April.",
  );

  assert.notEqual(result.status, "matched");
});

test("matches a fraudulent message screenshot for cybercrime", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Screenshots of fraudulent messages, websites, or profiles",
    "Screenshot of phishing SMS link requesting OTP and KYC update to avoid account block.",
  );

  assert.equal(result.status, "matched");
});

test("does not false-match a normal email containing a URL as a fraudulent screenshot", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Screenshots of fraudulent messages, websites, or profiles",
    "Email newsletter with link https://example.com/updates for your account settings and weekly message.",
  );

  assert.notEqual(result.status, "matched");
});

test("does not confuse a phishing OTP SMS with an account recovery alert", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Account recovery notices, emails, or device alerts",
    "SMS phishing alert: share your OTP immediately to keep your account active and verify your KYC.",
  );

  assert.notEqual(result.status, "matched");
});

test("matches an account recovery security alert with email headers", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Account recovery notices, emails, or device alerts",
    "From: security@example.com Subject: New sign-in from unrecognized device. Unauthorized access detected on your account. If this was not you, secure your account.",
  );

  assert.equal(result.status, "matched");
});

test("matches identity or account ownership proof for cybercrime", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Identity or account ownership proof",
    "PAN card and registered email ownership record linked to account holder name for identity verification.",
  );

  assert.equal(result.status, "matched");
});

test("matches shared household or residence proof for family and domestic violence", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Proof of shared household or residence",
    "Electricity bill showing shared household residential address, consumer number 88210, billing period May 2026.",
  );

  assert.equal(result.status, "matched");
});

test("matches proof of stridhan, jewelry, or withheld personal items", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Proof of stridhan, jewelry, or withheld personal items",
    "Gold jewelry purchase invoice and wedding list of articles (stridhan) showing 45 grams hallmark ornaments withheld by in-laws.",
  );

  assert.equal(result.status, "matched");
});

test("matches existing court or maintenance orders", () => {
  const result = verifyDocumentType(
    "family_domestic_violence",
    "Existing court or maintenance orders",
    "Family Court interim maintenance order directed respondent to pay monthly maintenance under section 144 BNSS. Case number MC 112/2026.",
  );

  assert.equal(result.status, "matched");
});

test("matches unauthorized loan, credit card, or tax notices for cybercrime", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Unauthorized loan, credit card, or tax notices",
    "CIBIL credit report alert showing unauthorized instant personal loan account opened fraudulently using PAN details.",
  );

  assert.equal(result.status, "matched");
});

test("does not false-match an ordinary tax or store receipt as an unauthorized loan notice", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Unauthorized loan, credit card, or tax notices",
    "Store invoice for coffee machine paid via debit card on 10 June. Total amount 4,500.",
  );

  assert.notEqual(result.status, "matched");
});

test("matches telecom, SIM, or device compromise records for cybercrime", () => {
  const result = verifyDocumentType(
    "cybercrime",
    "Telecom, SIM, or device compromise records",
    "Telecom carrier notice confirming unauthorized SIM swap and duplicate SIM replacement on mobile number. Date 14 June, ticket 99812.",
  );

  assert.equal(result.status, "matched");
});

test("readiness counts only matched document types and retains the full denominator", () => {
  const result = calculateDocumentReadiness(
    ["Agreement", "Payment proof", "Email", "Repair record", "Notice"],
    [
      {
        documentType: "Agreement",
        uploadStatus: "received",
        verificationStatus: "matched",
      },
      {
        documentType: "Payment proof",
        uploadStatus: "received",
        verificationStatus: "needs_review",
      },
      {
        documentType: "Email",
        uploadStatus: "received",
        verificationStatus: "mismatch",
      },
      {
        documentType: "Repair record",
        uploadStatus: "received",
        verificationStatus: "unreadable",
      },
      {
        documentType: "Notice",
        uploadStatus: "rejected",
        verificationStatus: "matched",
      },
    ],
  );

  assert.equal(result.percentage, 20);
  assert.equal(result.denominator, 5);
  assert.deepEqual(result.documents, {
    matched: ["Agreement"],
    needsReview: ["Payment proof"],
    mismatch: ["Email"],
    unreadable: ["Repair record"],
    missing: ["Notice"],
  });
});

test("counts mismatched uploads separately even when another upload matches that checklist item", () => {
  const result = calculateDocumentReadiness(
    ["Rental or lease agreement", "Rent records"],
    [
      {
        documentType: "Rental or lease agreement",
        name: "lease.pdf",
        uploadStatus: "received",
        verificationStatus: "matched",
      },
      {
        documentType: "Rental or lease agreement",
        name: "statement.pdf",
        uploadStatus: "received",
        verificationStatus: "mismatch",
      },
    ],
  );

  assert.equal(result.percentage, 50);
  assert.equal(result.matched, 1);
  assert.equal(result.mismatch, 1);
  assert.deepEqual(result.documents.mismatch, [
    "Rental or lease agreement (statement.pdf)",
  ]);
  assert.deepEqual(result.documents.missing, ["Rent records"]);
});

test("does not produce a readiness percentage when there is no checklist", () => {
  const result = calculateDocumentReadiness([], []);

  assert.equal(result.percentage, null);
  assert.equal(result.denominator, 0);
  assert.equal(result.missing, 0);
});
