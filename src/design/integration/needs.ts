import type { DashboardApi } from '../features/dashboard/types';
import type { AuthApi } from '../features/auth/authApi';
import type { CasesApi } from '../features/cases/casesApi';
import type { FranchiseApi } from '../features/franchise/franchiseApi';
import type { MembershipApi } from '../features/membership/membershipApi';
import type { MenuApi } from '../features/menu/menuApi';
import type { NavApi } from '../features/navigation/navApi';
import type { OrdersApi } from '../features/orders/ordersApi';
import type { PaymentsApi } from '../features/payments/paymentsApi';
import type { PromotionsApi } from '../features/promotions/promotionsApi';
import type { ReportsApi } from '../features/reports/reportsApi';
import type { ReviewsApi } from '../features/reviews/reviewsApi';
import type { SettingsApi } from '../features/settings/settingsApi';
import type { SupportApi } from '../features/support/supportApi';
import type { UsersApi } from '../features/users/usersApi';
import type { AuditsApi } from '../features/audits/auditsApi';
import type { EnquiriesApi } from '../features/enquiries/enquiriesApi';
import type { Needs } from './featureApi';

/**
 * What each screen needs from the backend, one entry per method of its API.
 *
 * `existing` marks calls their backend already serves (taken from their current pages). For those the
 * live method only has to call it and map the result. Everything else is a proposal for a new endpoint.
 * Paths are suggestions. Match the backend's own naming when you build them.
 */

