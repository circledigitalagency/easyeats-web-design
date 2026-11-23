import { useState } from 'react';
import PageHeader from '../../components/PageHeader';
import { useStore } from '../../components/StoreContext';
import Toast, { useToast } from '../../components/Toast';
import Notice from '../../components/ui/Notice';
import { useAuth } from '../auth/AuthContext';
import CatalogTab from './CatalogTab';
import GroupPanel from './GroupPanel';
import GroupsTab from './GroupsTab';
import ImportModal from './ImportModal';
import ItemPanel from './ItemPanel';
import ItemsTab from './ItemsTab';
import type { MenuItem, OptionGroup } from './types';
import { useMenu } from './useMenu';

type Tab = 'items' | 'options' | 'catalog';
type Panel = { kind: 'item'; item?: MenuItem } | { kind: 'group'; group?: OptionGroup } | null;

export default function MenuPage() {
  const { store, stores, setStoreId, canSwitch } = useStore();
  const { can } = useAuth();
  const canManage = can('menu.manage');
  const menu = useMenu(store.id);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('items');
  const [panel, setPanel] = useState<Panel>(null);
  const [importing, setImporting] = useState(false);
  const d = menu.data;

  const tabs: [Tab, string, number | undefined][] = [
    ['items', 'Items', d?.items.length],
    ['options', 'Option groups', d?.groups.length],
    ['catalog', 'Menu catalog', d?.catalogs.length],
  ];

  return (
    <>
      <PageHeader title="Menu" description="What customers can order at this franchise. All prices include 15% VAT.">
        {canSwitch ? (
          <label className="flex items-center gap-2 text-sm font-semibold">
            Franchise
            <select aria-label="Franchise" value={store.id} onChange={(e) => setStoreId(e.target.value)} className="min-h-[44px] rounded-xl border border-line-strong bg-white px-3 text-sm font-medium">
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  Pizza Palace {s.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="text-sm font-semibold text-ink-soft">Pizza Palace {store.name}</span>
        )}
        <span className="flex-1" />
        {canManage && (
          <>
            <button type="button" onClick={() => setImporting(true)} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-bold hover:bg-page">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
              </svg>
              Import CSV
            </button>
            {tab !== 'catalog' && (
              <button type="button" onClick={() => setPanel(tab === 'options' ? { kind: 'group' } : { kind: 'item' })} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-brand-ink hover:bg-[#D9731A]">
                {tab === 'options' ? 'Create option group' : 'Add item'}
              </button>
            )}
          </>
        )}
      </PageHeader>

      <div className="flex flex-col gap-5 px-8 py-6">
        {menu.error && (
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <Notice>{menu.error}</Notice>
            </div>
            <button type="button" onClick={menu.clearError} className="min-h-[44px] px-3 text-sm font-bold text-ink-soft hover:underline">
              Dismiss
            </button>
          </div>
        )}

        <div role="tablist" aria-label="Menu sections" className="flex flex-wrap gap-1.5">
          {tabs.map(([k, label, count]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`min-h-[44px] rounded-full px-5 text-sm font-semibold ${tab === k ? 'bg-[#14110E] text-white' : 'text-ink-soft hover:bg-white'}`}>
              {label} {count !== undefined && <span className={`ml-1 tabular-nums ${tab === k ? 'text-[#CFC7BC]' : 'text-ink-muted'}`}>{count}</span>}
            </button>
          ))}
        </div>

        {!d ? (
          <div className="py-16 text-center text-sm text-ink-muted">{menu.error ? '' : 'Loading menu…'}</div>
        ) : tab === 'items' ? (
          <ItemsTab
            items={d.items}
            groups={d.groups}
            categories={d.categories}
            canManage={canManage}
            onEdit={(item) => setPanel({ kind: 'item', item })}
            onToggle={async (i) => {
              if (await menu.setAvailable(i.id, !i.available)) toast.show(`${i.name}${i.available ? ' marked as sold out' : ' is available again'}`);
            }}
          />
        ) : tab === 'options' ? (
          <GroupsTab groups={d.groups} usage={menu.usage} canManage={canManage} onEdit={(group) => setPanel({ kind: 'group', group })} onImport={() => setImporting(true)} />
        ) : (
          <CatalogTab
            catalogs={d.catalogs}
            canManage={canManage}
            onUpload={async (f) => {
              const ok = await menu.uploadCatalog(f);
              if (ok) toast.show('Catalog uploaded and set as active');
              return ok;
            }}
            onDelete={async (id) => {
              const ok = await menu.deleteCatalog(id);
              if (ok) toast.show('Catalog deleted');
              return ok;
            }}
          />
        )}
      </div>

      {d && panel?.kind === 'item' && (
        <ItemPanel
          key={panel.item?.id ?? 'new'}
          item={panel.item}
          groups={d.groups}
          categories={d.categories}
          onClose={() => setPanel(null)}
          onSave={async (i) => {
            const ok = await menu.saveItem(i);
            if (ok) toast.show('Menu item saved');
            return ok;
          }}
          onDelete={async (id) => {
            const ok = await menu.deleteItem(id);
            if (ok) toast.show('Item deleted');
            return ok;
          }}
          onAddCategory={menu.addCategory}
          onUploadImage={menu.uploadItemImage}
        />
      )}
      {panel?.kind === 'group' && (
        <GroupPanel
          key={panel.group?.id ?? 'new'}
          group={panel.group}
          onClose={() => setPanel(null)}
          onSave={async (g) => {
            const ok = await menu.saveGroup(g);
            if (ok) toast.show('Option group saved');
            return ok;
          }}
        />
      )}
      {importing && <ImportModal onClose={() => setImporting(false)} onImport={menu.importCsv} />}
      <Toast message={toast.message} side="left" />
    </>
  );
}
