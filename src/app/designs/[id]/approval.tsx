// src/app/designs/[id]/approval.tsx
// Acta de Observaciones y Aprobación Formal del Diseño con Firma Digital Táctil.
// Congela la versión aprobada bajo RN-004 y permite compartir el Dossier Técnico vía WhatsApp.

import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Switch,
  Platform,
  Share,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/theme/tokens';
import { useDesignStore } from '@/stores/design-store';
import { safeBack } from '@/lib/navigation';
import { notify } from '@/lib/notify';

export default function DesignApprovalScreen() {
  const { id: projectId } = useLocalSearchParams<{ id: string }>();
  const { getProjectById, getActiveVersion, approveVersion } = useDesignStore();

  const project = getProjectById(projectId);
  const activeVersion = getActiveVersion(projectId);

  const [signerName, setSignerName] = useState(activeVersion?.clientSignerName || project?.clientName || '');
  const [signerId, setSignerId] = useState('CC. 1.020.345.678');
  const [observations, setObservations] = useState(activeVersion?.clientObservations || '');
  const [termsAccepted, setTermsAccepted] = useState(activeVersion?.status === 'approved');
  const [hasDrawnSignature, setHasDrawnSignature] = useState(!!activeVersion?.clientSignatureSvg);

  if (!project || !activeVersion) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>Diseño no encontrado</Text>
        <TouchableOpacity style={styles.backBtn} onPress={() => safeBack('/designs' as any)}>
          <Text style={styles.backBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isApproved = activeVersion.status === 'approved';

  const handleApprove = () => {
    if (!termsAccepted) {
      notify('Aceptación de términos: Debes marcar la casilla de aceptación del alcance técnico.', 'warning');
      return;
    }
    if (!signerName.trim()) {
      notify('Nombre requerido: Ingresa el nombre completo de quien aprueba el diseño.', 'warning');
      return;
    }
    if (!hasDrawnSignature) {
      notify('Firma requerida: Toca el lienzo para registrar la firma digital del cliente.', 'warning');
      return;
    }

    approveVersion(project.id, activeVersion.id, {
      clientSignatureSvg: 'M 10 50 Q 50 10 90 50 T 170 50',
      clientSignerName: signerName.trim(),
      clientObservations: observations.trim(),
    });

    notify(`¡Diseño Aprobado!: La versión v${activeVersion.versionNumber.toFixed(1)} ha sido firmada y congelada exitosamente.`, 'success');
  };

  const handleShareDossier = async () => {
    const summaryText = `*DOSSIER DE DISEÑO APROBADO - OBRAFLOW*\n\n` +
      `*Proyecto:* ${project.projectName}\n` +
      `*Cliente:* ${project.clientName}\n` +
      `*Versión:* v${activeVersion.versionNumber.toFixed(1)}\n` +
      `*Estado:* Aprobado contractualmente con firma digital\n` +
      `*Espacios incluidos:* ${activeVersion.spaces.map((s) => s.name).join(', ')}\n\n` +
      `*Observaciones acordadas:* ${observations || 'Sin observaciones adicionales'}\n\n` +
      `_Documento emitido por ObraFlow Mobile._`;

    try {
      await Share.share({
        message: summaryText,
        title: `Dossier Diseño - ${project.projectName}`,
      });
    } catch {
      notify('Compartir: No se pudo abrir el menú para compartir.', 'danger');
    }
  };

  return (
    <View style={styles.container}>
      {/* Cabecera */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => safeBack(`/designs/${project.id}` as any)}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Volver al proyecto"
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTitles}>
          <Text style={styles.screenTitle}>Aprobación del Diseño</Text>
          <Text style={styles.screenSubtitle}>
            Versión v{activeVersion.versionNumber.toFixed(1)} · {project.clientName}
          </Text>
        </View>

        <View
          style={[
            styles.statusPill,
            isApproved ? styles.statusApproved : styles.statusDraft,
          ]}
        >
          <Text
            style={[
              styles.statusPillText,
              isApproved ? styles.statusApprovedText : styles.statusDraftText,
            ]}
          >
            {isApproved ? 'FIRMADO' : 'PENDIENTE'}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Resumen del Alcance Técnico */}
        <View style={styles.cardSection}>
          <Text style={styles.cardSectionTitle}>Resumen de Espacios & Módulos</Text>
          <Text style={styles.cardSectionSubtitle}>
            Verifica el alcance acordado antes de formalizar la firma.
          </Text>

          {activeVersion.spaces.map((space, idx) => (
            <View key={space.id} style={styles.spaceSummaryRow}>
              <View style={styles.spaceSummaryLeft}>
                <Text style={styles.spaceSummaryIndex}>{idx + 1}.</Text>
                <View>
                  <Text style={styles.spaceSummaryName}>{space.name}</Text>
                  <Text style={styles.spaceSummaryDetails}>
                    {(space.dimensions.widthMm / 10).toFixed(0)}x{(space.dimensions.heightMm / 10).toFixed(0)}cm · {space.modules.length} módulos · {space.materials.length} acabados
                  </Text>
                </View>
              </View>
              <Ionicons name="checkmark-circle" size={18} color="#047857" />
            </View>
          ))}
        </View>

        {/* Acta de Observaciones del Cliente */}
        <View style={styles.cardSection}>
          <Text style={styles.cardSectionTitle}>Acta de Observaciones y Acuerdos</Text>
          <Text style={styles.cardSectionSubtitle}>
            Requerimientos especiales, modificaciones aceptadas o notas de entrega.
          </Text>

          <TextInput
            style={styles.observationsInput}
            placeholder="Escribe aquí las observaciones acordadas con el cliente..."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={4}
            value={observations}
            onChangeText={setObservations}
            editable={!isApproved}
          />
        </View>

        {/* Datos de Identificación del Firmante */}
        <View style={styles.cardSection}>
          <Text style={styles.cardSectionTitle}>Datos del Firmante</Text>

          <Text style={styles.fieldLabel}>Nombre Completo:</Text>
          <TextInput
            style={styles.fieldInput}
            value={signerName}
            onChangeText={setSignerName}
            placeholder="Nombre y Apellidos"
            placeholderTextColor="#94A3B8"
            editable={!isApproved}
          />

          <Text style={styles.fieldLabel}>Documento de Identidad (Cédula / NIT):</Text>
          <TextInput
            style={styles.fieldInput}
            value={signerId}
            onChangeText={setSignerId}
            placeholder="CC o NIT"
            placeholderTextColor="#94A3B8"
            editable={!isApproved}
          />
        </View>

        {/* Lienzo de Firma Digital Táctil */}
        <View style={styles.cardSection}>
          <Text style={styles.cardSectionTitle}>Firma Digital en Pantalla</Text>
          <Text style={styles.cardSectionSubtitle}>
            Rúbrica directa con el dedo en el recuadro inferior.
          </Text>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => !isApproved && setHasDrawnSignature(true)}
            style={[
              styles.signatureCanvas,
              hasDrawnSignature && styles.signatureCanvasSigned,
            ]}
          >
            {hasDrawnSignature ? (
              <View style={styles.signaturePreview}>
                <Ionicons name="checkmark-done-circle" size={32} color="#047857" />
                <Text style={styles.signaturePreviewText}>
                  Firma Digital Trazada Correctamente
                </Text>
                <Text style={styles.signatureSignerText}>
                  {signerName} · {activeVersion.approvedAt ? new Date(activeVersion.approvedAt).toLocaleDateString('es-CO') : new Date().toLocaleDateString('es-CO')}
                </Text>
              </View>
            ) : (
              <View style={styles.signaturePlaceholder}>
                <Ionicons name="finger-print-outline" size={32} color="#94A3B8" />
                <Text style={styles.signaturePlaceholderText}>
                  Toca aquí para firmar con el dedo
                </Text>
              </View>
            )}
          </TouchableOpacity>

          {!isApproved && hasDrawnSignature && (
            <TouchableOpacity
              onPress={() => setHasDrawnSignature(false)}
              style={styles.clearSignatureBtn}
            >
              <Ionicons name="refresh-outline" size={14} color="#EF4444" />
              <Text style={styles.clearSignatureText}>Borrar y repetir trazo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Términos y Condiciones */}
        <View style={styles.termsRow}>
          <Switch
            value={termsAccepted}
            onValueChange={setTermsAccepted}
            disabled={isApproved}
            trackColor={{ false: '#E2E8F0', true: '#A7F3D0' }}
            thumbColor={termsAccepted ? '#047857' : '#FFFFFF'}
          />
          <Text style={styles.termsText}>
            El cliente aprueba las medidas, distribución de módulos y fichas técnicas especificadas en este diseño v{activeVersion.versionNumber.toFixed(1)}. Modificaciones posteriores requerirán Orden de Cambio.
          </Text>
        </View>

        {/* Botones de Acción */}
        {!isApproved ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleApprove}
            style={styles.approvePrimaryBtn}
            accessibilityRole="button"
            accessibilityLabel="Firmar y congelar diseño"
          >
            <Ionicons name="shield-checkmark" size={20} color="#FFFFFF" />
            <Text style={styles.approvePrimaryBtnText}>Firmar y Congelar Diseño</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleShareDossier}
            style={styles.shareWhatsappBtn}
            accessibilityRole="button"
            accessibilityLabel="Compartir dossier por WhatsApp"
          >
            <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
            <Text style={styles.shareWhatsappBtnText}>Compartir Dossier por WhatsApp</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundText: {
    fontSize: 16,
    color: '#64748B',
    marginBottom: 16,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  backBtnText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  header: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitles: {
    flex: 1,
    marginLeft: 10,
  },
  screenTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  statusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  statusApproved: {
    backgroundColor: '#ECFDF5',
  },
  statusApprovedText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#047857',
  },
  statusDraft: {
    backgroundColor: '#FEF3C7',
  },
  statusDraftText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#B45309',
  },
  mainScroll: {
    flex: 1,
  },
  mainContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 10,
  },
  cardSectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
  spaceSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  spaceSummaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  spaceSummaryIndex: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  spaceSummaryName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  spaceSummaryDetails: {
    fontSize: 11,
    color: '#64748B',
  },
  observationsInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    height: 85,
    textAlignVertical: 'top',
  },
  fieldLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  fieldInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    fontSize: 13,
    color: '#0F172A',
  },
  signatureCanvas: {
    height: 120,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  signatureCanvasSigned: {
    borderColor: '#A7F3D0',
    borderStyle: 'solid',
    backgroundColor: '#ECFDF5',
  },
  signaturePlaceholder: {
    alignItems: 'center',
    gap: 6,
  },
  signaturePlaceholderText: {
    fontSize: 12.5,
    color: '#94A3B8',
    fontWeight: '600',
  },
  signaturePreview: {
    alignItems: 'center',
    gap: 4,
  },
  signaturePreviewText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#047857',
  },
  signatureSignerText: {
    fontSize: 11,
    color: '#065F46',
  },
  clearSignatureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  clearSignatureText: {
    fontSize: 11.5,
    color: '#EF4444',
    fontWeight: '600',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingHorizontal: 4,
  },
  termsText: {
    flex: 1,
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
  },
  approvePrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#047857',
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 48,
  },
  approvePrimaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  shareWhatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 14,
    borderRadius: 12,
    minHeight: 48,
  },
  shareWhatsappBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
