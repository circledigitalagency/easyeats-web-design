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
import type { Needs } from './featureApi';

/**
 * What each screen needs from the backend, one entry per method of its API.
 *
 * `existing` marks calls their backend already serves (taken from their current pages). For those the
 * live method only has to call it and map the result. Everything else is a proposal for a new endpoint.
 * Paths are suggestions. Match the backend's own naming when you build them.
 */

export const ordersNeeds: Needs<OrdersApi> = {
  list: { method: 'GET', path: '/api/transactions/store/{franchiseId}/orders', purpose: "The store's orders, grouped by status in the portal. New and changed orders also arrive live on /topic/franchise/{id}/orders.", existing: 'GET /api/transactions/store/{franchiseId}/orders plus their STOMP socket' },
  accept: { method: 'POST', path: '/api/transactions/orders/{id}/accept', purpose: 'Accept an incoming order.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  decline: { method: 'POST', path: '/api/transactions/orders/{id}/decline', purpose: 'Decline an order with one of the two reasons.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  ready: { method: 'POST', path: '/api/transactions/orders/{id}/ready', purpose: 'Mark an order Ready.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  complete: { method: 'POST', path: '/api/transactions/orders/{id}/complete', purpose: 'Complete a Ready order without a number. The manual fallback, audited as manual.', existing: 'POST /api/transactions/orders/{id}/{action}' },
  completeWithCode: { method: 'POST', path: '/api/transactions/orders/{id}/complete-with-code', purpose: 'Complete a Ready order after checking the collection number: body { code }, 422 code_wrong on a mismatch, rate limited per order. The same change must make POST .../ready create the 4-digit number and send it to the customer as a WhatsApp chat message (see docs/whatsapp-order-ready-code.md).' },
};

export const navNeeds: Needs<NavApi> = {
  badges: { method: 'GET', path: '/api/franchises/{id}/nav-badges', purpose: 'Counts beside Transactions, Promotions and Reviews in the side menu.' },
};

export const usersNeeds: Needs<UsersApi> = {
  list: { method: 'GET', path: '/api/users', purpose: 'Everyone the caller may manage.', existing: 'GET /api/users' },
  create: { method: 'POST', path: '/api/users', purpose: 'Invite a person. Roles: manager, additional owner, and the new sales role. A manager may only invite sales, for their own store.', existing: 'POST /api/users. The sales role is new' },
  update: { method: 'PUT', path: '/api/users/{id}', purpose: 'Change name, phone, role or store.', existing: 'PUT /api/users/{id}' },
  setActive: { method: 'PUT', path: '/api/users/{id}/active', purpose: 'Switch a person off or on. Refuse with last_owner when it would leave no active owner.' },
  resendActivation: { method: 'POST', path: '/api/users/{id}/resend-activation', purpose: 'Send a fresh activation link.', existing: 'POST /api/users/{id}/resend-activation' },
};

export const promotionsNeeds: Needs<PromotionsApi> = {
  list: { method: 'GET', path: '/api/promotions', purpose: "A store's promotions.", existing: 'GET /api/promotions' },
  menuTargets: { method: 'GET', path: '/api/franchises/{id}/menus', purpose: 'Menu items a promotion can target.', existing: 'GET /api/franchises/{id}/menus' },
  create: { method: 'POST', path: '/api/promotions', purpose: 'Create a promotion.', existing: 'POST /api/promotions' },
  update: { method: 'PUT', path: '/api/promotions/{id}', purpose: 'Edit a promotion. Send the version and answer 409 if it changed.', existing: 'PUT /api/promotions/{id}' },
  deactivate: { method: 'DELETE', path: '/api/promotions/{id}', purpose: 'Deactivate a promotion.', existing: 'DELETE /api/promotions/{id}' },
  uploadImage: { method: 'POST', path: '/api/promotions/images', purpose: 'Upload a promotion image and return its URL.' },
  analytics: { method: 'GET', path: '/api/promotions/{id}/analytics', purpose: 'Redemptions, revenue and ROI for one promotion. Their /api/promotions/analytics/* calls cover the whole account, not one promotion.' },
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
  uploadItemImage: { method: 'POST', path: '/api/franchises/{id}/menus/images', purpose: 'Upload an item image and return its URL.' },
  setAvailable: { method: 'PATCH', path: '/api/franchises/menus/{itemId}/available', purpose: 'Sold-out switch.' },
  saveGroup: { method: 'PUT', path: '/api/franchises/{id}/option-groups/{groupId}', purpose: 'Create or edit an option group with its options in one call. Their backend can create a group, add options one at a time and delete a group, but not edit one.' },
  addCategory: { method: 'POST', path: '/api/franchises/{id}/categories', purpose: 'Add a menu category.' },
  uploadCatalog: { method: 'POST', path: '/api/franchises/{id}/catalogs', purpose: 'Upload a menu catalog file.' },
  deleteCatalog: { method: 'DELETE', path: '/api/franchises/{id}/catalogs/{catalogId}', purpose: 'Delete a catalog file.' },
  importCsv: { method: 'POST', path: '/api/franchises/{id}/menus/import', purpose: 'Import menu items from a CSV and return what was added and what failed.' },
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
  listBanks: { method: 'GET', path: '/api/banks', purpose: 'South African banks and branch codes for the application form.' },
  loadWizardContext: { method: 'GET', path: '/api/franchises/owners', purpose: 'The verified owners and company details the application form starts from.', existing: 'GET /api/franchises/owners and /api/users/me' },
  submit: { method: 'POST', path: '/api/franchises', purpose: 'Submit a new franchise application with documents.', existing: 'POST /api/franchises and /api/franchises/{id}/documents' },
  updateDetails: { method: 'PUT', path: '/api/franchises/{id}', purpose: 'Edit franchise details.', existing: 'PUT /api/franchises/{id}' },
  setImage: { method: 'PUT', path: '/api/franchises/{id}/image', purpose: 'Set or remove the franchise picture.' },
  listDocuments: { method: 'GET', path: '/api/franchises/{id}/documents', purpose: 'Uploaded documents.', existing: 'GET /api/franchises/{id}/documents' },
  saveHours: { method: 'PUT', path: '/api/franchises/{id}/operating-hours', purpose: 'Weekly hours and special days.', existing: 'PUT /api/franchises/{id}/operating-hours' },
};

export const settingsNeeds: Needs<SettingsApi> = {
  updateName: { method: 'PUT', path: '/api/users/me', purpose: 'Change first name and surname.', existing: 'PUT /api/users/me' },
  requestEmailChange: { method: 'POST', path: '/api/auth/request-email-change', purpose: 'Start an email change. A link goes to the new address.', existing: 'POST /api/auth/request-email-change' },
  cancelEmailChange: { method: 'DELETE', path: '/api/auth/request-email-change', purpose: 'Cancel a pending email change.' },
  pendingEmail: { method: 'GET', path: '/api/auth/pending-email', purpose: 'The email waiting to be confirmed, if any.' },
  verifyPassword: { method: 'POST', path: '/api/auth/verify-password', purpose: 'Check the current password before a sensitive change.' },
  requestPhoneChange: { method: 'POST', path: '/api/otp/send-phone', purpose: 'Send a code to a new phone number.', existing: 'POST /api/otp/send-phone' },
  confirmPhoneChange: { method: 'POST', path: '/api/otp/verify', purpose: 'Confirm the code and save the phone number.', existing: 'POST /api/otp/verify' },
  getStore: { method: 'GET', path: '/api/franchises/{id}', purpose: "A store's settings, including the order-message language.", existing: 'GET /api/franchises/{id}' },
  setStoreLanguage: { method: 'PUT', path: '/api/franchises/{id}/language', purpose: 'Set the language customers get order messages in.' },
  securityInfo: { method: 'GET', path: '/api/users/me/security', purpose: 'Last sign-in and last password change.' },
  requestPasswordChange: { method: 'POST', path: '/api/auth/password-change/request', purpose: 'Check the current password and send a code.' },
  changePassword: { method: 'POST', path: '/api/auth/password-change', purpose: 'Set the new password.' },
  listSessions: { method: 'GET', path: '/api/auth/sessions', purpose: 'Devices signed in to this account.' },
  signOutOthers: { method: 'DELETE', path: '/api/auth/sessions/others', purpose: 'Sign out every other device.' },
};

export const supportNeeds: Needs<SupportApi> = {
  submit: { method: 'POST', path: '/api/v1/enquiries', purpose: 'Send a support request from the public site. The key makes a retry safe.', existing: 'POST /api/v1/enquiries' },
  resolve: { method: 'GET', path: '/api/v1/enquiries/by-key/{key}', purpose: 'Find an earlier request by its key after a failed response.' },
};

export const membershipNeeds: Needs<MembershipApi> = {
  currentTerms: { method: 'GET', path: '/api/terms/current', purpose: 'The version of the terms a new restaurant agrees to.', existing: 'GET /api/terms/current' },
  apply: { method: 'POST', path: '/api/franchises/public-register', purpose: 'Register a restaurant from the public site with no account.', existing: 'POST /api/franchises/public-register' },
};

export const authNeeds: Needs<AuthApi> = {
  signIn: { method: 'POST', path: '/api/auth/login', purpose: 'Sign in.', existing: 'POST /api/auth/login, already used by their sign-in' },
  signOut: { method: 'POST', path: '/api/auth/session/invalidate', purpose: 'Sign out.', existing: 'POST /api/auth/session/invalidate' },
  restore: { method: 'GET', path: '/api/users/me', purpose: 'Restore the session on page load.', existing: 'their AuthContext reads the stored token' },
  requestPasswordReset: { method: 'POST', path: '/api/auth/forgot-password', purpose: 'Start a password reset.', existing: 'POST /api/auth/forgot-password' },
  validateResetToken: { method: 'GET', path: '/api/auth/validate-reset?token=', purpose: 'Check a reset link is still valid.' },
  resetPassword: { method: 'POST', path: '/api/auth/reset-password', purpose: 'Set a new password from a reset link.', existing: 'POST /api/auth/reset-password' },
  startPhoneRecovery: { method: 'POST', path: '/api/otp/recovery/send-phone', purpose: 'Account recovery by SMS.', existing: 'POST /api/otp/recovery/send-phone' },
  resendRecoveryCode: { method: 'POST', path: '/api/otp/recovery/send-phone', purpose: 'Send the recovery code again.', existing: 'POST /api/otp/recovery/send-phone' },
  verifyRecoveryCode: { method: 'POST', path: '/api/otp/recovery/verify-phone', purpose: 'Check the recovery code.', existing: 'POST /api/otp/recovery/verify-phone' },
  completeRecovery: { method: 'POST', path: '/api/otp/recovery/reset-password-email', purpose: 'Finish recovery with a new email or password.', existing: 'POST /api/otp/recovery/reset-password-email' },
};

export const dashboardNeeds: Needs<DashboardApi> = {
  summary: { method: 'GET', path: '/api/dashboard/summary', purpose: 'Headline numbers for the range and stores.', existing: 'GET /api/dashboard/summary' },
  sales: { method: 'GET', path: '/api/dashboard/sales', purpose: 'Sales trend against the prior period.', existing: 'GET /api/dashboard/sales' },
  orders: { method: 'GET', path: '/api/dashboard/orders', purpose: 'Live orders, top items and busy hours.', existing: 'GET /api/dashboard/orders' },
  ticketSize: { method: 'GET', path: '/api/dashboard/ticket-size', purpose: 'Average ticket against target.', existing: 'GET /api/dashboard/ticket-size' },
  cancellations: { method: 'GET', path: '/api/dashboard/cancellations', purpose: 'Cancellations by customer and restaurant, with the rate trend.', existing: 'GET /api/dashboard/cancellations' },
};
