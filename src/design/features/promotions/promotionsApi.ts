import type { Actor, CustomGroup, MenuPick, Promotion, PromotionAnalytics, PromotionInput, PromotionsOverview } from './types';

/**
 * Every call is scoped to one store the signed-in user may access. The server enforces that and the role rules
 * (401/403, FR-264). `actor` is sent here only because the mock has no token, a real backend reads it from the session.
 * Errors are thrown as PromotionError.
 */
export interface PromotionsApi {
  list(storeId: string): Promise<Promotion[]>;
  /** What a promotion can apply to at this store: its menu categories (FR-253). */
  menuTargets(storeId: string): Promise<string[]>;
  /** The items on this store's menu, by category, for promotions that apply to specific items. */
  menuItems(storeId: string): Promise<MenuPick[]>;
  create(storeId: string, actor: Actor, input: PromotionInput): Promise<Promotion>;
  /** `version` is the one the form was opened with (FR-251). */
  update(storeId: string, actor: Actor, id: string, version: number, input: PromotionInput): Promise<Promotion>;
  /** Immediate and permanent (FR-238). */
  deactivate(storeId: string, actor: Actor, id: string): Promise<Promotion>;
  analytics(storeId: string, id: string): Promise<PromotionAnalytics>;
  /** The figures for the Analytics tab: all of this store's promotions together. */
  overview(storeId: string): Promise<PromotionsOverview>;
  /** How many of this store's customers fit a custom group, so the vendor can see its size before saving. */
  audienceSize(storeId: string, group: CustomGroup): Promise<number>;
  /** The generated list for a unique-code coupon. */
  downloadCodes(storeId: string, id: string): Promise<string[]>;
}
