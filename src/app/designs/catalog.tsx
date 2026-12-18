// src/app/designs/catalog.tsx
// Catálogo Maestro de Presets de Especificaciones Técnicas y Acabados (HU-Design).
// Permite consultar y filtrar tableros, cubiertas, herrajes de cierre suave, griferías y electrodomésticos.

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
   Platform,
   Modal,
 } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Colors } from '@/theme/tokens';
import {
  useDesignCatalogStore,
  type CatalogCategory,
  type CatalogMaterialPreset,
} from '@/stores/design-catalog-store';
import { QuickCreateFinishForm } from '@/features/designs/components/QuickCreateFinishForm';
import { DataTablePaginationFooter } from '@/components/ui/DataTablePaginationFooter';
import { Toast } from '@/components/ui/Toast';
import { ProductSuppliersSection } from '@/features/suppliers/components/ProductSuppliersSection';
import { safeBack } from '@/lib/navigation';

export default function DesignCatalogScreen() {
  const { origen } = useLocalSearchParams<{ origen?: string }>();
  const { presets, fetchPresets, addPreset, removePreset, updatePreset } = useDesignCatalogStore();

  useEffect(() => {
    void fetchPresets();
  }, [fetchPresets]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
   const [createFormOpen, setCreateFormOpen] = useState(false);
   const [editingPreset, setEditingPreset] = useState<CatalogMaterialPreset | null>(null);
   const [detailPreset, setDetailPreset] = useState<CatalogMaterialPreset | null>(null);
   const [toastMessage, setToastMessage] = useState<string | null>(null);

  const filteredPresets = presets.filter((preset) => {
    const matchesCategory = selectedCategory === 'all' || preset.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      preset.name.toLowerCase().includes(q) ||
      preset.brand.toLowerCase().includes(q) ||
      preset.reference.toLowerCase().includes(q) ||
      preset.colorFinish.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPresets.length / limit));
  const safePage = Math.min(page, totalPages);
  const pagedPresets = filteredPresets.slice((safePage - 1) * limit, safePage * limit);

  const categories = [
    { id: 'all', label: 'Todos' },
    { id: 'board', label: 'Tableros' },
    { id: 'countertop', label: 'Cubiertas' },
    { id: 'hardware', label: 'Herrajes' },
    { id: 'appliance', label: 'Electrodomésticos' },
    { id: 'fixture', label: 'Baños' },
    { id: 'floor_wall', label: 'Pisos y Muros' },
  ];

   const handleCreatePreset = (presetData: Omit<CatalogMaterialPreset, 'id'>) => {
     const created = addPreset(presetData);
     setCreateFormOpen(false);
     setSelectedCategory('all');
     setSearchQuery('');
     setToastMessage(`"${created.name}" agregado al catálogo`);
   };

   const handleUpdatePreset = (presetData: Omit<CatalogMaterialPreset, 'id'>) => {
     if (!editingPreset) return;
     updatePreset(editingPreset.id, presetData);
     setEditingPreset(null);
     setToastMessage(`"${presetData.name}" actualizado`);
   };

  return (
    <View style={styles.container}>
      {/* Cabecera */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          {origen === 'diseno' && (
            <TouchableOpacity
              onPress={() => safeBack('/designs' as any)}
              style={styles.backBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Volver"
            >
              <Ionicons name="arrow-back" size={22} color="#0F172A" />
            </TouchableOpacity>
          )}

          <View style={styles.headerTitles}>
            <Text style={styles.screenTitle}>Catálogo de Acabados</Text>
            <Text style={styles.screenSubtitle}>Presets estándar de la industria</Text>
          </View>

          <TouchableOpacity
            onPress={() => setCreateFormOpen((prev) => !prev)}
            style={styles.newFinishBtn}
            accessibilityRole="button"
            accessibilityLabel="Crear nuevo acabado"
            testID="catalog-new-finish-btn"
          >
            <Ionicons name={createFormOpen ? 'close' : 'add'} size={18} color="#FFFFFF" />
            <Text style={styles.newFinishBtnText}>
              {createFormOpen ? 'Cerrar' : 'Nuevo'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Buscador */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar por marca, referencia o color..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={(val) => { setSearchQuery(val); setPage(1); }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filtros de Categoría */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesScroll}
        >
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => { setSelectedCategory(cat.id); setPage(1); }}
              style={[
                styles.categoryChip,
                selectedCategory === cat.id && styles.categoryChipActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === cat.id && styles.categoryChipTextActive,
                ]}
              >
                {cat.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Lista de Presets */}
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {createFormOpen && (
          <QuickCreateFinishForm
            initialName={searchQuery.trim()}
            initialCategory={
              selectedCategory !== 'all' ? (selectedCategory as CatalogCategory) : 'board'
            }
            submitLabel="Guardar acabado"
            onSubmit={handleCreatePreset}
            onCancel={() => setCreateFormOpen(false)}
          />
        )}

         {editingPreset ? (
           <QuickCreateFinishForm
             initialPreset={editingPreset}
             submitLabel="Guardar cambios"
             onSubmit={handleUpdatePreset}
             onCancel={() => setEditingPreset(null)}
           />
         ) : null}

         {filteredPresets.length === 0 && !createFormOpen && !editingPreset ? (
          <View style={styles.emptyCard}>
            <Ionicons name="color-palette-outline" size={34} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No encontramos ese acabado</Text>
            <Text style={styles.emptySubtitle}>
              Puedes crearlo directamente aquí arriba para tenerlo disponible en tus diseños.
            </Text>
            <TouchableOpacity
              onPress={() => setCreateFormOpen(true)}
              style={styles.emptyCreateBtn}
              accessibilityRole="button"
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.emptyCreateBtnText}>
                {searchQuery.trim() ? `Crear "${searchQuery.trim()}"` : 'Crear nuevo acabado'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

         {filteredPresets.length > 0 ? (
           <View style={styles.tableWrap} testID="finishes-datatable">
             <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ width: '100%' }} contentContainerStyle={{ minWidth: '100%' }}>
               <View style={styles.table}>
                 <View style={[styles.tableRow, styles.tableHeader]}>
                   <Text style={[styles.tableHeaderText, styles.swatchColumn]}>Muestra</Text>
                   <Text style={[styles.tableHeaderText, styles.nameColumn]}>Acabado</Text>
                   <Text style={[styles.tableHeaderText, styles.categoryColumn]}>Categoría</Text>
                   <Text style={[styles.tableHeaderText, styles.brandColumn]}>Marca / referencia</Text>
                   <Text style={[styles.tableHeaderText, styles.finishColumn]}>Color / acabado</Text>
                    <Text style={[styles.tableHeaderText, styles.priceColumn]}>Precio ref.</Text>
                    <Text style={[styles.tableHeaderText, styles.actionsColumn]}>Acciones</Text>
                 </View>
                 {pagedPresets.map((preset: CatalogMaterialPreset, index) => (
                   <TouchableOpacity
                     key={preset.id}
                     activeOpacity={0.8}
                     onPress={() => setDetailPreset(preset)}
                     style={[styles.tableRow, index % 2 === 1 && styles.tableRowAlt]}
                     testID={`finish-row-${preset.id}`}
                   >
                     <View style={styles.swatchColumn}>
                       <View style={[styles.sampleSwatch, { backgroundColor: preset.sampleColorHex || '#CBD5E1' }]} />
                     </View>
                     <View style={styles.nameColumn}>
                       <Text numberOfLines={1} style={styles.tableName}>{preset.name}</Text>
                       <Text numberOfLines={1} style={styles.tableDescription}>{preset.description}</Text>
                     </View>
                     <Text style={[styles.tableText, styles.categoryColumn]}>{preset.categoryLabel}</Text>
                     <Text numberOfLines={1} style={[styles.tableText, styles.brandColumn]}>{preset.brand} · {preset.reference}</Text>
                     <Text numberOfLines={1} style={[styles.tableText, styles.finishColumn]}>{preset.colorFinish}</Text>
                     <Text style={[styles.tableText, styles.priceColumn]}>{preset.estimatedPrice ? `$ ${preset.estimatedPrice.toLocaleString('es-CO')}` : '—'}</Text>
                     <View style={styles.actionsColumn}>
                       <TouchableOpacity
                         onPress={(event) => {
                           event.stopPropagation();
                           setEditingPreset(preset);
                         }}
                         style={styles.tableAction}
                         testID={`finish-edit-${preset.id}`}
                       >
                         <Ionicons name="create-outline" size={18} color="#0F172A" />
                       </TouchableOpacity>
                       <TouchableOpacity
                         onPress={(event) => {
                           event.stopPropagation();
                           removePreset(preset.id);
                           setToastMessage(`"${preset.name}" eliminado del catálogo`);
                         }}
                         style={styles.tableAction}
                         testID={`finish-delete-${preset.id}`}
                       >
                         <Ionicons name="trash-outline" size={18} color={Colors.danger} />
                       </TouchableOpacity>
                     </View>
                   </TouchableOpacity>
                 ))}
                </View>
              </ScrollView>
              <DataTablePaginationFooter page={safePage} limit={limit} total={filteredPresets.length} totalPages={totalPages} itemLabelSingular="acabado" itemLabelPlural="acabados" testIDPrefix="finishes" onPageChange={setPage} onLimitChange={(next) => { setLimit(next); setPage(1); }} />
            </View>
          ) : null}
      </ScrollView>

       <Modal
         visible={!!detailPreset}
         transparent
         animationType="fade"
         onRequestClose={() => setDetailPreset(null)}
       >
         <View style={styles.detailOverlay}>
           <View style={styles.detailModal} testID="finish-detail-modal">
             <View style={styles.detailHeader}>
               <Text style={styles.detailTitle}>Detalle de acabado</Text>
               <TouchableOpacity onPress={() => setDetailPreset(null)} style={styles.detailClose}>
                 <Ionicons name="close" size={22} color="#475569" />
               </TouchableOpacity>
             </View>
             {detailPreset ? (
               <ScrollView contentContainerStyle={styles.detailContent}>
                 <View style={[styles.detailSwatch, { backgroundColor: detailPreset.sampleColorHex || '#CBD5E1' }]} />
                 <Text style={styles.detailName}>{detailPreset.name}</Text>
                 <Text style={styles.detailCategory}>{detailPreset.categoryLabel}</Text>
                 <Text style={styles.detailLabel}>Marca y referencia</Text>
                 <Text style={styles.detailValue}>{detailPreset.brand} · {detailPreset.reference}</Text>
                 <Text style={styles.detailLabel}>Color / acabado</Text>
                 <Text style={styles.detailValue}>{detailPreset.colorFinish}</Text>
                 {detailPreset.thicknessMm ? <><Text style={styles.detailLabel}>Espesor</Text><Text style={styles.detailValue}>{detailPreset.thicknessMm} mm</Text></> : null}
                 {detailPreset.estimatedPrice ? <><Text style={styles.detailLabel}>Precio referencial</Text><Text style={styles.detailPrice}>$ {detailPreset.estimatedPrice.toLocaleString('es-CO')}</Text></> : null}
                 <Text style={styles.detailLabel}>Descripción</Text>
                 <Text style={styles.detailValue}>{detailPreset.description}</Text>
                 <ProductSuppliersSection itemType="finish" itemId={detailPreset.id} />
               </ScrollView>
             ) : null}
           </View>
         </View>
       </Modal>

       <Toast
         visible={!!toastMessage}
        message={toastMessage ?? ''}
        onDismiss={() => setToastMessage(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  headerTitles: {
    flex: 1,
    marginLeft: 10,
  },
  newFinishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    borderRadius: 10,
    minHeight: 44,
    marginLeft: 8,
  },
  newFinishBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  screenTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    height: '100%',
  },
  categoriesScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  categoryChipActive: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  categoryChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  mainScroll: {
    flex: 1,
  },
  mainContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyCreateBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    minHeight: 44,
  },
  emptyCreateBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  tableWrap: {
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  table: { width: '100%', minWidth: 900 },
  tableRow: {
    alignItems: 'center',
    borderBottomColor: '#E2E8F0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    minHeight: 62,
    paddingHorizontal: 12,
  },
  tableHeader: { backgroundColor: '#0F172A', minHeight: 44 },
  tableRowAlt: { backgroundColor: '#F8FAFC' },
  tableHeaderText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  tableText: { color: '#475569', fontSize: 12.5 },
  tableName: { color: '#0F172A', fontSize: 13.5, fontWeight: '700' },
  tableDescription: { color: '#64748B', fontSize: 11.5, marginTop: 2 },
  swatchColumn: { width: 74 },
  nameColumn: { flex: 1, minWidth: 225, paddingRight: 12 },
  categoryColumn: { width: 150, paddingRight: 12 },
  brandColumn: { width: 180, paddingRight: 12 },
  finishColumn: { width: 160, paddingRight: 12 },
  priceColumn: { textAlign: 'right', width: 110 },
  actionsColumn: { flexDirection: 'row', gap: 6, justifyContent: 'flex-end', width: 104 },
  tableAction: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 6,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  detailOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  detailModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    maxHeight: '82%',
    maxWidth: 520,
    overflow: 'hidden',
    width: '100%',
  },
  detailHeader: {
    alignItems: 'center',
    borderBottomColor: '#E2E8F0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },
  detailTitle: { color: '#0F172A', fontSize: 17, fontWeight: '800' },
  detailClose: { alignItems: 'center', height: 44, justifyContent: 'center', width: 44 },
  detailContent: { gap: 6, padding: 16 },
  detailSwatch: { borderColor: '#E2E8F0', borderRadius: 10, borderWidth: 1, height: 96, marginBottom: 8, width: '100%' },
  detailName: { color: '#0F172A', fontSize: 20, fontWeight: '800' },
  detailCategory: { color: Colors.primary, fontSize: 13, fontWeight: '700', marginBottom: 12 },
  detailLabel: { color: '#64748B', fontSize: 12, fontWeight: '700', marginTop: 8 },
  detailValue: { color: '#334155', fontSize: 14, lineHeight: 20 },
  detailPrice: { color: '#047857', fontSize: 17, fontWeight: '800' },
  presetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 8,
  },
  presetTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  sampleSwatch: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  presetInfo: {
    flex: 1,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginBottom: 2,
  },
  categoryBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  presetName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  presetBrand: {
    fontSize: 12,
    color: '#64748B',
  },
  presetDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  presetColor: {
    fontSize: 12,
    color: '#475569',
  },
  boldText: {
    fontWeight: '700',
    color: '#1E293B',
  },
  presetThickness: {
    fontSize: 11.5,
    color: '#64748B',
  },
  presetDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  presetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  presetPriceLabel: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  presetPriceValue: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#047857',
  },
});
