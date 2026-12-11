import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import {
  CATALOG_CATEGORIES,
  CATALOG_CATEGORY_LABELS,
  type CatalogCategory,
  type CatalogMaterialPreset,
} from '@/stores/design-catalog-store';

interface QuickCreateFinishFormProps {
  initialPreset?: CatalogMaterialPreset | null;
  initialName?: string;
  initialCategory?: CatalogCategory;
  submitLabel?: string;
  onSubmit: (preset: Omit<CatalogMaterialPreset, 'id'>) => void;
  onCancel: () => void;
}

const DEFAULT_SWATCH_BY_CATEGORY: Record<CatalogCategory, string> = {
  board: '#A37A58',
  countertop: '#E2E8F0',
  hardware: '#475569',
  appliance: '#1E293B',
  fixture: '#94A3B8',
  floor_wall: '#CBD5E1',
};

export function QuickCreateFinishForm({
  initialPreset,
  initialName = '',
  initialCategory = 'board',
  submitLabel = 'Guardar acabado',
  onSubmit,
  onCancel,
}: QuickCreateFinishFormProps) {
  const [category, setCategory] = useState<CatalogCategory>(initialPreset?.category ?? initialCategory);
  const [name, setName] = useState(initialPreset?.name ?? initialName);
  const [brand, setBrand] = useState(initialPreset?.brand ?? '');
  const [reference, setReference] = useState(initialPreset?.reference ?? '');
  const [colorFinish, setColorFinish] = useState(initialPreset?.colorFinish ?? '');
  const [estimatedPriceText, setEstimatedPriceText] = useState(
    initialPreset?.estimatedPrice ? String(initialPreset.estimatedPrice) : '',
  );
  const [description, setDescription] = useState(initialPreset?.description ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg('Ingresa el nombre del acabado o material.');
      return;
    }

    const numericPrice = Number(estimatedPriceText.replace(/[^0-9.]/g, ''));
    onSubmit({
      category,
      categoryLabel: CATALOG_CATEGORY_LABELS[category],
      name: cleanName,
      brand: brand.trim() || 'Personalizado',
      reference: reference.trim() || 'A medida',
      colorFinish: colorFinish.trim() || 'Estándar',
      sampleColorHex: DEFAULT_SWATCH_BY_CATEGORY[category],
      estimatedPrice: Number.isFinite(numericPrice) && numericPrice > 0 ? numericPrice : undefined,
      description: description.trim() || 'Acabado personalizado agregado al catálogo.',
    });
  };

  return (
    <View style={styles.card} testID="quick-create-finish-form">
      <View style={styles.headerRow}>
         <Text style={styles.title}>{initialPreset ? 'Editar acabado' : 'Crear nuevo acabado'}</Text>
        <TouchableOpacity
          onPress={onCancel}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Cerrar formulario de nuevo acabado"
        >
          <Ionicons name="close" size={20} color="#64748B" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {CATALOG_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setCategory(cat.id)}
              style={[styles.chip, active && styles.chipActive]}
              accessibilityRole="button"
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {cat.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.field}>
        <Text style={styles.label}>Nombre del acabado / material *</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(text) => {
            setName(text);
            if (errorMsg) setErrorMsg(null);
          }}
          placeholder="Ej: Melamina RH 18mm o Cuarcita Taj Mahal"
          placeholderTextColor="#94A3B8"
          testID="finish-name-input"
        />
      </View>

      <View style={styles.row}>
        <View style={[styles.field, styles.halfField]}>
          <Text style={styles.label}>Marca</Text>
          <TextInput
            style={styles.input}
            value={brand}
            onChangeText={setBrand}
            placeholder="Ej: Pelíkano / Silestone"
            placeholderTextColor="#94A3B8"
          />
        </View>
        <View style={[styles.field, styles.halfField]}>
          <Text style={styles.label}>Referencia</Text>
          <TextInput
            style={styles.input}
            value={reference}
            onChangeText={setReference}
            placeholder="Ej: Roble Natural"
            placeholderTextColor="#94A3B8"
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.field, styles.halfField]}>
          <Text style={styles.label}>Color / Textura</Text>
          <TextInput
            style={styles.input}
            value={colorFinish}
            onChangeText={setColorFinish}
            placeholder="Ej: Mate anti-huella"
            placeholderTextColor="#94A3B8"
          />
        </View>
        <View style={[styles.field, styles.halfField]}>
          <Text style={styles.label}>Precio referencial</Text>
          <TextInput
            style={styles.input}
            value={estimatedPriceText}
            onChangeText={setEstimatedPriceText}
            placeholder="Ej: 240000"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Nota o descripción breve</Text>
        <TextInput
          style={styles.input}
          value={description}
          onChangeText={setDescription}
          placeholder="Uso recomendado o detalle técnico (opcional)"
          placeholderTextColor="#94A3B8"
        />
      </View>

      {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

      <View style={styles.actionsRow}>
        <TouchableOpacity
          onPress={onCancel}
          style={styles.cancelBtn}
          accessibilityRole="button"
        >
          <Text style={styles.cancelBtnText}>Cancelar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSave}
          style={styles.submitBtn}
          accessibilityRole="button"
          testID="save-new-finish-btn"
        >
          <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
          <Text style={styles.submitBtnText}>{submitLabel}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    padding: 14,
    gap: 10,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    minHeight: 34,
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  chipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  chipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  field: {
    gap: 4,
  },
  halfField: {
    flex: 1,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    minHeight: 40,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DC2626',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 2,
  },
  cancelBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  submitBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
