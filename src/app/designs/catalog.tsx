// src/app/designs/catalog.tsx
// Catálogo Maestro de Presets de Especificaciones Técnicas y Acabados (HU-Design).
// Permite consultar y filtrar tableros, cubiertas, herrajes de cierre suave, griferías y electrodomésticos.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Colors } from '@/theme/tokens';
import {
  useDesignCatalogStore,
  type CatalogCategory,
  type CatalogMaterialPreset,
} from '@/stores/design-catalog-store';
import { QuickCreateFinishForm } from '@/components/designs/QuickCreateFinishForm';
import { Toast } from '@/components/ui/Toast';
import { safeBack } from '@/lib/navigation';

export default function DesignCatalogScreen() {
  const { origen } = useLocalSearchParams<{ origen?: string }>();
  const { presets, addPreset } = useDesignCatalogStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [createFormOpen, setCreateFormOpen] = useState(false);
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
            onChangeText={setSearchQuery}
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
              onPress={() => setSelectedCategory(cat.id)}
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

        {filteredPresets.length === 0 && !createFormOpen ? (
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

        {filteredPresets.map((preset: CatalogMaterialPreset) => (
          <View key={preset.id} style={styles.presetCard}>
            <View style={styles.presetTop}>
              <View
                style={[
                  styles.sampleSwatch,
                  { backgroundColor: preset.sampleColorHex || '#CBD5E1' },
                ]}
              />
              <View style={styles.presetInfo}>
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryBadgeText}>{preset.categoryLabel}</Text>
                </View>
                <Text style={styles.presetName}>{preset.name}</Text>
                <Text style={styles.presetBrand}>
                  {preset.brand} · {preset.reference}
                </Text>
              </View>
            </View>

            <View style={styles.presetDetailsRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="color-palette-outline" size={13} color="#64748B" />
                <Text style={styles.presetColor}>
                  Acabado: <Text style={styles.boldText}>{preset.colorFinish}</Text>
                </Text>
              </View>
              {preset.thicknessMm && (
                <Text style={styles.presetThickness}>
                  Espesor: {preset.thicknessMm} mm
                </Text>
              )}
            </View>

            <Text style={styles.presetDesc}>{preset.description}</Text>

            {preset.estimatedPrice && (
              <View style={styles.presetFooter}>
                <Text style={styles.presetPriceLabel}>Precio Referencial:</Text>
                <Text style={styles.presetPriceValue}>
                  $ {preset.estimatedPrice.toLocaleString('es-CO')}
                </Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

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
