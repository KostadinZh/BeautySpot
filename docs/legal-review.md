# Legal review notes

This is a technical assessment for a Bulgarian demonstration, not legal advice or a compliance certificate. The project does not identify a legal operator, a public domain, real salons or a payment processor. The legal pages are explicitly draft information. Do not launch commercially until the operator supplies the missing facts and obtains appropriate review.

## Scope and decisions

- Bulgarian-language demo, with fictional Sofia and Plovdiv salons. No evidence of targeted users in the US or other countries. Reassess if actual markets change.
- GDPR applies to relevant personal-data processing. Review controller identity and contact, purposes and legal bases, recipients, transfers, retention, rights and complaints before collecting live data. Supabase region and data-processing terms need verification. Keep a processing inventory and incident procedure.
- The site uses local storage for requested demo features and optional Supabase sessions. Optional first-party aggregate analytics is off by default and can be enabled per account at signup or in the profile. It counts signups and demo bookings only. A private per-account daily counter limits abuse. Consent is stored in the browser, and may need a stronger server-side record after legal review. No advertising scripts are installed. Turnstile is optional and needs a provider/privacy review.
- Bulgarian electronic commerce and consumer rules may require trader identification and precontract information. The actual operator, seller of any service, cancellation rights, dispute process and contact details are unknown. No payment or real contract for a salon service is created by the demo.
- EU accessibility rules include e-commerce and exceptions, including some microenterprise services. Actual scope depends on the operator and service. The UI improvements and automated checks do not establish legal compliance. Arrange a keyboard and screen-reader review.
- Registration uses a conservative self-declared month/year age check. The month is not transmitted or stored. The server records only the declaration and versioned terms acknowledgement. It is not proof of age. Bulgarian consent rules for children under 14 and contractual capacity require a lawyer's review. No parental verification flow is provided. Keep live registration disabled until the policy is settled.
- No public user uploads, public reviews or public posting exist. The salon editor is local demo data. Before enabling public content, establish reporting, moderation, copyright notices and an appropriate repeat-infringer process. Check EU platform obligations and trader traceability with counsel if the service becomes a marketplace.
- No subscription, payment, refund or recurring charge exists. Before introducing one, define and display the seller, total price, cancellation and refund terms, applicable withdrawal rights and any exceptions. Provide online cancellation and receipts where required.
- Image files came from the project's Unsplash URLs. The Unsplash license is a starting point. Verify each original photo's license and any recognizable people, logos or property before public commercial use. No release documentation was supplied.

## Primary sources

- GDPR, especially Articles 5, 6, 8, 12–17, 25, 28, 32 and 44 onward: https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng
- Bulgarian Personal Data Protection Act: https://cpdp.bg/en/personal-data-protection-act/
- Bulgarian Electronic Commerce Act: https://www.mtc.government.bg/sites/default/files/documents/2024-05/Закон%20за%20електронната%20търговия.pdf
- Bulgarian consumer regulator guidance: https://kzp.bg/bg/potrebiteli/good-to-know/online-shopping
- ePrivacy Directive: https://eur-lex.europa.eu/legal-content/BG-EN/TXT/?uri=CELEX%3A32002L0058
- European Accessibility Act summary: https://eur-lex.europa.eu/legal-content/EN/ALL/?uri=legissum%3A4403933
- Image license and limitations: https://unsplash.com/license and https://help.unsplash.com/en/articles/2612329-releases-and-trademarks