export const ordersNeeds: Needs<OrdersApi> = {
  list: { method: 'GET', path: '/api/transactions/store/{franchiseId}/orders', purpose: "The store's orders, grouped by status in the portal. New and changed orders also arrive live on /topic/franchise/{id}/orders.", existing: 'GET /api/transactions/store/{franchiseId}/orders plus their STOMP socket', change: "Add reorder links so the REORDER chip, \"Replaces #…\" and \"Reordered as #…\" can show: reorderOf { id, reason, item } on an order that replaces a declined one, and reorderedAs (the new order's id) on the declined one. The backend has to link the two orders when a customer reorders after a decline. The cards also use the masked customer phone and each item's quantity and options, so those must be on each order. Push alerts only work while the portal is open in a browser tab. To alert people when it is closed, the backend has to send web push (a subscription call plus a push on each new paid order)." },
  accept: { method: 'POST', path: '/api/transactions/orders/{id}/accept', purpose: 'Accept an incoming order.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  decline: { method: 'POST', path: '/api/transactions/orders/{id}/decline', purpose: 'Decline the whole order. The reason is one line of text: "Item out of stock: <item>", "Currently can\'t take orders" or "Other: <text, up to 100 characters>".', existing: 'POST /api/transactions/orders/{id}/{action}', change: 'Accept the longer reason text (their page only sends two fixed values). Answer 409 when someone else already accepted or declined the order. Send the reason to the customer on WhatsApp and keep it, so the declined card still shows "Decline reason" after a refresh.' },
  ready: { method: 'POST', path: '/api/transactions/orders/{id}/ready', purpose: 'Mark an order Ready.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  complete: { method: 'POST', path: '/api/transactions/orders/{id}/complete', purpose: 'Complete a Ready order without a number. The manual fallback, audited as manual.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  completeWithCode: { method: 'POST', path: '/api/transactions/orders/{id}/complete-with-code', purpose: 'Complete a Ready order after checking the collection number: body { code }, 422 code_wrong on a mismatch, rate limited per order. The same change must make POST .../ready create the 4-digit number and send it to the customer as a WhatsApp chat message (see docs/whatsapp-order-ready-code.md).' },
};

export const navNeeds: Needs<NavApi> = {
  badges: { method: 'GET', path: '/api/franchises/{id}/nav-badges', purpose: 'Counts beside Transactions, Promotions, Reviews and Support in the side menu.' },
};

export const usersNeeds: Needs<UsersApi> = {
  list: { method: 'GET', path: '/api/users', purpose: 'Everyone the caller may manage.', existing: 'GET /api/users' },
  create: { method: 'POST', path: '/api/users', purpose: 'Invite a person. Roles: manager, additional owner, and the new sales role. A manager may only invite sales, for their own store.', existing: 'POST /api/users. The sales role is new' },
  update: { method: 'PUT', path: '/api/users/{id}', purpose: 'Change name, phone, role or store.', existing: 'PUT /api/users/{id}' },
  setActive: { method: 'PUT', path: '/api/users/{id}/active', purpose: 'Switch a person off or on. Refuse with last_owner when it would leave no active owner.' },
  remove: { method: 'DELETE', path: '/api/users/{id}', purpose: 'Delete an inactive person. Refuse unless they are inactive. Their past activity stays in the audit trail.' },
  resendActivation: { method: 'POST', path: '/api/users/{id}/resend-activation', purpose: 'Send a fresh activation link.', existing: 'POST /api/users/{id}/resend-activation' },
};

export const promotionsNeeds: Needs<PromotionsApi> = {
  list: { method: 'GET', path: '/api/promotions', purpose: "A store's promotions.", existing: 'GET /api/promotions' },
  menuTargets: { method: 'GET', path: '/api/franchises/{id}/menus', purpose: 'Menu categories a promotion can target.', existing: 'GET /api/franchises/{id}/menus' },
  menuItems: { method: 'GET', path: '/api/franchises/{id}/menus', purpose: 'Menu items a promotion can apply to ("Specific items").', existing: 'GET /api/franchises/{id}/menus', change: 'Promotions are sent with item names in specificItemIds. If your backend expects item ids there, the response needs to carry them and the portal will send those instead.' },
  create: { method: 'POST', path: '/api/promotions', purpose: 'Create a promotion.', existing: 'POST /api/promotions' },
  update: { method: 'PUT', path: '/api/promotions/{id}', purpose: 'Edit a promotion. Send the version and answer 409 if it changed.', existing: 'PUT /api/promotions/{id}' },
  deactivate: { method: 'DELETE', path: '/api/promotions/{id}', purpose: 'Deactivate a promotion.', existing: 'DELETE /api/promotions/{id}' },
  analytics: { method: 'GET', path: '/api/promotions/{id}/analytics', purpose: 'Redemptions, revenue and ROI for one promotion, plus redemptions per day and who created or changed it (audit history). Their /api/promotions/analytics/* calls cover the whole account, not one promotion.' },
  overview: { method: 'GET', path: '/api/promotions/analytics/overview', purpose: 'The Analytics tab: totals, redemptions over time, performance by type, redemptions by segment and the top 5 by ROI.', existing: 'GET /api/promotions/analytics/overview, /redemptions, /performance-by-type, /segments and /top-roi', change: 'These cover the whole account. Add a franchiseId query so they can be limited to the store chosen in the portal.' },
  audienceSize: { method: 'POST', path: '/api/promotions/audience-size', purpose: 'How many of a franchise\'s customers match a custom group: total spend, number of orders, last order date and review rating. Also the promotion itself must accept these rules (segment CUSTOM plus the rules) and apply them when the promotion is used.' },
  downloadCodes: { method: 'GET', path: '/api/promotions/{id}/codes', purpose: 'The promo codes for one promotion.' },
};

export const reviewsNeeds: Needs<ReviewsApi> = {
  list: { method: 'GET', path: '/api/reviews/my', purpose: "A store's reviews.", existing: 'GET /api/reviews/my' },
  reply: { method: 'POST', path: '/api/reviews/{id}/reply', purpose: 'Reply to a review.', existing: 'POST /api/reviews/{id}/reply' },
};

export const menuNeeds: Needs<MenuApi> = {
  load: { method: 'GET', path: '/api/franchises/{id}/menus', purpose: 'Items, categories, option groups and catalogs.', existing: 'GET /api/franchises/{id}/menus and /catalogs' },
  saveItem: { method: 'POST', path: '/api/franchises/{id}/menus', purpose: 'Create or update a menu item (PUT /api/franchises/menus/{itemId} to update).', existing: 'POST /api/franchises/{id}/menus, PUT /api/franchises/menus/{itemId}' },
  deleteItem: { method: 'DELETE', path: '/api/franchises/menus/{itemId}', purpose: 'Delete a menu item.', existing: 'DELETE /api/franchises/menus/{itemId}' },
  setAvailable: { method: 'PATCH', path: '/api/franchises/menus/{itemId}/available', purpose: 'Sold-out switch.' },
  saveGroup: { method: 'PUT', path: '/api/franchises/{id}/option-groups/{groupId}', purpose: 'Create or edit an option group with its options in one call. Their backend can create a group, add options one at a time and delete a group, but not edit one.' },
  addCategory: { method: 'POST', path: '/api/franchises/{id}/categories', purpose: 'Add a menu category.' },
  uploadCatalog: { method: 'POST', path: '/api/franchises/{id}/catalog', purpose: 'Upload a menu catalog picture. The newest becomes the active one.', existing: 'POST /api/franchises/{id}/catalog' },
  deleteCatalog: { method: 'DELETE', path: '/api/franchises/{id}/catalogs/{catalogId}', purpose: 'Delete a catalog file.' },
  importCsv: { method: 'POST', path: '/api/franchises/{id}/menus/upload-csv', purpose: 'Import menu items from a CSV, or option groups from /option-groups/upload-csv. A bad file answers 400 or 422 with a report of the rows.', existing: 'POST /api/franchises/{id}/menus/upload-csv and /option-groups/upload-csv' },
};

export const reportsNeeds: Needs<ReportsApi> = {
  retention: { method: 'GET', path: '/api/analytics/summary', purpose: 'Repeat-customer figures per store and per week for the chosen stores and range. Their /api/analytics/summary gives one total, not per store or week.' },
  cohorts: { method: 'GET', path: '/api/analytics/cohort', purpose: 'Cohorts with their size and the number who ordered again, by acquisition source. Their /api/analytics/cohort gives percentages only, with no cohort size or source.' },
  revenue: { method: 'GET', path: '/api/reports/revenue?month=', purpose: 'Revenue for a month, by store.' },
  fulfilment: { method: 'GET', path: '/api/reports/fulfilment', purpose: 'Order outcomes and times for the chosen stores and range.' },
};

export const paymentsNeeds: Needs<PaymentsApi> = {
  periods: { method: 'GET', path: '/api/payments/periods', purpose: 'Payout periods to choose from.', existing: 'Weeks are worked out in the portal' },
  payouts: { method: 'GET', path: '/api/payments/payouts', purpose: 'Payouts by order for the stores and period.' },
  invoices: { method: 'GET', path: '/api/payments/invoices', purpose: 'Invoices and their PDF links.' },
  banking: { method: 'GET', path: '/api/payments/banking', purpose: 'Bank account, payout cycle and next payout.' },
  scheduleCycle: { method: 'PUT', path: '/api/payments/banking/cycle', purpose: 'Schedule a change of payout cycle.' },
  cancelCycleChange: { method: 'DELETE', path: '/api/payments/banking/cycle', purpose: 'Cancel a scheduled cycle change.' },
};

export const casesNeeds: Needs<CasesApi> = {
  list: { method: 'GET', path: '/api/v1/cases', purpose: "A store's support cases.", existing: 'GET /api/v1/cases' },
  get: { method: 'GET', path: '/api/v1/cases/{id}', purpose: 'One case with its messages.', existing: 'GET /api/v1/cases/{id}' },
  create: { method: 'POST', path: '/api/v1/cases', purpose: 'Open a case.', existing: 'POST /api/v1/cases' },
  reply: { method: 'POST', path: '/api/v1/cases/{id}/messages', purpose: 'Reply with text and attachments.', existing: 'POST /api/v1/cases/{id}/attachments for files' },
  confirmResolved: { method: 'POST', path: '/api/v1/cases/{id}/confirm-done', purpose: 'The owner confirms the case is resolved.', existing: 'POST /api/v1/cases/{id}/confirm-done' },
};

export const franchiseNeeds: Needs<FranchiseApi> = {
  list: { method: 'GET', path: '/api/franchises', purpose: "The owner's franchises with status.", existing: 'GET /api/franchises' },
  listBanks: { method: 'GET', path: '/api/banks', purpose: 'South African banks and branch codes for the application form.', existing: 'The list is kept in their wizard (BANK_RULES)' },
  loadWizardContext: { method: 'GET', path: '/api/franchises/owners', purpose: 'The verified owners and company details the application form starts from.', existing: 'GET /api/franchises/owners and /api/users/me' },
  submit: { method: 'POST', path: '/api/franchises/submit', purpose: 'Submit a franchise application, or POST /api/franchises/{id}/reapply to replace a rejected one. Documents go to /api/franchises/{id}/documents afterwards.', existing: 'POST /api/franchises/submit, /{id}/reapply and /{id}/documents' },
  details: { method: 'GET', path: '/api/franchises/{id}', purpose: 'The full details of one franchise, for the edit form.', existing: 'GET /api/franchises/{id}' },
  updateDetails: { method: 'PUT', path: '/api/franchises/{id}', purpose: 'Edit franchise details. The portal reads the franchise first and sends back what the form does not change.', existing: 'PUT /api/franchises/{id}' },
  setImage: { method: 'PUT', path: '/api/franchises/{id}/image', purpose: 'Set or remove the franchise picture. Their franchise pages have no picture upload.' },
  listDocuments: { method: 'GET', path: '/api/franchises/{id}/documents', purpose: 'Uploaded documents.', existing: 'GET /api/franchises/{id}/documents' },
  saveHours: { method: 'PUT', path: '/api/franchises/{id}/operating-hours', purpose: 'Weekly hours and special days.', existing: 'PUT /api/franchises/{id}/operating-hours' },
};

export const settingsNeeds: Needs<SettingsApi> = {
  updateName: { method: 'PUT', path: '/api/users/me', purpose: 'Change first name and surname.', existing: 'PUT /api/users/me' },
  requestEmailChange: { method: 'POST', path: '/api/auth/request-email-change', purpose: 'Start an email change. A link goes to the new address.', existing: 'POST /api/auth/request-email-change' },
  cancelEmailChange: { method: 'DELETE', path: '/api/auth/request-email-change', purpose: 'Cancel a pending email change. Their page has no cancel.' },
  pendingEmail: { method: 'GET', path: '/api/auth/pending-email', purpose: 'The email waiting to be confirmed, if any. Their page has no such call.' },
  verifyPassword: { method: 'POST', path: '/api/users/verify-password', purpose: 'Check the current password before a sensitive change.', existing: 'POST /api/users/verify-password' },
  requestPhoneChange: { method: 'POST', path: '/api/users/cellphone/initiate', purpose: 'Send a code to a new phone number. Their call changes the signed-in person\'s own number. A store phone is read only here.', existing: 'POST /api/users/cellphone/initiate' },
  confirmPhoneChange: { method: 'POST', path: '/api/users/cellphone/verify', purpose: 'Confirm the code and save the phone number.', existing: 'POST /api/users/cellphone/verify' },
  getStore: { method: 'GET', path: '/api/franchises/{id}', purpose: "A store's settings, including the order-message language.", existing: 'GET /api/franchises/{id}' },
  setStoreLanguage: { method: 'PUT', path: '/api/franchises/{id}/language', purpose: 'Set the language customers get order messages in. Their franchise has no language field yet.' },
  securityInfo: { method: 'GET', path: '/api/users/me/security', purpose: 'Last sign-in and last password change. Their Settings page reads profile.lastLogin and lastPasswordChange but shows placeholder dates when they are missing, so confirm /api/users/me returns them.' },
  requestPasswordChange: { method: 'POST', path: '/api/auth/request-password-change', purpose: 'Check the current password and send a code.', existing: 'POST /api/auth/request-password-change' },
  changePassword: { method: 'POST', path: '/api/auth/set-new-password', purpose: 'Set the new password.', existing: 'POST /api/auth/confirm-password-change-token, then POST /api/auth/set-new-password' },
};

export const supportNeeds: Needs<SupportApi> = {
  submit: { method: 'POST', path: '/api/v1/enquiries', purpose: 'Send a support request from the public site. The key makes a retry safe.', existing: 'POST /api/v1/enquiries' },
  resolve: { method: 'GET', path: '/api/v1/enquiries/by-key/{key}', purpose: 'Find an earlier request by its key after a failed response.' },
};

export const membershipNeeds: Needs<MembershipApi> = {
  currentTerms: { method: 'GET', path: '/api/terms/current', purpose: 'The version of the terms a new restaurant agrees to.', existing: 'GET /api/terms/current' },
  apply: { method: 'POST', path: '/api/franchises/public-register', purpose: 'Register a restaurant from the public site with no account. Each owner email and phone is verified by one-time code first.', existing: 'POST /api/franchises/public-register and /api/franchises/{id}/documents' },
  emailAvailable: { method: 'POST', path: '/api/otp/check-email', purpose: 'Check that no account already uses an owner email.', existing: 'POST /api/otp/check-email' },
  sendEmailCode: { method: 'POST', path: '/api/otp/send-email', purpose: 'Email a 6-digit code to the owner.', existing: 'POST /api/otp/send-email' },
  sendPhoneCode: { method: 'POST', path: '/api/otp/send-phone', purpose: 'Send a 6-digit code to the owner by WhatsApp or SMS.', existing: 'POST /api/otp/send-phone' },
  verifyContact: { method: 'POST', path: '/api/otp/verify', purpose: 'Check the email and phone codes. SMS can be checked on its own.', existing: 'POST /api/otp/verify' },
};

export const authNeeds: Needs<AuthApi> = {
  signIn: { method: 'POST', path: '/api/auth/login', purpose: 'Sign in.', existing: 'POST /api/auth/login, already used by their sign-in' },
  signOut: { method: 'POST', path: '/api/auth/session/invalidate', purpose: 'Sign out.', existing: 'POST /api/auth/session/invalidate' },
  restore: { method: 'GET', path: '/api/users/me', purpose: 'Restore the session on page load.', existing: 'their AuthContext reads the stored token' },
  requestPasswordReset: { method: 'POST', path: '/api/auth/forgot-password', purpose: 'Start a password reset.', existing: 'POST /api/auth/forgot-password' },
  validateResetToken: { method: 'GET', path: '/api/auth/validate-reset?token=', purpose: 'Check a reset link is still valid. Their reset page does not check first, it only submits.' },
  resetPassword: { method: 'POST', path: '/api/auth/reset-password', purpose: 'Set a new password from a reset link.', existing: 'POST /api/auth/reset-password' },
  startPhoneRecovery: { method: 'POST', path: '/api/otp/recovery/send-phone', purpose: 'Account recovery by SMS. Their call needs the email or username as well as the number, so the recovery page asks for both.', existing: 'POST /api/otp/recovery/send-phone' },
  resendRecoveryCode: { method: 'POST', path: '/api/otp/recovery/send-phone', purpose: 'Send the recovery code again.', existing: 'POST /api/otp/recovery/send-phone' },
  verifyRecoveryCode: { method: 'POST', path: '/api/otp/recovery/verify-phone', purpose: 'Check the recovery code.', existing: 'POST /api/otp/recovery/verify-phone' },
  completeRecovery: { method: 'POST', path: '/api/otp/recovery/reset-password', purpose: 'Finish recovery with a new password. A new email is requested with /api/auth/request-email-change and only changes once confirmed.', existing: 'POST /api/otp/recovery/reset-password and /api/auth/request-email-change' },
  confirmRecoveryEmail: { method: 'POST', path: '/api/auth/confirm-email-change?token=', purpose: 'Confirm the new email with the token sent to it.', existing: 'POST /api/auth/confirm-email-change' },
  validateActivation: { method: 'GET', path: '/api/auth/validate-activation?token=', purpose: 'Check an invite link and say who it is for. Owner links use /api/auth/activate/validate. A bad link answers with a reason: EXPIRED, USED, INVALIDATED or NOT_FOUND.', existing: 'GET /api/auth/validate-activation and /api/auth/activate/validate' },
  sendActivationCode: { method: 'POST', path: '/api/auth/activate/send-otp', purpose: 'Send the owner a 6-digit code by email or SMS.', existing: 'POST /api/auth/activate/send-otp' },
  activate: { method: 'POST', path: '/api/auth/complete-activation', purpose: 'Set the password and switch the account on. Owner links use POST /api/auth/activate with the code as well.', existing: 'POST /api/auth/complete-activation and /api/auth/activate' },
  changeFirstPassword: { method: 'POST', path: '/api/auth/change-password-first-login', purpose: 'Replace the temporary password at the first sign-in.', existing: 'POST /api/auth/change-password-first-login' },
};

export const dashboardNeeds: Needs<DashboardApi> = {
  summary: { method: 'GET', path: '/api/dashboard/summary', purpose: 'Headline numbers for the range and stores.', existing: 'GET /api/dashboard/summary' },
  sales: { method: 'GET', path: '/api/dashboard/sales', purpose: 'Sales trend against the prior period.', existing: 'GET /api/dashboard/sales' },
  orders: { method: 'GET', path: '/api/dashboard/orders', purpose: 'Live orders, top items and busy hours.', existing: 'GET /api/dashboard/orders' },
  ticketSize: { method: 'GET', path: '/api/dashboard/ticket-size', purpose: 'Average ticket against target.', existing: 'GET /api/dashboard/ticket-size' },
  cancellations: { method: 'GET', path: '/api/dashboard/cancellations', purpose: 'Cancellations by customer and restaurant, with the rate trend.', existing: 'GET /api/dashboard/cancellations' },
  promotions: { method: 'GET', path: '/api/dashboard/promotions', purpose: 'Return on promotions: overall ROI, ad spend, revenue and one row per promotion.', existing: 'GET /api/dashboard/promotions' },
};

export const enquiriesNeeds: Needs<EnquiriesApi> = {
  list: { method: 'GET', path: '/api/v1/enquiries/queue', purpose: 'Every accepted enquiry with its status, owner, age and Jira state.', existing: 'GET /api/v1/enquiries/queue' },
  assignOwner: { method: 'POST', path: '/api/v1/enquiries/{id}/owner', purpose: 'Assign an EasyEats person to an enquiry.', existing: 'POST /api/v1/enquiries/{id}/owner' },
  addNote: { method: 'POST', path: '/api/v1/enquiries/{id}/notes', purpose: 'Add an internal note.', existing: 'POST /api/v1/enquiries/{id}/notes' },
  replayJira: { method: 'POST', path: '/api/v1/enquiries/{id}/replay-jira', purpose: 'Send an enquiry to Jira again.', existing: 'POST /api/v1/enquiries/{id}/replay-jira' },
  transition: { method: 'POST', path: '/api/v1/enquiries/{id}/transition', purpose: 'Move an enquiry to its next status, with an optional reason and owner.', existing: 'POST /api/v1/enquiries/{id}/transition' },
};

export const auditsNeeds: Needs<AuditsApi> = {
  list: { method: 'GET', path: '/api/reports/audit-logs', purpose: 'The system audit trail.', existing: 'GET /api/reports/audit-logs' },
  clear: { method: 'DELETE', path: '/api/reports/audit-logs', purpose: 'Remove every audit entry.', existing: 'DELETE /api/reports/audit-logs' },
};
