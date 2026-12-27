import { useMemo, useState } from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { useAuth } from '../context/AuthContext';
import { type TabKey } from '../components/masterData/types';
import { btnPrimary } from '../components/masterData/styles';
import { Modal, ErrorBanner } from '../components/masterData/ui';
import { useMasterData } from '../components/masterData/useMasterData';
import { useMasterDataForm } from '../components/masterData/useMasterDataForm';
import { CompaniesTable } from '../components/masterData/CompaniesTable';
import { DepartmentsTable } from '../components/masterData/DepartmentsTable';
import { SectionsTable } from '../components/masterData/SectionsTable';
import { VehiclesTable } from '../components/masterData/VehiclesTable';
import { FuelMatrixTable } from '../components/masterData/FuelMatrixTable';
import { FuelTypesTable } from '../components/masterData/FuelTypesTable';
import { MasterDataForm } from '../components/masterData/MasterDataForm';
import { DeleteConfirm } from '../components/masterData/DeleteConfirm';

export function MasterDataPage() {
  const { t } = useI18n();
  const { hasAny } = useAuth();
  const isAdmin = hasAny(['admin']);

  const [activeTab, setActiveTab] = useState<TabKey>('departments');

  const data = useMasterData(activeTab);
  const {
    departments, sections, vehicles, fuelTypes, companies, matrix, matrixSaving, loading, error,
    departmentName, fuelTypeName, refreshActive, toggleMatrixCell,
  } = data;
  const form = useMasterDataForm(activeTab, data, refreshActive);

  /* ---------------- derived ---------------- */

  const tabs = useMemo<{ key: TabKey; label: string }[]>(
    () => [
      { key: 'companies', label: t('companies') },
      { key: 'departments', label: t('department') },
      { key: 'sections', label: t('section') },
      { key: 'vehicles', label: t('vehicle') },
      { key: 'fuel_types', label: t('fuelType') },
      { key: 'fuel_matrix', label: t('fuelMatrix') },
    ],
    [t],
  );

  const modalTitle = form.editingId ? t('edit') : t('add');
  const submitLabel = form.editingId ? t('save') : t('create');
  const isLoading = loading[activeTab];
  const tabError = error[activeTab];

  const canEditMatrix = hasAny(['admin', 'gsm']);

  /* ---------------- render ---------------- */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">{t('masterData')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {tabs.find((x) => x.key === activeTab)?.label}
          </p>
        </div>
        {isAdmin && (
          <button type="button" onClick={form.openCreate} className={btnPrimary}>
            <Plus className="h-4 w-4" />
            {t('add')}
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              activeTab === tab.key
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Error */}
      {tabError && (
        <div className="mb-2">
          <ErrorBanner message={tabError} />
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <>
          {activeTab === 'companies' && (
            <CompaniesTable companies={companies} isAdmin={isAdmin} openEdit={form.openEdit} setDeleteTarget={form.setDeleteTarget} />
          )}

          {activeTab === 'departments' && (
            <DepartmentsTable departments={departments} companies={companies} isAdmin={isAdmin} openEdit={form.openEdit} setDeleteTarget={form.setDeleteTarget} />
          )}

          {activeTab === 'sections' && (
            <SectionsTable sections={sections} departmentName={departmentName} isAdmin={isAdmin} openEdit={form.openEdit} setDeleteTarget={form.setDeleteTarget} />
          )}

          {activeTab === 'vehicles' && (
            <VehiclesTable
              vehicles={vehicles}
              departmentName={departmentName}
              fuelTypeName={fuelTypeName}
              isAdmin={isAdmin} openEdit={form.openEdit} setDeleteTarget={form.setDeleteTarget}
            />
          )}

          {activeTab === 'fuel_matrix' && (
            <FuelMatrixTable
              departments={departments}
              fuelTypes={fuelTypes}
              matrix={matrix}
              matrixSaving={matrixSaving}
              canEditMatrix={canEditMatrix}
              toggleMatrixCell={toggleMatrixCell}
            />
          )}

          {activeTab === 'fuel_types' && (
            <FuelTypesTable fuelTypes={fuelTypes} isAdmin={isAdmin} openEdit={form.openEdit} setDeleteTarget={form.setDeleteTarget} />
          )}
        </>
      )}

      {/* Create / Edit modal */}
      <Modal open={form.modalOpen} onClose={form.closeModal} title={modalTitle}>
        <MasterDataForm
          activeTab={activeTab}
          departments={departments}
          companies={companies}
          fuelTypes={fuelTypes}
          form={form}
          submitLabel={submitLabel}
        />
      </Modal>

      {/* Delete confirmation modal */}
      <DeleteConfirm
        deleteTarget={form.deleteTarget}
        setDeleteTarget={form.setDeleteTarget}
        deleting={form.deleting}
        confirmDelete={form.confirmDelete}
      />
    </div>
  );
}

export default MasterDataPage;
