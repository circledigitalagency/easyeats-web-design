/**
 * The EasyEats Terms, Conditions and Policies, as supplied (EasyEats_Terms_Conditions_and_Policies_Branded.pdf).
 * This is the current working text, not the final one. The wording is the document's own: when it is corrected,
 * replace this file and the PDF in public/ (see TERMS_PDF in TermsPage.tsx).
 * Section numbers are part of each heading as written in the document.
 */
export type TermsBlock =
  | { t: 'h3' | 'h4' | 'p'; text: string }
  | { t: 'ul' | 'ol'; items: string[] };

export interface Policy {
  id: string;
  title: string;
  blocks: TermsBlock[];
}

export const POLICIES: Policy[] = [
  {
    "id": "terms",
    "title": "Introduction & General Terms & Conditions",
    "blocks": [
      {
        "t": "h3",
        "text": "Part A - Introduction and General Terms"
      },
      {
        "t": "h3",
        "text": "1. Definitions"
      },
      {
        "t": "p",
        "text": "For purposes of these Terms and Conditions:"
      },
      {
        "t": "p",
        "text": "“Customer”, “User”, “you” or “your” means any person who accesses or uses EasyEats to browse available products, place an Order, make payment, arrange delivery or collection, or otherwise interact with the Service."
      },
      {
        "t": "p",
        "text": "“EasyFind”, “we”, “us” or “our” means EasyFind Technologies (Pty) Ltd, registration number 2012/073906/07, the company that operates the EasyEats platform."
      },
      {
        "t": "p",
        "text": "“EasyEats” means the WhatsApp-based food ordering platform operated by EasyFind (Pty) Ltd."
      },
      {
        "t": "p",
        "text": "“Service” means the EasyEats platform and the ordering, payment, communication, delivery, collection and related functionality made available through it."
      },
      {
        "t": "p",
        "text": "“Participating Restaurant” or “Restaurant” means a restaurant, franchise, food-service business or other approved merchant whose products are made available to Customers through EasyEats."
      },
      {
        "t": "p",
        "text": "“Order” means a request submitted by a Customer through EasyEats to purchase goods or services offered by a Participating Restaurant."
      },
      {
        "t": "p",
        "text": "“Payment Service Provider” means an authorised third-party provider used to process payments in connection with an Order."
      },
      {
        "t": "p",
        "text": "“Delivery Provider” means a Participating Restaurant, courier or approved third party responsible for delivering an Order where delivery has been selected."
      },
      {
        "t": "p",
        "text": "“Terms” means these Terms and Conditions together with any policies or notices expressly incorporated into them."
      },
      {
        "t": "h3",
        "text": "2. Introduction and Legal Entity"
      },
      {
        "t": "p",
        "text": "Welcome to EasyEats, a WhatsApp-based food ordering platform operated by EasyFind Technologies (Pty) Ltd. EasyEats enables Customers to:"
      },
      {
        "t": "ul",
        "items": [
          "discover Participating Restaurants available in their area;",
          "browse menus and available products;",
          "place Orders;",
          "make payment through approved Payment Service Providers;",
          "receive Order-related communications and updates; and",
          "arrange delivery or collection where available."
        ]
      },
      {
        "t": "p",
        "text": "These Terms govern your use of EasyEats any they should be read together with :"
      },
      {
        "t": "ul",
        "items": [
          "Privacy Notice;",
          "Cancellation and Refund Policy;",
          "applicable payment terms;",
          "delivery and collection terms; and",
          "any additional terms or notices specifically presented in connection with a transaction."
        ]
      },
      {
        "t": "p",
        "text": "Nothing contained in these Terms is intended to exclude, restrict or waive any right that a consumer has under applicable South African law, including the Consumer Protection Act 68 of 2008 (“CPA”) or the Electronic"
      },
      {
        "t": "p",
        "text": "Communications and Transactions Act 25 of 2002 (“ECTA”). Because EasyEats operates through WhatsApp, use of the Service is also subject to applicable WhatsApp Business and Meta platform terms, policies and technical requirements. EasyFind will operate EasyEats in accordance with those platform requirements to the extent applicable to the Service. Where changes to WhatsApp or Meta policies affect the availability or operation of a feature, EasyFind may modify or discontinue that feature where reasonably necessary to remain compliant with applicable platform requirements. If there is any conflict between these Terms and a right granted to a consumer by applicable South African law that cannot lawfully be excluded or restricted, the applicable law will prevail."
      },
      {
        "t": "h3",
        "text": "3. Acceptance of the Terms"
      },
      {
        "t": "p",
        "text": "Before completing an Order through EasyEats, you will be given a reasonable opportunity to access and review these Terms and any material policy applicable to the transaction. Where acceptance is required, you must provide an affirmative indication of acceptance before completing the relevant transaction. Acceptance may be provided electronically, including by:"
      },
      {
        "t": "ul",
        "items": [
          "selecting an “I Accept”, “Agree” or similar option;",
          "responding affirmatively through a WhatsApp interaction specifically requesting acceptance; or",
          "using another clear electronic acceptance mechanism made available by EasyEats."
        ]
      },
      {
        "t": "p",
        "text": "Merely receiving communications from EasyEats or browsing available Restaurants or products will not, by itself, constitute acceptance of contractual provisions that require affirmative acceptance under applicable law. EasyFind may retain an electronic record of acceptance, including:"
      },
      {
        "t": "ul",
        "items": [
          "the Customer or account identifier;",
          "the date and time of acceptance;",
          "the version of the Terms accepted; and",
          "the transaction to which the acceptance relates."
        ]
      },
      {
        "t": "p",
        "text": "If you do not accept the applicable Terms, you must not complete the relevant Order. Where the Terms are materially amended, EasyFind may require you to review and accept the revised Terms before continuing to use affected EasyEats functionality or before completing a new Order. Your acceptance of these Terms does not replace or amend any separate terms, policies or conditions applicable to your use of WhatsApp or other third-party services used in connection with EasyEats."
      },
      {
        "t": "h3",
        "text": "4. Important Consumer Protection Notice"
      },
      {
        "t": "p",
        "text": "IMPORTANT: PLEASE READ THESE TERMS CAREFULLY BEFORE PLACING AN ORDER. Certain provisions of these Terms may:"
      },
      {
        "t": "ul",
        "items": [
          "limit or qualify the liability of EasyFind, a Participating Restaurant, a Delivery Provider, a Payment Service Provider, or another service provider;",
          "allocate certain risks or responsibilities to you;",
          "require you to acknowledge particular facts;",
          "explain circumstances in which cancellation, refunds, delivery, or other remedies may be limited;",
          "impose obligations on you when using EasyEats; or",
          "require you to indemnify another party in circumstances permitted by law."
        ]
      },
      {
        "t": "p",
        "text": "Where required by applicable South African consumer law, provisions of this nature will be brought to your attention in a clear and reasonably noticeable manner before you complete the relevant transaction or accept the applicable Terms. You will be given a reasonable opportunity to read and understand such provisions before accepting them. If you do not understand any provision of these Terms, you may contact EasyFind for assistance before accepting the Terms or completing an Order. Nothing in these Terms is intended to exclude, restrict, or waive any right or remedy that may not lawfully be excluded, restricted, or waived under applicable South African law. Where a provision of these Terms conflicts with a mandatory consumer right that cannot lawfully be excluded or limited, the applicable law will prevail."
      },
      {
        "t": "h3",
        "text": "5. Nature of the EasyEats Service"
      },
      {
        "t": "p",
        "text": "EasyEats provides a digital platform that facilitates transactions between Customers and Participating Restaurants. Unless expressly stated otherwise for a particular transaction:"
      },
      {
        "t": "p",
        "text": "Participating Restaurants are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "preparing and supplying the food and other products they offer;",
          "determining the menu items made available through EasyEats;",
          "providing accurate product and menu information;",
          "determining their product prices;",
          "maintaining information regarding product availability;",
          "maintaining their operating hours;",
          "complying with applicable food-safety, health, licensing, and business requirements; and",
          "fulfilling Orders that they have accepted."
        ]
      },
      {
        "t": "p",
        "text": "EasyFind is responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "operating the EasyEats platform;",
          "enabling Customers to discover Participating Restaurants;",
          "displaying menu and product information supplied through the platform;",
          "facilitating electronic Order placement;",
          "providing Order-related communications;",
          "integrating the Service with approved Payment Service Providers;",
          "facilitating delivery or collection coordination where applicable; and",
          "providing customer-support processes made available through EasyEats."
        ]
      },
      {
        "t": "p",
        "text": "Payment processing may be performed by an authorised Payment Service Provider. Delivery may be performed by a Participating Restaurant or an approved Delivery Provider. The respective responsibilities of the Customer, EasyFind, the Participating Restaurant, the Payment Service Provider, and the Delivery Provider are further described in the relevant sections of these Terms."
      },
      {
        "t": "h3",
        "text": "6. Parties Involved in an EasyEats Order"
      },
      {
        "t": "p",
        "text": "An EasyEats transaction may involve separate services provided by different parties. EasyFind operates the EasyEats platform and facilitates the ordering process. The Participating Restaurant supplies the products purchased by the Customer and is responsible for preparing and fulfilling accepted Orders."
      },
      {
        "t": "p",
        "text": "An authorised Payment Service Provider may process electronic payment for an Order. Depending on the fulfilment method selected, delivery may be performed by:"
      },
      {
        "t": "ul",
        "items": [
          "the Participating Restaurant;",
          "an approved third-party Delivery Provider; or",
          "another delivery arrangement clearly identified through EasyEats."
        ]
      },
      {
        "t": "p",
        "text": "The identity of the relevant Participating Restaurant and the available fulfilment options will be presented to the Customer as part of the ordering process. Each party remains responsible for the services it provides, subject to applicable law."
      },
      {
        "t": "h3",
        "text": "7. WhatsApp-Based Service"
      },
      {
        "t": "p",
        "text": "EasyEats is made available primarily through the WhatsApp messaging platform. Your mobile telephone number and associated WhatsApp account may be used to:"
      },
      {
        "t": "ul",
        "items": [
          "identify your interaction with EasyEats;",
          "maintain your EasyEats profile or account where applicable;",
          "associate Orders with you;",
          "provide Order confirmations and status updates;",
          "provide customer support;",
          "facilitate identity or security verification where required; and",
          "communicate with you in accordance with applicable law and EasyFind’s Privacy Notice."
        ]
      },
      {
        "t": "p",
        "text": "Your use of WhatsApp itself remains subject to the applicable terms, policies, and privacy practices of WhatsApp and Meta. EasyFind does not own or control the WhatsApp platform and cannot guarantee the continuous availability of services operated by WhatsApp, Meta, or other third-party platform providers. Where changes to WhatsApp or Meta policies, technical requirements, or platform capabilities affect the operation of EasyEats, EasyFind may reasonably modify, restrict, or discontinue affected functionality where necessary to remain compliant or technically compatible. Personal information processed by EasyFind through EasyEats will be handled in accordance with EasyFind’s Privacy Notice and applicable data-protection laws, including the Protection of Personal Information Act 4 of 2013 (“POPIA”)."
      },
      {
        "t": "h3",
        "text": "8. Geographic and Service Availability"
      },
      {
        "t": "p",
        "text": "EasyEats is available only in geographic areas supported by Participating Restaurants and applicable delivery services. Availability may depend on factors including:"
      },
      {
        "t": "ul",
        "items": [
          "the Customer’s location;",
          "Participating Restaurant locations;",
          "Restaurant operating hours;",
          "Restaurant delivery or service areas;",
          "Delivery Provider availability;",
          "product availability;",
          "network or telecommunications availability; and",
          "technical availability of the EasyEats Service."
        ]
      },
      {
        "t": "p",
        "text": "The Participating Restaurants, menu items, collection options, and delivery options available to a Customer will ordinarily be displayed before an Order is submitted."
      },
      {
        "t": "p",
        "text": "EasyFind may add, change, suspend, or discontinue supported geographic areas, Participating Restaurants, or particular Service features from time to time. Unless required by law or fulfilment has become impossible for reasons outside the reasonable control of the relevant party, such changes will not affect rights and obligations that have already arisen from an accepted Order."
      },
      {
        "t": "h3",
        "text": "9. Electronic Transactions and Communications"
      },
      {
        "t": "p",
        "text": "EasyEats operates electronically through the WhatsApp messaging platform. All customer-facing communications relating to EasyEats will be provided through the Customer’s registered WhatsApp number using EasyEats’ official WhatsApp Business channel. These communications may include:"
      },
      {
        "t": "ul",
        "items": [
          "Order confirmations;",
          "payment status notifications;",
          "Restaurant acceptance or rejection notifications;",
          "preparation status updates;",
          "delivery or collection updates;",
          "cancellation and refund communications;",
          "customer-support communications;",
          "Terms and policy notices;",
          "verification or security-related messages; and",
          "other communications reasonably required to provide the EasyEats Service."
        ]
      },
      {
        "t": "p",
        "text": "Electronic transaction records may include:"
      },
      {
        "t": "ul",
        "items": [
          "the Order or transaction reference;",
          "date and time of the Order;",
          "Participating Restaurant details;",
          "products ordered;",
          "quantities;",
          "prices;",
          "applicable taxes, service fees, or delivery fees;",
          "total amount payable;",
          "payment status;",
          "delivery or collection information;",
          "cancellation or refund information; and",
          "the applicable version of relevant Terms or policies."
        ]
      },
      {
        "t": "p",
        "text": "Where required by applicable law, relevant transaction information will be made available to the Customer through WhatsApp in a form that can reasonably be accessed, retained, or reproduced. Customers are responsible for ensuring that the WhatsApp number used for EasyEats remains active, accessible, and under their control. EasyFind will not request that Customers rely on email for routine EasyEats Order communications where WhatsApp is the designated communication channel."
      },
      {
        "t": "h3",
        "text": "10. Formation of an Order"
      },
      {
        "t": "p",
        "text": "Submitting an Order through EasyEats constitutes a request by the Customer to purchase the selected products from the applicable Participating Restaurant."
      },
      {
        "t": "p",
        "text": "The EasyEats Order process follows this sequence:"
      },
      {
        "t": "p",
        "text": "Payment → Restaurant Acceptance → Order Confirmation The Customer must first complete payment through the approved Payment Service Provider. Successful payment does not, by itself, mean that the Participating Restaurant has accepted the Order. After payment has been successfully processed, the Order is submitted to the Participating Restaurant for acceptance. An Order becomes confirmed and binding once:"
      },
      {
        "t": "ol",
        "items": [
          "payment has been successfully processed;",
          "the Participating Restaurant has accepted the Order; and",
          "the Customer receives an Order confirmation through the official EasyEats WhatsApp Business channel."
        ]
      },
      {
        "t": "p",
        "text": "If payment is successfully processed but the Participating Restaurant does not accept the Order, or the Order cannot otherwise be fulfilled before confirmation, the Customer will be notified through WhatsApp and the payment will be handled in accordance with the applicable Cancellation and Refund Policy. Customers are responsible for reviewing the Order details, including the selected Restaurant, items, quantities, delivery or collection option, delivery address where applicable, and total amount payable before proceeding with payment."
      },
      {
        "t": "h3",
        "text": "11. Pricing Information, Fees and Pricing Errors"
      },
      {
        "t": "p",
        "text": "Participating Restaurants determine the prices of the food and other products they offer through EasyEats. EasyEats will display those products at the same selling price charged by the Participating Restaurant in-store for the applicable item. EasyFind does not add a markup to the Restaurant’s food price. EasyFind may charge the Customer a separate EasyEats service fee for use of the platform and related services. Before the Customer proceeds with payment, EasyEats will clearly display:"
      },
      {
        "t": "ul",
        "items": [
          "the price of each item;",
          "the subtotal for the Order;",
          "the EasyEats service fee;",
          "any applicable delivery fee, where delivery is selected;",
          "any applicable taxes or other lawful charges; and",
          "the total amount payable."
        ]
      },
      {
        "t": "p",
        "text": "All prices and charges will be displayed in South African Rand (ZAR). Where VAT is applicable, EasyEats will display prices and fees in accordance with the Value-Added Tax Act 89 of 1991, including the requirements applicable to VAT-inclusive advertised and quoted prices. If an obvious pricing or system error is identified before the Order is confirmed, the Customer will be informed and given an opportunity, where appropriate, to proceed with the corrected amount or cancel the affected Order. Nothing in this clause limits any statutory consumer right relating to incorrect, misleading, or improperly displayed pricing."
      },
      {
        "t": "h3",
        "text": "12. Allergies, Dietary Requirements and Special Instructions"
      },
      {
        "t": "p",
        "text": "Customers with food allergies, intolerances, religious dietary requirements, or other specific dietary needs should review the available product information before placing an Order."
      },
      {
        "t": "p",
        "text": "Where appropriate, the Customer should obtain confirmation from the Participating Restaurant regarding ingredients, allergens, preparation methods, or dietary suitability before ordering. Where EasyEats allows a Customer to submit special instructions, EasyFind will transmit those instructions to the Participating Restaurant as part of the Order. Submission of a special instruction does not guarantee that the Participating Restaurant can accommodate the request. Participating Restaurants are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "providing accurate ingredient and allergen information;",
          "responding appropriately to dietary queries;",
          "their food preparation processes;",
          "managing the risk of allergen cross-contact where reasonably required; and",
          "determining whether a requested dietary or preparation requirement can safely be accommodated."
        ]
      },
      {
        "t": "p",
        "text": "Nothing in this section excludes or limits any right or liability that may not lawfully be excluded or limited."
      },
      {
        "t": "h3",
        "text": "13. Accuracy of Information"
      },
      {
        "t": "p",
        "text": "EasyFind and Participating Restaurants will take reasonable steps to ensure that information presented through EasyEats is accurate and reasonably up to date. However, certain information may change from time to time, including:"
      },
      {
        "t": "ul",
        "items": [
          "menu availability;",
          "product descriptions;",
          "product images;",
          "prices;",
          "Restaurant operating hours;",
          "delivery availability;",
          "delivery areas; and",
          "estimated preparation or fulfilment times."
        ]
      },
      {
        "t": "p",
        "text": "Customers should review the information presented immediately before confirming an Order. Participating Restaurants are responsible for keeping Restaurant-specific information supplied through EasyEats reasonably accurate and current. Where a material error is identified before an Order is accepted, EasyFind or the relevant Participating Restaurant may contact the Customer to correct the information before the transaction proceeds."
      },
      {
        "t": "h3",
        "text": "14. Changes to These Terms"
      },
      {
        "t": "p",
        "text": "EasyFind may amend these Terms from time to time to reflect changes in:"
      },
      {
        "t": "ul",
        "items": [
          "the EasyEats Service;",
          "applicable legislation or regulation;",
          "regulatory requirements;",
          "WhatsApp or Meta platform requirements;",
          "security requirements;",
          "payment or delivery arrangements; or",
          "legitimate business operations."
        ]
      },
      {
        "t": "p",
        "text": "Each updated version of the Terms will identify its effective date. Where an amendment materially affects Customers’ rights or obligations, EasyFind will take reasonable steps to notify affected Customers through an appropriate communication channel."
      },
      {
        "t": "p",
        "text": "Unless required by law, amended Terms will not retrospectively change the contractual terms applicable to an Order that was accepted before the amended Terms took effect. Continued use of EasyEats after revised Terms take effect may constitute acceptance of the revised Terms where legally appropriate. Where applicable law requires affirmative acceptance of a material change, EasyFind will obtain such acceptance before the relevant revised provision becomes binding on the Customer."
      },
      {
        "t": "h3",
        "text": "15. Order of Precedence"
      },
      {
        "t": "p",
        "text": "These Terms and any applicable policies, notices, or transaction-specific disclosures should be interpreted together where reasonably possible. Where there is a genuine inconsistency, the following order of precedence will apply:"
      },
      {
        "t": "ol",
        "items": [
          "mandatory applicable South African law;",
          "transaction-specific terms or disclosures expressly presented and accepted for the relevant Order;",
          "these Terms and Conditions;",
          "supplementary policies expressly incorporated into these Terms."
        ]
      },
      {
        "t": "h3",
        "text": "16. Policy Version and Effective Date"
      },
      {
        "t": "p",
        "text": "Each published version of these Terms should clearly identify the following: Document: EasyEats Terms and Conditions Operator: EasyFind Technologies (Pty) Ltd Version: [Version Number] Effective Date: [DD Month YYYY] Last Updated: [DD Month YYYY] EasyFind may retain previous versions of these Terms for:"
      },
      {
        "t": "ul",
        "items": [
          "legal purposes;",
          "regulatory compliance;",
          "audit purposes;",
          "dispute resolution;",
          "security investigations; and",
          "internal governance."
        ]
      },
      {
        "t": "p",
        "text": "Where a Customer’s acceptance is electronically recorded, EasyFind should retain sufficient information to determine which version of the Terms applied to that Customer or transaction."
      }
    ]
  },
  {
    "id": "privacy",
    "title": "Privacy Policy",
    "blocks": [
      {
        "t": "h3",
        "text": "1. Purpose and Scope"
      },
      {
        "t": "p",
        "text": "This Privacy Policy explains how EasyFind Technologies (Pty) Ltd (“EasyFind”, “we”, “us” or “our”), as the operator of EasyEats, collects, uses, stores, shares, protects, and otherwise processes personal information. EasyEats operates in South Africa through the WhatsApp messaging platform. EasyFind processes personal information in accordance with the Protection of Personal Information Act 4 of 2013 (“POPIA”), including regulations issued under POPIA. Where a Customer, Franchise Owner, or other authorised requester seeks access to personal information or other records held by EasyFind, the request will be handled in accordance with POPIA and, where applicable, the Promotion of Access to Information Act 2 of 2000 (“PAIA”). This Privacy Policy applies to personal information processed in connection with:"
      },
      {
        "t": "ul",
        "items": [
          "use of the EasyEats WhatsApp ordering service;",
          "restaurant discovery;",
          "placing and fulfilling Orders;",
          "payment processing;",
          "delivery or collection;",
          "customer support;",
          "verification and security;",
          "service administration; and",
          "other interactions with EasyEats."
        ]
      },
      {
        "t": "p",
        "text": "This Privacy Policy should be read together with the EasyEats Terms and Conditions and any other privacy notices presented to you where specific processing requires additional explanation."
      },
      {
        "t": "h3",
        "text": "2. Responsible Party and Information Officer"
      },
      {
        "t": "p",
        "text": "For purposes of the Protection of Personal Information Act 4 of 2013 (“POPIA”), the Responsible Party responsible for determining the purpose and means of processing personal information through EasyEats is: EasyFind Technologies (Pty) Ltd Registration Number: 2012/073906/07 Physical Address: Riverview Office Park, 1 River Road, Halfway House, Midrand, 1684, Suite G6A Telephone: 010 018 9354 Email: info@easyfindtech.co.za EasyFind’s Information Officer is responsible for overseeing compliance with POPIA and applicable access-to-information requirements. Information Officer: Tshifhiwa Hlengane Privacy / POPIA Contact Email: thlengane@easyfindtech.co.za PAIA Contact Email: thlengane@easyfindtech.co.za Customers, Franchise Owners, or other authorised requesters may contact the Information Officer regarding:"
      },
      {
        "t": "ul",
        "items": [
          "access to personal information;",
          "correction or deletion requests;",
          "objections to processing;",
          "withdrawal of consent where applicable;",
          "direct-marketing concerns;",
          "privacy complaints;",
          "requests for access to records under the Promotion of Access to Information Act 2 of 2000 (“PAIA”); and",
          "any other privacy or data-protection queries."
        ]
      },
      {
        "t": "p",
        "text": "Where access to records is requested, EasyFind may require reasonable identity verification, completion of prescribed forms, or compliance with applicable POPIA or PAIA procedures before access is granted."
      },
      {
        "t": "h3",
        "text": "3. Personal Information We Collect"
      },
      {
        "t": "p",
        "text": "EasyFind may process the following categories of personal information through EasyEats:"
      },
      {
        "t": "h4",
        "text": "Identification and Contact Information"
      },
      {
        "t": "ul",
        "items": [
          "WhatsApp mobile number;",
          "WhatsApp profile name;",
          "name and surname where provided;",
          "delivery contact details; and",
          "other information required to identify or communicate with you."
        ]
      },
      {
        "t": "p",
        "text": "Order Information"
      },
      {
        "t": "ul",
        "items": [
          "products ordered;",
          "quantities;",
          "selected Participating Restaurant;",
          "special instructions;",
          "delivery or collection option;",
          "Order history;",
          "Order timestamps; and",
          "Order status information."
        ]
      },
      {
        "t": "p",
        "text": "Delivery and Location Information"
      },
      {
        "t": "ul",
        "items": [
          "delivery address;",
          "location information voluntarily shared through WhatsApp;",
          "location coordinates where the Customer chooses to share location data; and",
          "information necessary to identify nearby Participating Restaurants or facilitate delivery."
        ]
      },
      {
        "t": "p",
        "text": "Your current policy already says location may be collected with consent to suggest nearby restaurants or facilitate delivery."
      },
      {
        "t": "p",
        "text": "Payment and Transaction Information EasyFind may process payment-related transaction information, such as:"
      },
      {
        "t": "ul",
        "items": [
          "transaction reference;",
          "payment status;",
          "payment amount;",
          "payment method type; and",
          "refund status."
        ]
      },
      {
        "t": "p",
        "text": "Sensitive payment credentials are processed by approved Payment Service Providers. EasyFind does not store full card numbers, CVV information, or full online banking credentials on EasyEats systems."
      },
      {
        "t": "p",
        "text": "Technical and Usage Information EasyFind may process information relating to use of EasyEats, including:"
      },
      {
        "t": "ul",
        "items": [
          "message timestamps;",
          "interaction history;",
          "Service usage;",
          "error and diagnostic information;",
          "security logs; and",
          "transaction and audit logs."
        ]
      },
      {
        "t": "h3",
        "text": "4. How We Collect Personal Information"
      },
      {
        "t": "p",
        "text": "EasyFind may collect personal information:"
      },
      {
        "t": "ul",
        "items": [
          "directly from you through WhatsApp;",
          "when you place or manage an Order;",
          "when you share a delivery address or location;",
          "when you make payment;",
          "when you contact customer support;",
          "from a Participating Restaurant where necessary to fulfil or support an Order;",
          "from a Payment Service Provider where necessary to confirm transaction status;",
          "from a Delivery Provider where necessary to manage fulfilment; and",
          "automatically through system, security, transaction, and audit processes."
        ]
      },
      {
        "t": "h3",
        "text": "5. Why We Process Personal Information"
      },
      {
        "t": "p",
        "text": "EasyFind processes personal information only for specific, lawful, and defined purposes. These purposes may include:"
      },
      {
        "t": "ul",
        "items": [
          "providing the EasyEats Service;",
          "processing Orders;",
          "identifying nearby Participating Restaurants;",
          "processing and confirming payments;",
          "arranging delivery or collection;",
          "providing Order updates through WhatsApp;",
          "providing customer support;",
          "handling cancellations and refunds;",
          "preventing fraud and misuse;",
          "maintaining security;",
          "investigating incidents;",
          "complying with legal and regulatory obligations;",
          "maintaining transaction and audit records; and",
          "improving the reliability and operation of EasyEats."
        ]
      },
      {
        "t": "h3",
        "text": "6. Grounds for Processing"
      },
      {
        "t": "p",
        "text": "EasyFind will process personal information only where there is an appropriate lawful justification under POPIA. Depending on the processing activity, this may include processing that is:"
      },
      {
        "t": "ul",
        "items": [
          "necessary to perform or conclude a transaction requested by the Customer;",
          "required to comply with a legal obligation;",
          "necessary to protect a legitimate interest of the Customer;",
          "necessary to pursue a legitimate interest of EasyFind or a third party, where permitted by law; or",
          "based on the Customer’s consent where consent is required."
        ]
      },
      {
        "t": "p",
        "text": "Consent will not be treated as the legal basis for every EasyEats processing activity. For example:"
      },
      {
        "t": "p",
        "text": "Order processing → necessary to fulfil the transaction."
      },
      {
        "t": "p",
        "text": "Location sharing → voluntary and based on the Customer choosing to provide location."
      },
      {
        "t": "p",
        "text": "Direct marketing → handled according to the applicable POPIA direct-marketing requirements."
      },
      {
        "t": "h3",
        "text": "7. Mandatory and Voluntary Information"
      },
      {
        "t": "p",
        "text": "Certain personal information is necessary for EasyEats to provide particular services. For example, EasyEats may require:"
      },
      {
        "t": "ul",
        "items": [
          "a valid WhatsApp number;",
          "the products being ordered;",
          "the selected Participating Restaurant;",
          "payment-related transaction information; and",
          "a delivery address where delivery is requested."
        ]
      },
      {
        "t": "p",
        "text": "Where required information is not provided, EasyEats may be unable to process or fulfil the requested transaction. Other information, such as precise location data, may be voluntary where an alternative method of providing an address is available."
      },
      {
        "t": "h3",
        "text": "8. Sharing Personal Information"
      },
      {
        "t": "p",
        "text": "EasyFind may share personal information only where reasonably necessary for the purposes described in this Privacy Policy. This may include sharing with: Participating Restaurants to receive, prepare, and fulfil Orders. Delivery Providers to deliver Orders and communicate regarding delivery. Payment Service Providers to process, verify, reconcile, reverse, or refund payments. Technology and Infrastructure Providers where necessary to operate, secure, host, maintain, or support EasyEats. WhatsApp / Meta because EasyEats is delivered through the WhatsApp platform. Professional Advisers or Authorities where required for legal, regulatory, audit, security, fraud-prevention, or dispute purposes. EasyFind does not sell personal information. Where another organisation processes personal information on behalf of EasyFind as an operator, EasyFind will take reasonable steps to ensure that appropriate contractual and security arrangements are in place. Operators may process personal information only for authorised purposes and in accordance with applicable data-protection requirements."
      },
      {
        "t": "h3",
        "text": "10. Cross-Border Processing"
      },
      {
        "t": "p",
        "text": "Even though EasyEats operates only in South Africa, some technology providers may process data outside South Africa. Some service providers used by EasyFind, including messaging, technology, infrastructure, or payment-related providers, may process personal information outside South Africa."
      },
      {
        "t": "p",
        "text": "Where personal information is transferred outside South Africa, EasyFind will take reasonable steps to ensure that the transfer complies with applicable requirements under POPIA, including section 72."
      },
      {
        "t": "h3",
        "text": "11. Location Information"
      },
      {
        "t": "p",
        "text": "Where EasyEats requests or allows location sharing, location information will be used only for purposes reasonably connected to providing the Service, including:"
      },
      {
        "t": "ul",
        "items": [
          "identifying nearby Participating Restaurants;",
          "confirming whether delivery is available;",
          "assisting with delivery; and",
          "determining relevant service areas."
        ]
      },
      {
        "t": "p",
        "text": "Customers may choose whether to share device location information where location sharing is optional. Where precise location is not provided, the Customer may be required to provide an address manually where the Service supports that option."
      },
      {
        "t": "h3",
        "text": "12. Direct Marketing"
      },
      {
        "t": "p",
        "text": "Order confirmations, payment notifications, delivery updates, security messages, and other communications necessary to operate or fulfil an EasyEats transaction are transactional communications. Promotional or advertising communications are marketing communications. EasyFind will send electronic direct marketing through WhatsApp only in accordance with applicable South African law, including POPIA. Where consent is required, marketing communications will be sent only after the appropriate consent has been obtained. Customers may withdraw marketing consent or opt out of marketing communications using the mechanism provided by EasyEats, including an applicable STOP or unsubscribe instruction. Withdrawing from marketing communications will not prevent EasyFind from sending communications necessary to fulfil an active Order, administer the Customer relationship, provide security information, or comply with legal obligations."
      },
      {
        "t": "h3",
        "text": "13. Data Retention"
      },
      {
        "t": "p",
        "text": "EasyFind retains personal information only for as long as reasonably necessary for the purpose for which it was collected, or for a longer period where retention is required or permitted by applicable law. Retention periods may depend on: transaction and financial-record requirements;tax and accounting requirements;contractual obligations;fraud and security requirements;unresolved complaints or disputes;legal proceedings;regulatory obligations; andapplicable limitation periods.Once personal information is no longer required, EasyFind will securely delete, destroy, or de-identify it as required by applicable law."
      },
      {
        "t": "h3",
        "text": "14. Security Safeguards"
      },
      {
        "t": "p",
        "text": "EasyFind will implement reasonable and appropriate technical and organisational safeguards designed to protect personal information against:"
      },
      {
        "t": "ul",
        "items": [
          "loss;",
          "damage;",
          "unauthorised destruction;",
          "unlawful access;",
          "unauthorised processing;",
          "alteration; and",
          "disclosure."
        ]
      },
      {
        "t": "p",
        "text": "Security measures may include:"
      },
      {
        "t": "ul",
        "items": [
          "access controls;",
          "authentication controls;",
          "encryption in transit where appropriate;",
          "secure infrastructure;",
          "system logging and monitoring;",
          "role-based access;",
          "security testing;",
          "incident-response procedures; and",
          "appropriate controls over service providers."
        ]
      },
      {
        "t": "h3",
        "text": "15. Security Compromises"
      },
      {
        "t": "p",
        "text": "Where EasyFind has reasonable grounds to believe that personal information has been accessed or acquired by an unauthorised person, EasyFind will investigate and respond to the incident and will notify the Information Regulator and affected data subjects where required by POPIA. The notification may include relevant information about:"
      },
      {
        "t": "ul",
        "items": [
          "the nature of the compromise;",
          "the personal information affected;",
          "potential consequences;",
          "measures taken by EasyFind; and",
          "steps the affected Customer may take to reduce potential harm."
        ]
      },
      {
        "t": "h3",
        "text": "16. Your Rights"
      },
      {
        "t": "p",
        "text": "Subject to applicable law, Customers may have the right to:"
      },
      {
        "t": "ul",
        "items": [
          "request confirmation of whether EasyFind holds personal information about them;",
          "request access to personal information;",
          "request correction of inaccurate or incomplete information;",
          "request deletion or destruction where applicable;",
          "object to certain processing;",
          "withdraw consent where processing is based on consent;",
          "object to direct marketing;",
          "request information regarding the identity of third parties who have had access to their information where applicable; and",
          "lodge a complaint with the Information Regulator."
        ]
      },
      {
        "t": "h3",
        "text": "17. Access to Personal Information and Records"
      },
      {
        "t": "p",
        "text": "Customers and Franchise Owners may request confirmation of whether EasyFind holds personal information about them and may request access to such personal information in accordance with POPIA. A requester may also request access to records held by EasyFind where permitted under PAIA. Requests for access may be subject to:"
      },
      {
        "t": "p",
        "text": "reasonable verification of the requester’s identity;confirmation that the requester is authorised to act on behalf of another person, where applicable;completion of any prescribed form required under POPIA or PAIA;payment of any prescribed access or reproduction fee, where lawfully applicable; andapplicable grounds on which EasyFind is required or permitted to refuse access.Where a record contains personal information relating to another person, confidential commercial information, legally privileged information, security-sensitive information, or other protected information, EasyFind may withhold or redact that information where required or permitted by law.Access requests should be submitted to EasyFind’s Information Officer using the contact details contained in this Privacy Policy or EasyFind’s PAIA Manual."
      },
      {
        "t": "h3",
        "text": "18. Children’s Personal Information"
      },
      {
        "t": "p",
        "text": "EasyEats is intended for persons aged 18 years or older. EasyFind does not knowingly intend to collect personal information from children through EasyEats. Where EasyFind becomes aware that children’s personal information has been processed contrary to this policy or applicable law, appropriate steps will be taken in accordance with POPIA."
      },
      {
        "t": "h3",
        "text": "19. WhatsApp and Third-Party Platforms"
      },
      {
        "t": "p",
        "text": "EasyEats operates through WhatsApp. When you use WhatsApp, WhatsApp and Meta may process information independently in accordance with their own terms, privacy notices, and policies. EasyFind does not control personal information that WhatsApp or Meta processes independently for their own purposes. Personal information processed by EasyFind through EasyEats remains subject to this Privacy Policy and applicable South African data-protection law."
      },
      {
        "t": "h3",
        "text": "20. Changes to this Privacy Policy"
      },
      {
        "t": "p",
        "text": "EasyFind may update this Privacy Policy where necessary to reflect changes to EasyEats, applicable law, regulatory guidance, technology, or processing activities. Each version will state its effective date and last-updated date. Where a material change affects how personal information is processed, EasyFind will take reasonable steps to notify affected Customers through the official EasyEats WhatsApp channel."
      }
    ]
  },
  {
    "id": "refunds",
    "title": "Refund, Return and Cancellation Policy",
    "blocks": [
      {
        "t": "h3",
        "text": "1. Purpose and Scope"
      },
      {
        "t": "p",
        "text": "This Refund, Return and Cancellation Policy applies to Orders placed through EasyEats, a WhatsApp-based food ordering platform operated by EasyFind Technologies (Pty) Ltd (“EasyFind”). This Policy explains:"
      },
      {
        "t": "ul",
        "items": [
          "when an Order may be cancelled;",
          "when a Customer may qualify for a refund;",
          "how incorrect, incomplete, unsafe, defective or undelivered Orders are handled;",
          "how EasyEats Credits may be used;",
          "when a monetary refund must be provided;",
          "how refund requests are investigated; and",
          "how returns are handled for prepared and perishable food."
        ]
      },
      {
        "t": "p",
        "text": "This Policy must be read together with the EasyEats Terms and Conditions, Delivery Policy and Privacy Policy."
      },
      {
        "t": "h3",
        "text": "2. Applicable South African Consumer Law"
      },
      {
        "t": "p",
        "text": "This Policy is subject to applicable South African consumer legislation, including the:"
      },
      {
        "t": "ul",
        "items": [
          "Consumer Protection Act 68 of 2008 (“CPA”); and",
          "Electronic Communications and Transactions Act 25 of 2002 (“ECTA”)."
        ]
      },
      {
        "t": "p",
        "text": "Nothing in this Policy is intended to exclude, restrict or waive any statutory consumer right or remedy that cannot lawfully be excluded, restricted or waived. The Customer’s rights under the CPA and ECTA will apply where relevant to cancellations, returns, defective or unsafe goods, delivery failures and refunds."
      },
      {
        "t": "h3",
        "text": "3. EasyEats Order Lifecycle"
      },
      {
        "t": "p",
        "text": "The EasyEats Order process is:"
      },
      {
        "t": "p",
        "text": "Payment → Restaurant Acceptance → Order Confirmation Payment alone does not mean that a Participating Restaurant has accepted an Order. An Order becomes confirmed once:"
      },
      {
        "t": "ol",
        "items": [
          "payment has been successfully processed;",
          "the Participating Restaurant accepts the Order; and",
          "confirmation is sent through the official EasyEats WhatsApp Business channel."
        ]
      },
      {
        "t": "h3",
        "text": "4. Cancellation Before Restaurant Acceptance"
      },
      {
        "t": "p",
        "text": "A Customer may request cancellation before the Participating Restaurant accepts the Order. Where payment has already been processed but:"
      },
      {
        "t": "ul",
        "items": [
          "the Restaurant declines the Order;",
          "the Restaurant cannot fulfil the Order; or",
          "the Order is otherwise cancelled before acceptance,"
        ]
      },
      {
        "t": "p",
        "text": "the Customer will be entitled to a full refund of the applicable amount paid, subject to the applicable payment-processing procedure. No cancellation charge will ordinarily apply where the Restaurant has not yet accepted the Order."
      },
      {
        "t": "h3",
        "text": "5. Cancellation After Restaurant Acceptance"
      },
      {
        "t": "p",
        "text": "Once the Participating Restaurant accepts the Order, preparation may begin immediately. Where preparation has not yet started, EasyEats and the Restaurant will take reasonable steps to accommodate a cancellation request. Where a cancellation fee is legally permitted, it must be reasonable and appropriate to the circumstances. EasyEats will not apply an arbitrary fixed cancellation percentage regardless of the circumstances."
      },
      {
        "t": "h3",
        "text": "6. Cancellation After Preparation Has Started"
      },
      {
        "t": "p",
        "text": "Once the Participating Restaurant has started preparing the Order, the Customer may no longer cancel the Order simply because they have changed their mind. A cancellation request submitted after preparation has started will be assessed based on the stage of fulfilment and the costs already incurred by the Participating Restaurant. Where cancellation is still possible, any cancellation charge must be reasonable and proportionate to the actual costs already incurred, subject to applicable South African consumer law. Where the food has already been fully prepared, packaged, or handed over for delivery or collection, the Order will generally no longer be cancellable on a change-of-mind basis. This section does not apply where:"
      },
      {
        "t": "ul",
        "items": [
          "the Restaurant prepares the wrong Order;",
          "items are missing;",
          "the food is spoiled, unsafe, contaminated, or defective;",
          "the Order materially differs from what the Customer purchased;",
          "the Restaurant is unable to fulfil the Order as confirmed; or",
          "the Customer has another statutory right to a refund or remedy."
        ]
      },
      {
        "t": "p",
        "text": "In those circumstances, the matter will be handled under the Incorrect, Missing, Defective or Unsafe Orders and Refund sections of this Policy."
      },
      {
        "t": "h3",
        "text": "7. Orders Ready for Collection or Out for Delivery"
      },
      {
        "t": "p",
        "text": "Once an Order has been fully prepared and is either:"
      },
      {
        "t": "ul",
        "items": [
          "ready for Customer collection; or",
          "handed over to a Delivery Provider for delivery, a cancellation based only on a change of mind will generally no longer be available."
        ]
      },
      {
        "t": "p",
        "text": "This is because the food has already been prepared for the specific Customer and may no longer be suitable for resale. Where the Customer still wishes to cancel at this stage, EasyEats may assess the request based on:"
      },
      {
        "t": "ul",
        "items": [
          "whether the Order has already left the Restaurant;",
          "whether the Order can still be safely returned or reused;",
          "whether the Delivery Provider has already incurred delivery costs;",
          "whether the Restaurant has completed fulfilment;",
          "whether any part of the Order can reasonably be recovered; and",
          "whether applicable South African consumer law provides the Customer with another remedy."
        ]
      },
      {
        "t": "p",
        "text": "A Customer will not lose their statutory rights merely because the Order has already been prepared or dispatched. If the issue concerns the quality, safety, correctness, completeness, or delivery of the Order, the matter will be treated as a refund or remedy claim rather than a change-of-mind cancellation."
      },
      {
        "t": "h3",
        "text": "8. Incorrect, Missing or Incomplete Orders"
      },
      {
        "t": "p",
        "text": "Customers should report an Order as soon as reasonably possible where:"
      },
      {
        "t": "ul",
        "items": [
          "the wrong Order is delivered;",
          "one or more items are missing;",
          "the quantity supplied is incorrect;",
          "the Order is materially different from what was confirmed;",
          "special instructions that formed part of the confirmed Order were not followed; or",
          "the Customer receives an Order belonging to another person."
        ]
      },
      {
        "t": "p",
        "text": "The Customer should report the issue through the official EasyEats WhatsApp Business channel. EasyEats may request reasonable supporting information, including:"
      },
      {
        "t": "ul",
        "items": [
          "the Order number;",
          "a description of the issue;",
          "photographs of the delivered Order where appropriate;",
          "packaging details;",
          "Restaurant details; and",
          "any other information reasonably required to investigate the complaint."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats will assess the complaint together with the relevant Participating Restaurant. Depending on the circumstances, the Customer may be offered:"
      },
      {
        "t": "ul",
        "items": [
          "delivery of the missing item;",
          "replacement of the incorrect item;",
          "partial refund;",
          "full refund; or",
          "another appropriate remedy."
        ]
      },
      {
        "t": "p",
        "text": "The remedy will depend on the nature and extent of the problem and the Customer’s rights under applicable South African law."
      },
      {
        "t": "h3",
        "text": "9. Unsafe, Spoiled or Defective Food"
      },
      {
        "t": "p",
        "text": "Customers should promptly report food that appears to be:"
      },
      {
        "t": "ul",
        "items": [
          "unsafe for consumption;",
          "spoiled;",
          "contaminated;",
          "materially defective;",
          "not reasonably suitable for its intended purpose; or",
          "otherwise inconsistent with the quality and safety standards required by law."
        ]
      },
      {
        "t": "p",
        "text": "Under section 55 of the Consumer Protection Act 68 of 2008 (“CPA”), consumers have the right to receive goods that are reasonably suitable for their intended purpose, of good quality, free of defects, and compliant with applicable standards."
      },
      {
        "t": "p",
        "text": "Under section 56 of the CPA, where goods fail to meet those standards, the consumer may, in qualifying circumstances, require the supplier to repair or replace the goods, or refund the price paid. Where the Customer is legally entitled to a refund of the price paid, EasyEats will provide a monetary refund and will not require the Customer to accept EasyEats Credits instead. EasyEats Credits may still be offered as an alternative where the Customer voluntarily chooses to receive them."
      },
      {
        "t": "h3",
        "text": "10. Failed Delivery"
      },
      {
        "t": "p",
        "text": "Where a confirmed Order cannot be delivered for reasons outside the Customer's reasonable control, EasyEats will investigate the matter with the relevant Participating Restaurant and Delivery Provider. This may include situations such as:"
      },
      {
        "t": "ul",
        "items": [
          "failure by the Delivery Provider;",
          "loss of the Order during delivery;",
          "delivery to an incorrect location despite the Customer having supplied the correct delivery information;",
          "Restaurant fulfilment failure;",
          "cancellation by the Restaurant after the Order has been accepted; or",
          "another operational failure that prevents fulfilment of the Order."
        ]
      },
      {
        "t": "p",
        "text": "Depending on the circumstances, the Customer may be entitled to:"
      },
      {
        "t": "ul",
        "items": [
          "replacement;",
          "partial refund;",
          "full refund; or",
          "another appropriate remedy."
        ]
      },
      {
        "t": "p",
        "text": "Where a monetary refund is required under applicable South African law, EasyEats will provide a monetary refund and will not require the Customer to accept EasyEats Credits instead. EasyEats Credits may still be offered as an alternative where the Customer voluntarily chooses to receive them."
      },
      {
        "t": "h3",
        "text": "11. Customer-Caused Delivery Failure"
      },
      {
        "t": "p",
        "text": "A refund may be reduced or refused where delivery cannot reasonably be completed because of circumstances within the Customer’s control. This may include where the Customer:"
      },
      {
        "t": "ul",
        "items": [
          "supplied an incorrect or materially incomplete delivery address;",
          "was unavailable at the delivery location;",
          "could not reasonably be contacted through the registered WhatsApp number;",
          "failed to provide required access to a building, complex or premises;",
          "refused delivery without a valid reason; or",
          "otherwise prevented the Delivery Provider from completing delivery."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats will consider the circumstances of the specific Order before determining whether a refund or other remedy is appropriate. Any deduction must be reasonable and proportionate to costs actually or reasonably incurred. Nothing in this section removes any statutory consumer right available under applicable South African law."
      },
      {
        "t": "h3",
        "text": "12. Return Policy for Food and Beverages"
      },
      {
        "t": "p",
        "text": "Food and beverages supplied through EasyEats are generally perishable, consumable and prepared for a specific Customer Order."
      },
      {
        "t": "p",
        "text": "For this reason, food and beverages ordinarily cannot be returned simply because the Customer changes their mind after preparation or delivery. The Electronic Communications and Transactions Act 25 of 2002 (“ECTA”) provides that certain ordinary electronic cooling-off rights do not apply to specified categories of transactions, including certain foodstuffs and goods that deteriorate rapidly. This does not affect the Customer’s rights where the goods are:"
      },
      {
        "t": "ul",
        "items": [
          "unsafe;",
          "spoiled;",
          "contaminated;",
          "defective;",
          "materially incorrect;",
          "incomplete; or",
          "otherwise subject to a remedy under applicable South African consumer law."
        ]
      },
      {
        "t": "p",
        "text": "Where EasyEats or the Participating Restaurant reasonably requires the remaining food, packaging or other evidence for investigation, the Customer will be provided with appropriate instructions."
      },
      {
        "t": "h3",
        "text": "13. Refund Eligibility"
      },
      {
        "t": "p",
        "text": "A Customer may qualify for a refund where:"
      },
      {
        "t": "ul",
        "items": [
          "the Restaurant declines the Order after payment;",
          "the Restaurant cannot fulfil an accepted Order;",
          "an Order is cancelled in circumstances where a refund is due;",
          "delivery fails for reasons outside the Customer’s reasonable control;",
          "incorrect or materially incomplete goods are supplied;",
          "food is unsafe, spoiled, contaminated or defective;",
          "the Customer has a statutory right to a refund; or",
          "EasyEats determines, following investigation, that a refund or goodwill remedy is appropriate."
        ]
      },
      {
        "t": "p",
        "text": "The type of refund provided will depend on the reason for the refund and the Customer’s rights under applicable law. EasyEats distinguishes between: Statutory refunds - refunds that the Customer is legally entitled to receive under South African law. Discretionary refunds or goodwill compensation - refunds or compensation provided by EasyEats even where a monetary refund is not legally required."
      },
      {
        "t": "h3",
        "text": "14. Refund Method"
      },
      {
        "t": "p",
        "text": "EasyEats will ordinarily issue discretionary refunds and goodwill compensation as EasyEats Credits. EasyEats Credits will be credited to the Customer’s EasyEats profile associated with their registered WhatsApp number. The value of the credit will be expressed in South African Rand (ZAR) and may be used toward eligible future EasyEats Orders. However, where applicable South African law gives the Customer the right to receive a refund of the price paid, EasyEats will provide a monetary refund and will not require the Customer to accept EasyEats Credits instead. Where a monetary refund is legally required, the refund will be processed through the applicable Payment Service Provider or another approved monetary refund mechanism."
      },
      {
        "t": "p",
        "text": "EasyEats may offer the Customer the option to receive EasyEats Credits instead of the monetary refund, provided that the Customer voluntarily chooses that option."
      },
      {
        "t": "h3",
        "text": "15. EasyEats Credits"
      },
      {
        "t": "p",
        "text": "EasyEats Credits are stored platform credits associated with the Customer’s registered EasyEats/WhatsApp profile. Where EasyEats Credits are issued:"
      },
      {
        "t": "ul",
        "items": [
          "the value will be expressed in ZAR;",
          "the Customer will be informed of the amount credited;",
          "the balance may be used toward eligible future EasyEats Orders;",
          "partial redemption may be permitted where supported by the platform; and",
          "the Customer will receive confirmation through the official EasyEats WhatsApp Business channel."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats Credits are not intended to replace a monetary refund where applicable law gives the Customer the right to receive the price paid. Where EasyEats Credits fall within section 63 of the Consumer Protection Act 68 of 2008, they will be administered in accordance with the statutory requirements applicable to prepaid credits, vouchers or similar instruments. Where section 63 applies, qualifying EasyEats Credits will not expire before the earlier of:"
      },
      {
        "t": "ul",
        "items": [
          "the date on which the full value has been redeemed; or",
          "three years after the date on which the credit was issued, unless a longer validity period applies."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats will communicate any additional conditions relating to:"
      },
      {
        "t": "ul",
        "items": [
          "available balance;",
          "redemption;",
          "partial use;",
          "validity;",
          "lawful restrictions; and",
          "changes to the Customer’s registered WhatsApp number."
        ]
      },
      {
        "t": "h3",
        "text": "16. Refund Processing Time"
      },
      {
        "t": "p",
        "text": "Once a refund has been approved, EasyFind will initiate the applicable refund as soon as reasonably practicable."
      },
      {
        "t": "p",
        "text": "EasyEats Credits Where the refund is being processed as EasyEats Credits:"
      },
      {
        "t": "ul",
        "items": [
          "the approved amount will be credited to the Customer’s EasyEats profile;",
          "the value will be reflected in ZAR; and",
          "confirmation will be sent through the official EasyEats WhatsApp Business channel."
        ]
      },
      {
        "t": "p",
        "text": "Monetary Refunds Where a monetary refund is legally required or otherwise approved:"
      },
      {
        "t": "ul",
        "items": [
          "the refund will be processed through the applicable Payment Service Provider or approved monetary refund method;",
          "the refund may take 2 to 7 working days to reflect, depending on the applicable Payment Service Provider, the Customer’s bank, and relevant clearing processes; and",
          "EasyEats will notify the Customer through WhatsApp once the refund has been initiated or processed."
        ]
      },
      {
        "t": "h3",
        "text": "17. Fees and Deductions"
      },
      {
        "t": "p",
        "text": "Any cancellation fee or deduction from a refund must be lawful, reasonable and proportionate to the circumstances. Where legally permitted, EasyEats may consider factors including:"
      },
      {
        "t": "ul",
        "items": [
          "whether the Restaurant had accepted the Order;",
          "whether preparation had started;",
          "how far preparation had progressed;",
          "ingredients or materials already used;",
          "delivery costs already incurred;",
          "whether the goods could reasonably be reused or resold; and",
          "other reasonable costs directly associated with the cancelled Order."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats will not apply an automatic or arbitrary fixed percentage deduction without considering the circumstances of the specific Order. No fee or deduction may override a statutory right to a refund."
      },
      {
        "t": "h3",
        "text": "18. How to Request a Cancellation or Refund"
      },
      {
        "t": "p",
        "text": "All cancellation and refund requests must be submitted through the official EasyEats WhatsApp Business channel using the same registered WhatsApp number linked to the relevant Order. The Customer may be asked to provide:"
      },
      {
        "t": "ul",
        "items": [
          "the Order number;",
          "the reason for the cancellation or refund request;",
          "a description of the issue; and",
          "reasonable supporting information or evidence where applicable."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats may use the registered WhatsApp number and Order information to verify the Customer and identify the relevant transaction. The Customer will receive updates through WhatsApp and will be informed whether the request:"
      },
      {
        "t": "ul",
        "items": [
          "has been approved;",
          "requires further investigation;",
          "qualifies for EasyEats Credits;",
          "qualifies for a monetary refund; or",
          "has been declined, together with the reason."
        ]
      },
      {
        "t": "h3",
        "text": "19. Responsibilities of EasyFind and Participating Restaurants"
      },
      {
        "t": "p",
        "text": "EasyFind administers cancellation, complaint and refund requests through the EasyEats platform. Participating Restaurants are responsible for cooperating with reasonable investigations relating to Orders they accepted, prepared or fulfilled. Delivery Providers are responsible for cooperating with investigations involving delivery failures or other delivery-related complaints. Payment Service Provider may be involved where payment confirmation, reversal or monetary refund processing is required."
      },
      {
        "t": "p",
        "text": "Any commercial settlement or dispute between EasyFind, a Participating Restaurant, Delivery Provider or Payment Service Provider will be handled separately from the Customer’s rights. A disagreement between EasyFind and another service provider will not remove or delay any statutory right that the Customer is legally entitled to exercise."
      },
      {
        "t": "h3",
        "text": "21. Policy Information"
      },
      {
        "t": "p",
        "text": "Policy: EasyEats Refund, Return and Cancellation Policy Operator: EasyFind Technologies (Pty) Ltd Country of Operation: Republic of South Africa Transactional Currency: South African Rand (ZAR) Messaging / Platform Provider: WhatsApp / Meta Customer Communication Channel: Official EasyEats WhatsApp Business channel Version: [Insert Version] Effective Date: [Insert Date] Last Updated: [Insert Date]"
      }
    ]
  },
  {
    "id": "delivery",
    "title": "Delivery / Shipping Policy",
    "blocks": [
      {
        "t": "h3",
        "text": "1. Purpose and Scope"
      },
      {
        "t": "p",
        "text": "This Delivery / Shipping Policy applies to Orders placed through EasyEats, a WhatsApp-based food ordering platform operated by EasyFind Technologies (Pty) Ltd (“EasyFind”). This Policy explains:"
      },
      {
        "t": "ul",
        "items": [
          "where delivery is available;",
          "who is responsible for delivering Orders;",
          "how delivery fees are disclosed;",
          "how estimated delivery times are communicated;",
          "what happens where delivery is delayed or fails;",
          "the Customer’s responsibilities relating to delivery information;",
          "how self-collection Orders are handled; and",
          "how delivery complaints and disputes are managed."
        ]
      },
      {
        "t": "p",
        "text": "This Policy should be read together with the EasyEats Terms and Conditions, Privacy Policy, and Refund, Return and Cancellation Policy."
      },
      {
        "t": "h3",
        "text": "2. Applicable South African Law"
      },
      {
        "t": "p",
        "text": "Delivery through EasyEats is subject to applicable South African law, including the Consumer Protection Act 68 of 2008 (“CPA”) and the Electronic Communications and Transactions Act 25 of 2002 (“ECTA”). Under section 19 of the CPA, suppliers are required to deliver goods at the agreed place and on the agreed date or time, subject to what was agreed with the consumer. Where delivery is tendered at a different location, date, or time from what was agreed, the consumer may have rights including cancellation without penalty in qualifying circumstances. Electronic Communications and Transactions Act 25 of 2002 (“ECTA”) also regulates performance of electronic transactions. Section 46 provides that a supplier must execute an electronic order within 30 days unless the parties agree otherwise. For EasyEats, the shorter delivery or collection timeframe communicated for the specific Order will ordinarily constitute the agreed timeframe. Nothing in this Policy is intended to exclude, restrict, or waive any right that cannot lawfully be excluded under applicable South African consumer law."
      },
      {
        "t": "h3",
        "text": "3. Delivery Areas and Availability"
      },
      {
        "t": "p",
        "text": "Delivery is available only within geographic areas supported by the relevant Participating Restaurant and applicable Delivery Provider. Delivery availability may depend on:"
      },
      {
        "t": "ul",
        "items": [
          "the Customer’s location;",
          "the Restaurant’s delivery area;",
          "the Restaurant’s operating hours;",
          "Delivery Provider availability;",
          "road or access conditions;",
          "technical availability of the EasyEats Service; and",
          "whether the selected Order is eligible for delivery."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats will indicate whether delivery is available before the Customer confirms the Order."
      },
      {
        "t": "p",
        "text": "Where delivery is unavailable, the Customer may be offered a collection option where supported by the Participating Restaurant. EasyFind may amend supported delivery areas from time to time."
      },
      {
        "t": "h3",
        "text": "4. Delivery Provider"
      },
      {
        "t": "p",
        "text": "Depending on the Order, delivery may be performed by:"
      },
      {
        "t": "ul",
        "items": [
          "the Participating Restaurant;",
          "a courier appointed by the Participating Restaurant;",
          "an approved third-party Delivery Provider; or",
          "another delivery arrangement disclosed through EasyEats."
        ]
      },
      {
        "t": "p",
        "text": "Where reasonably available, EasyEats will identify the relevant fulfilment method before or during the Order process. Each Delivery Provider remains responsible for the delivery service it performs, subject to applicable law. EasyFind remains responsible for the aspects of the EasyEats Service that it provides and will assist with delivery-related support through the official EasyEats WhatsApp Business channel."
      },
      {
        "t": "h3",
        "text": "5. Customer Delivery Information"
      },
      {
        "t": "p",
        "text": "Customers must provide accurate and sufficiently complete delivery information. This may include:"
      },
      {
        "t": "ul",
        "items": [
          "street address;",
          "building, unit, complex, or office number;",
          "suburb;",
          "relevant access instructions;",
          "contact number associated with the Customer’s WhatsApp account; and",
          "location information where the Customer elects to share it."
        ]
      },
      {
        "t": "p",
        "text": "The Customer must review the delivery details before proceeding with payment. Where information supplied by the Customer is materially inaccurate or incomplete, delivery may be delayed or may not be possible. The Customer should notify EasyEats immediately through the official WhatsApp Business channel if an error in the delivery information is identified. Changes requested after Restaurant acceptance cannot be guaranteed."
      },
      {
        "t": "h3",
        "text": "6. Delivery Fees"
      },
      {
        "t": "p",
        "text": "Where a delivery fee applies, the fee will be disclosed before the Customer proceeds with payment. The Customer will ordinarily be shown:"
      },
      {
        "t": "ul",
        "items": [
          "Order subtotal;",
          "EasyEats service fee;",
          "delivery fee, where applicable;",
          "applicable taxes or other lawful charges; and",
          "total amount payable."
        ]
      },
      {
        "t": "p",
        "text": "All delivery charges will be displayed in South African Rand (ZAR). Where VAT applies, charges will be displayed in accordance with the Value-Added Tax Act 89 of 1991 and applicable VAT pricing requirements."
      },
      {
        "t": "p",
        "text": "EasyEats will not add an undisclosed delivery fee after the Customer has confirmed the amount payable."
      },
      {
        "t": "h3",
        "text": "7. Estimated Delivery Times"
      },
      {
        "t": "p",
        "text": "Any delivery time shown through EasyEats is an estimated delivery time unless a specific time has expressly been agreed as binding. Estimated delivery times may be affected by circumstances such as:"
      },
      {
        "t": "ul",
        "items": [
          "food preparation time;",
          "Restaurant workload;",
          "traffic;",
          "weather;",
          "Delivery Provider availability;",
          "road closures;",
          "access restrictions;",
          "technical interruptions; or",
          "other circumstances affecting fulfilment."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats, the Participating Restaurant, and the relevant Delivery Provider will take reasonable steps to complete delivery within the communicated timeframe. An estimated delivery time should not be interpreted as a guarantee where it is expressly presented as an estimate. However, this does not remove statutory rights where delivery occurs materially outside an agreed time or otherwise fails to comply with applicable law."
      },
      {
        "t": "h3",
        "text": "8. WhatsApp Delivery Communications"
      },
      {
        "t": "p",
        "text": "All EasyEats Customer-facing delivery communications will take place through the official EasyEats WhatsApp Business channel. Depending on the functionality available, Customers may receive communications relating to:"
      },
      {
        "t": "ul",
        "items": [
          "Restaurant acceptance;",
          "preparation status;",
          "Order readiness;",
          "dispatch;",
          "estimated delivery;",
          "delivery issues;",
          "arrival of the Delivery Provider;",
          "delivery completion; and",
          "failed delivery attempts."
        ]
      },
      {
        "t": "p",
        "text": "Customers should ensure that the WhatsApp number used for the EasyEats Order remains active and reasonably accessible during fulfilment."
      },
      {
        "t": "h3",
        "text": "9. Delivery Attempts"
      },
      {
        "t": "p",
        "text": "The Delivery Provider will take reasonable steps to deliver the Order to the delivery address supplied by the Customer. Where appropriate, this may include:"
      },
      {
        "t": "ul",
        "items": [
          "travelling to the supplied address;",
          "using reasonable access instructions supplied by the Customer;",
          "contacting the Customer through the relevant delivery process; and",
          "allowing a reasonable opportunity for the Customer to receive the Order."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats or the Delivery Provider may communicate through WhatsApp where delivery cannot immediately be completed."
      },
      {
        "t": "h3",
        "text": "10. Customer Availability and Delivery Information"
      },
      {
        "t": "p",
        "text": "Customers are responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "providing an accurate and sufficiently complete delivery address;",
          "reviewing the delivery information before confirming the Order;",
          "providing any necessary access instructions;",
          "keeping the registered WhatsApp number reasonably accessible during delivery; and",
          "being reasonably available to receive the Order at the delivery location."
        ]
      },
      {
        "t": "p",
        "text": "Where delivery cannot be completed because the Customer:"
      },
      {
        "t": "ul",
        "items": [
          "is unavailable;",
          "cannot reasonably be contacted;",
          "provided an incorrect or materially incomplete delivery address;",
          "does not provide required access;",
          "refuses delivery without a valid reason; or",
          "otherwise prevents completion of delivery, delivery may be delayed, redirected where reasonably possible, or may be unable to proceed."
        ]
      },
      {
        "t": "p",
        "text": "Where an address error is identified after the Participating Restaurant has accepted the Order, EasyEats cannot guarantee that the delivery address can be changed. If EasyEats or the Delivery Provider can reasonably accommodate a corrected address without materially affecting fulfilment, reasonable steps may be taken to do so. Where a change results in an additional delivery cost, the Customer must be informed of the additional charge and, where required, agree to it before the cost is incurred. Because food is perishable and prepared for a specific Order, redelivery may not always be possible. Where delivery fails because of the Customer’s unavailability, incorrect information, or another circumstance within the Customer’s reasonable control, the Customer may remain responsible for costs reasonably incurred, subject to applicable South African consumer law. Any refund or other remedy will be handled in accordance with the EasyEats Refund, Return and Cancellation Policy and applicable law."
      },
      {
        "t": "h3",
        "text": "11. Failed Delivery Not Caused by the Customer"
      },
      {
        "t": "p",
        "text": "Where an Order cannot be delivered for reasons outside the Customer’s reasonable control, EasyEats will investigate the matter with the Participating Restaurant and relevant Delivery Provider. Examples may include:"
      },
      {
        "t": "ul",
        "items": [
          "Delivery Provider failure;",
          "Order loss;",
          "Restaurant fulfilment failure;",
          "delivery to an incorrect location despite correct information being supplied;",
          "significant operational failure; or",
          "cancellation of delivery by the Restaurant or Delivery Provider."
        ]
      },
      {
        "t": "p",
        "text": "Where delivery cannot be completed and the Customer is entitled to a refund or other remedy, the matter will be handled under the EasyEats Refund, Return and Cancellation Policy."
      },
      {
        "t": "h3",
        "text": "12. Delayed Delivery"
      },
      {
        "t": "p",
        "text": "Where an Order is delayed, EasyEats will take reasonable steps to provide updated information through WhatsApp where such information is available. A delay does not automatically result in a refund in every case. However, where:"
      },
      {
        "t": "ul",
        "items": [
          "a specific delivery time formed a material part of the agreement;",
          "delivery occurs materially outside the agreed arrangement; or",
          "the delay results in the goods becoming unsuitable, unsafe, or otherwise non-compliant, the Customer may have remedies under applicable consumer law."
        ]
      },
      {
        "t": "p",
        "text": "Under section 19 of the CPA, delivery at a location, date, or time other than what was agreed can give the consumer specific rights, depending on the circumstances."
      },
      {
        "t": "h3",
        "text": "13. Delivery Completion and Order Verification"
      },
      {
        "t": "p",
        "text": "Delivery will ordinarily be regarded as completed when the Order has been delivered to:"
      },
      {
        "t": "ul",
        "items": [
          "the Customer; or",
          "another person reasonably authorised to receive the Order at the supplied delivery location."
        ]
      },
      {
        "t": "p",
        "text": "Where proof-of-delivery functionality is available, delivery completion may be supported by information such as:"
      },
      {
        "t": "ul",
        "items": [
          "delivery status;",
          "delivery timestamp;",
          "Customer confirmation;",
          "Delivery Provider confirmation; or",
          "another reasonable proof-of-delivery record."
        ]
      },
      {
        "t": "p",
        "text": "Customers should check the Order as soon as reasonably possible after delivery. If the Customer receives:"
      },
      {
        "t": "ul",
        "items": [
          "another Customer’s Order;",
          "incorrect items;",
          "missing or incomplete items;",
          "materially damaged items; or",
          "an Order materially different from what was purchased, the Customer should notify EasyEats through the official WhatsApp Business channel as soon as reasonably possible."
        ]
      },
      {
        "t": "p",
        "text": "EasyEats may request reasonable information or supporting evidence to investigate the issue. Where the Customer is entitled to a replacement, refund, or another remedy, the matter will be handled in accordance with the EasyEats Refund, Return and Cancellation Policy and applicable South African consumer law."
      },
      {
        "t": "h3",
        "text": "14. Self-Collection Orders"
      },
      {
        "t": "p",
        "text": "Where self-collection is available, the Customer may choose to collect the Order directly from the Participating Restaurant. The Customer will receive collection-related information through the official EasyEats WhatsApp Business channel."
      },
      {
        "t": "p",
        "text": "The Customer is responsible for:"
      },
      {
        "t": "ul",
        "items": [
          "travelling to the correct Participating Restaurant;",
          "presenting sufficient Order confirmation where requested; and",
          "collecting the Order within a reasonable period after being notified that it is ready."
        ]
      },
      {
        "t": "p",
        "text": "Because food is perishable, unreasonable delays in collection may affect food quality or safety. A Participating Restaurant should not dispose of an uncollected Order without taking reasonable steps appropriate to the circumstances. Any refund relating to an uncollected Order will depend on the circumstances, applicable law, and the Refund, Return and Cancellation Policy."
      },
      {
        "t": "h3",
        "text": "15. Food Safety During Delivery"
      },
      {
        "t": "p",
        "text": "Participating Restaurants are responsible for preparing, packaging, and making Orders available for delivery in a manner consistent with applicable food-safety requirements. Delivery Providers must handle Orders with reasonable care during transport. Where relevant to the type of food, reasonable measures should be taken to preserve appropriate:"
      },
      {
        "t": "ul",
        "items": [
          "packaging integrity;",
          "hygiene;",
          "temperature conditions; and",
          "protection from contamination."
        ]
      },
      {
        "t": "p",
        "text": "Customers should notify EasyEats promptly where food arrives:"
      },
      {
        "t": "ul",
        "items": [
          "visibly contaminated;",
          "spoiled;",
          "materially damaged;",
          "improperly packaged in a way that creates a safety concern; or",
          "otherwise apparently unsafe for consumption."
        ]
      },
      {
        "t": "p",
        "text": "Such complaints will be managed in accordance with applicable consumer law and the EasyEats Refund, Return and Cancellation Policy."
      },
      {
        "t": "h3",
        "text": "16. Proof of Delivery and Delivery Records"
      },
      {
        "t": "p",
        "text": "EasyFind may retain reasonable delivery records for operational, security, complaint-resolution, legal, and audit purposes. These records may include:"
      },
      {
        "t": "ul",
        "items": [
          "Order number;",
          "delivery address;",
          "dispatch and delivery timestamps;",
          "status information;",
          "Delivery Provider information;",
          "delivery communications; and",
          "proof-of-delivery records where available."
        ]
      },
      {
        "t": "p",
        "text": "Personal information contained in delivery records will be processed in accordance with the EasyEats Privacy Policy and the Protection of Personal Information Act 4 of 2013 (“POPIA”)."
      },
      {
        "t": "h3",
        "text": "17. Delivery Complaints and Disputes"
      },
      {
        "t": "p",
        "text": "Customers should report delivery-related complaints through the official EasyEats WhatsApp Business channel. The Customer may be asked to provide:"
      },
      {
        "t": "ul",
        "items": [
          "Order number;",
          "registered WhatsApp number;",
          "description of the issue;",
          "delivery details; and",
          "reasonable supporting information where relevant."
        ]
      },
      {
        "t": "p",
        "text": "EasyFind may consult the Participating Restaurant and Delivery Provider when investigating the complaint. Where the Customer is entitled to a refund, replacement, or other remedy, the applicable remedy will be determined in accordance with the circumstances and applicable South African consumer law."
      },
      {
        "t": "h3",
        "text": "18. Consumer Rights"
      },
      {
        "t": "p",
        "text": "Nothing in this Delivery / Shipping Policy excludes or limits any right that a Customer has under applicable South African consumer law. In particular, section 19 of the Consumer Protection Act 68 of 2008 regulates the delivery of goods and services, including delivery at the agreed place, date, and time and certain remedies where delivery differs from what was agreed. The Electronic Communications and Transactions Act 25 of 2002 also applies to electronic transactions and requires suppliers to provide consumers with information about matters including delivery timeframes and fulfilment. Where this Policy conflicts with a mandatory statutory consumer right, the applicable law will prevail."
      },
      {
        "t": "h3",
        "text": "19. Policy Information"
      },
      {
        "t": "p",
        "text": "Policy: EasyEats Delivery / Shipping Policy Operator: EasyFind Technologies (Pty) Ltd Country of Operation: South Africa Transactional Currency: South African Rand (ZAR) Customer Communication Channel: Official EasyEats WhatsApp Business channel Version: [Insert Version] Effective Date: [Insert Date] Last Updated: [Insert Date]"
      }
    ]
  },
  {
    "id": "law",
    "title": "Governing Law and Jurisdiction Policy",
    "blocks": [
      {
        "t": "h3",
        "text": "1. Purpose and Scope"
      },
      {
        "t": "p",
        "text": "This Governing Law and Jurisdiction Policy applies to the use of EasyEats, a WhatsApp-based food ordering platform operated by EasyFind Technologies (Pty) Ltd (“EasyFind”). This Policy explains:"
      },
      {
        "t": "ul",
        "items": [
          "the laws governing EasyEats;",
          "the country in which EasyFind is domiciled;",
          "the jurisdiction applicable to EasyEats transactions;",
          "the role of payment, banking and platform providers;",
          "the forums available for complaints and disputes; and",
          "EasyFind’s legal and business contact details."
        ]
      },
      {
        "t": "p",
        "text": "This Policy should be read together with the:"
      },
      {
        "t": "ul",
        "items": [
          "EasyEats Terms and Conditions;",
          "Privacy Policy;",
          "Delivery / Shipping Policy;",
          "Refund, Return and Cancellation Policy;",
          "applicable payment terms; and",
          "any other terms or notices specifically applicable to an EasyEats transaction."
        ]
      },
      {
        "t": "h3",
        "text": "2. Governing Law"
      },
      {
        "t": "p",
        "text": "EasyEats is operated in the Republic of South Africa by EasyFind Technologies (Pty) Ltd. The EasyEats Service, its Terms and Policies, and transactions concluded through EasyEats are governed by the laws of the Republic of South Africa. Depending on the nature of the transaction or processing activity, applicable legislation may include:"
      },
      {
        "t": "ul",
        "items": [
          "the Consumer Protection Act 68 of 2008 (“CPA”);",
          "the Electronic Communications and Transactions Act 25 of 2002 (“ECTA”);",
          "the Protection of Personal Information Act 4 of 2013 (“POPIA”);",
          "the Promotion of Access to Information Act 2 of 2000 (“PAIA”);",
          "the Value-Added Tax Act 89 of 1991; and",
          "any other applicable South African legislation, regulations and regulatory requirements relevant to the EasyEats Service."
        ]
      },
      {
        "t": "p",
        "text": "Nothing contained in the EasyEats Terms or related Policies is intended to exclude, restrict or waive any right or remedy that cannot lawfully be excluded, restricted or waived under South African law."
      },
      {
        "t": "h3",
        "text": "3. Country of Domicile and Operation"
      },
      {
        "t": "p",
        "text": "The country of domicile of EasyFind Technologies (Pty) Ltd is the Republic of South Africa. EasyEats currently operates and provides its customer-facing services within South Africa only. All EasyEats transactions are conducted in South African Rand (ZAR) unless otherwise expressly stated."
      },
      {
        "t": "h3",
        "text": "4. Payment and Banking Service Providers"
      },
      {
        "t": "p",
        "text": "EasyFind may use authorised third-party payment, banking and payment-related service providers to support transactions conducted through EasyEats. These providers include, where applicable:"
      },
      {
        "t": "ul",
        "items": [
          "First National Bank (“FNB”); and",
          "Netcash."
        ]
      },
      {
        "t": "p",
        "text": "Depending on the relevant service or transaction, these providers may support functions including:"
      },
      {
        "t": "ul",
        "items": [
          "payment processing;",
          "banking integration;",
          "transaction confirmation;",
          "refunds or reversals;",
          "reconciliation;",
          "settlement;",
          "transaction reporting; and",
          "other payment-related services."
        ]
      },
      {
        "t": "p",
        "text": "The provider involved may depend on the type of transaction or payment service being used. EasyFind remains responsible for the EasyEats services it provides, while each payment or banking provider remains responsible for the services it provides, subject to applicable law."
      },
      {
        "t": "h3",
        "text": "5. Payment Provider Terms"
      },
      {
        "t": "p",
        "text": "Where an EasyEats transaction involves FNB, Netcash or another authorised Payment Service Provider, additional provider-specific:"
      },
      {
        "t": "ul",
        "items": [
          "terms and conditions;",
          "security requirements;",
          "payment-processing rules;",
          "refund or reversal procedures;",
          "settlement requirements; or",
          "technical requirements may apply. Where such terms directly affect the Customer, relevant information will be made available where required."
        ]
      },
      {
        "t": "p",
        "text": "Use of a Payment Service Provider does not remove or reduce any statutory consumer rights available under South African law. Where a provider requirement conflicts with a mandatory statutory consumer right, the applicable South African law will prevail."
      },
      {
        "t": "h3",
        "text": "6. WhatsApp and Meta Platform Requirements"
      },
      {
        "t": "p",
        "text": "EasyEats operates through the WhatsApp messaging platform. WhatsApp and related business messaging infrastructure are provided by Meta and its applicable affiliates. Use of EasyEats through WhatsApp is therefore also subject to applicable WhatsApp and Meta requirements, which may include:"
      },
      {
        "t": "ul",
        "items": [
          "WhatsApp Business Terms;",
          "WhatsApp Business Messaging Policy;",
          "applicable Meta Commerce Policies;",
          "WhatsApp technical requirements;",
          "WhatsApp messaging requirements; and",
          "other applicable Meta or WhatsApp rules governing business messaging and commerce."
        ]
      },
      {
        "t": "p",
        "text": "These platform requirements are separate from South African legislation and do not replace or reduce any statutory rights available to Customers under South African law. EasyFind will operate EasyEats in accordance with applicable WhatsApp and Meta platform requirements. Where changes to WhatsApp or Meta policies, technical requirements or platform functionality materially affect an EasyEats feature, EasyFind may reasonably modify, restrict or discontinue the affected functionality where necessary to maintain platform compliance or technical compatibility."
      },
      {
        "t": "h3",
        "text": "7. Electronic Transactions and Communications"
      },
      {
        "t": "p",
        "text": "EasyEats transactions and Customer communications are conducted electronically through the official EasyEats WhatsApp Business channel. Electronic transactions are subject to the Electronic Communications and Transactions Act 25 of 2002 (“ECTA”) together with other applicable South African law. EasyFind may maintain electronic records relating to:"
      },
      {
        "t": "ul",
        "items": [
          "Orders;",
          "payments;",
          "transaction references;",
          "Restaurant acceptance;",
          "Order confirmations;",
          "cancellations;",
          "refunds;",
          "deliveries or collections;",
          "Customer communications; and",
          "applicable versions of Terms and Policies."
        ]
      },
      {
        "t": "p",
        "text": "Where required by law, relevant information will be made available to the Customer in a form that can reasonably be accessed, retained or reproduced."
      },
      {
        "t": "h3",
        "text": "8. Consumer Rights"
      },
      {
        "t": "p",
        "text": "Nothing in this Policy limits a Customer’s rights under the Consumer Protection Act 68 of 2008 or other applicable South African consumer-protection legislation. Where a mandatory consumer right conflicts with:"
      },
      {
        "t": "ul",
        "items": [
          "an EasyEats Policy;",
          "a Participating Restaurant rule;",
          "a payment-provider process;",
          "a delivery-provider process;",
          "a WhatsApp or Meta platform process; or",
          "another contractual provision, the applicable South African law will prevail to the extent that the right cannot lawfully be excluded or restricted."
        ]
      },
      {
        "t": "h3",
        "text": "9. Privacy and Access to Information"
      },
      {
        "t": "p",
        "text": "Personal information processed in connection with EasyEats will be handled in accordance with:"
      },
      {
        "t": "ul",
        "items": [
          "the Protection of Personal Information Act 4 of 2013 (“POPIA”);",
          "applicable regulations issued under POPIA; and",
          "the EasyEats Privacy Policy."
        ]
      },
      {
        "t": "p",
        "text": "Where a Customer, Franchise Owner or other authorised requester seeks access to personal information or records held by EasyFind, the request will be handled in accordance with POPIA and, where applicable, the Promotion of Access to Information Act 2 of 2000 (“PAIA”). Where WhatsApp, Meta, FNB, Netcash or another third party independently processes information for its own purposes, that processing may also be governed by the provider’s own privacy terms and applicable law."
      },
      {
        "t": "h3",
        "text": "10. Jurisdiction"
      },
      {
        "t": "p",
        "text": "Any dispute arising from or relating to:"
      },
      {
        "t": "ul",
        "items": [
          "use of EasyEats;",
          "an EasyEats Order;",
          "payment for an Order;",
          "delivery or collection;",
          "cancellation or refund;",
          "these Terms;",
          "an EasyEats Policy; or",
          "another service provided through EasyEats will be subject to the jurisdiction of the appropriate courts, tribunals, regulators, ombuds or other competent forums of the Republic of South Africa."
        ]
      },
      {
        "t": "p",
        "text": "Nothing in this Policy prevents a Customer from approaching any court, tribunal, regulator, ombud or other forum that the Customer is legally entitled to approach under applicable South African law."
      },
      {
        "t": "h3",
        "text": "11. Complaints and Dispute Resolution"
      },
      {
        "t": "p",
        "text": "Customers should first raise EasyEats-related complaints through the official EasyEats WhatsApp Business channel so that EasyFind has an opportunity to investigate and address the matter. Depending on the nature of the complaint, EasyFind may consult:"
      },
      {
        "t": "ul",
        "items": [
          "the relevant Participating Restaurant;",
          "the Delivery Provider;",
          "FNB;",
          "Netcash;",
          "WhatsApp or Meta, where relevant; or",
          "another applicable service provider."
        ]
      },
      {
        "t": "p",
        "text": "Where a complaint cannot be resolved through EasyEats, the Customer retains the right to approach an appropriate South African regulator, ombud, tribunal or court where permitted by law. Complaints concerning personal information may also be referred to the Information Regulator (South Africa) in accordance with POPIA."
      },
      {
        "t": "h3",
        "text": "12. Third-Party Provider Disputes"
      },
      {
        "t": "p",
        "text": "Where a dispute relates specifically to a service independently provided by:"
      },
      {
        "t": "ul",
        "items": [
          "FNB;",
          "Netcash;",
          "WhatsApp;",
          "Meta;",
          "a Delivery Provider; or",
          "another third-party provider, the applicable provider’s own terms, complaints process or dispute-resolution procedure may also apply."
        ]
      },
      {
        "t": "p",
        "text": "EasyFind will take reasonable steps to provide relevant EasyEats transaction information where necessary to investigate an EasyEats-related matter. Nothing in this section transfers EasyFind’s own legal responsibilities to a third-party provider."
      },
      {
        "t": "h3",
        "text": "13. Changes in Law, Regulation or Platform Requirements"
      },
      {
        "t": "p",
        "text": "EasyFind may update its Terms, Policies, processes or EasyEats functionality where reasonably necessary to respond to:"
      },
      {
        "t": "ul",
        "items": [
          "changes in South African legislation;",
          "regulations;",
          "regulatory requirements;",
          "legally binding decisions;",
          "FNB or Netcash requirements;",
          "banking or payment requirements;",
          "WhatsApp or Meta platform requirements;",
          "security requirements; or",
          "other mandatory legal, regulatory or technical obligations."
        ]
      },
      {
        "t": "p",
        "text": "Where a material change affects Customers’ rights or obligations, EasyFind will take reasonable steps to communicate the change through the official EasyEats WhatsApp Business channel. Changes will not retrospectively remove rights already acquired by a Customer unless permitted or required by applicable law."
      },
      {
        "t": "h3",
        "text": "14. Legal and Business Address"
      },
      {
        "t": "p",
        "text": "For legal and business purposes: EasyFind Technologies (Pty) Ltd Registration Number: 2012/073906/07 Physical Address: Riverview Office Park, 1 River Road, Halfway House, Midrand, 1684, Suite G6A Country: Republic of South Africa Telephone: 010 018 9354 Email: info@easyfindtech.co.za These details are consistent with the legal and contact information already contained in the existing policy document."
      },
      {
        "t": "h3",
        "text": "15. Policy Information"
      },
      {
        "t": "p",
        "text": "Policy: EasyEats Governing Law and Jurisdiction Policy Operator: EasyFind Technologies (Pty) Ltd Country of Domicile: Republic of South Africa Country of Operation: Republic of South Africa Transactional Currency: South African Rand (ZAR) Payment / Banking Providers: FNB and Netcash, where applicable Messaging / Platform Provider: WhatsApp / Meta Customer Communication Channel: Official EasyEats WhatsApp Business channel Version: [Insert Version] Effective Date: [Insert Date] Last Updated: [Insert Date]"
      }
    ]
  }
];
