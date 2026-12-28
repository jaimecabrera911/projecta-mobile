// Acta de entrega de obra: datos, verificación, observaciones, evidencias y firmas.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DateField } from '@/components/ui/DateField';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { Badge } from '@/components/ui/Badge';
import { FileDropzone, type FileItem } from '@/components/ui/FileDropzone';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { openFile } from '@/features/costing/attachments';
import { PROJECT_STATUS, type ProjectStatus } from '@/features/projects/lifecycle';
import { captureOrPickPhoto } from '@/lib/image-utils';
import { platformApi } from '@/features/platform/api';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { Colors, Radii, Spacing, Typography } from '@/theme/tokens';
import { deliveryApi, type ActClient, type ActInput, type ActType, type DeliveryAct } from '../api';
import { ACT_FILE_HINT, MAX_ACT_FILES, pickActFiles, toActFile } from '../files';
import { initialAct, missingToEmit } from '../form';
import { ActChecklist } from './ActChecklist';
import { ActClientCard } from './ActClientCard';
import { ActReceiverSelect } from './ActReceiverSelect';
import { ActSection } from './ActSection';
import { ActSignature } from './ActSignature';
import { WarrantyField } from './WarrantyField';

const TYPES: { value: ActType; label: string }[] = [
  { value: 'partial', label: 'Entrega parcial' },
  { value: 'final', label: 'Entrega final' },
];

interface Props {
  projectId: string;
  status: ProjectStatus;
  /** Obras entre las que se puede elegir. */
  projects: { value: string; label: string }[];
  onProjectChange: (projectId: string) => void;
  client: ActClient;
  onContactsChanged: () => Promise<void>;
  /** La entrega final solo procede con la obra en revisión. */
  finalAllowed: boolean;
  draft: DeliveryAct | null;
  onEmitted: () => void;
}

export function DeliveryActForm({ projectId, status, projects, onProjectChange, client, onContactsChanged, finalAllowed, draft, onEmitted }: Props) {
  const [act, setAct] = useState<ActInput>(() => initialAct(draft, '', finalAllowed));
  const [initialObservations] = useState(act.observations);
  const [files, setFiles] = useState<FileItem[]>(() => (draft?.attachments ?? []).map((a) => ({ uri: a.url, name: a.name, type: a.type, size: a.size })));
  const [members, setMembers] = useState<{ value: string; label: string }[]>([]);
  const [signatures, setSignatures] = useState<{ contractor: string | null; client: string | null }>({ contractor: null, client: null });
  const [accepted, setAccepted] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [busy, setBusy] = useState<'draft' | 'emit' | null>(null);
  const set = (patch: Partial<ActInput>) => setAct((current) => ({ ...current, ...patch }));

  useEffect(() => {
    platformApi.listMembers({ limit: 100 }).then(
      (res) => setMembers(res.data.filter((m) => m.activo !== false).map((m) => ({ value: m.userId, label: m.name }))),
      (err) => notify(errorMessage(err), 'danger')
    );
  }, []);

  const observed = act.items.some((i) => i.status === 'observed');
  const conforming = act.items.filter((i) => i.status === 'ok').length;
  const missing = missingToEmit(act, signatures, accepted);
  const deliveredBy = members.find((m) => m.value === act.deliveredByUserId)?.label ?? 'Selecciona quién entrega';

  /** Sube lo nuevo y conserva las rutas, para no subir dos veces si el envío falla. */
  const uploadedInput = async (): Promise<ActInput> => {
    const uploaded: FileItem[] = [];
    for (const file of files) {
      uploaded.push(file.uri.startsWith('/') ? file : { ...file, uri: (await deliveryApi.uploadFile(projectId, file)).url });
    }
    setFiles(uploaded);
    return { ...act, attachments: uploaded.map((f) => f.uri) };
  };

  const addFiles = (found: (FileItem | null)[]) =>
    setFiles((current) => [...current, ...found.filter((f): f is FileItem => f !== null)].slice(0, MAX_ACT_FILES));

  const dropFiles = async (dropped: File[]) =>
    addFiles(await Promise.all(dropped.map((f) => toActFile(URL.createObjectURL(f), f.name, f.type, f.size))));

  const takePhoto = async () => {
    const uri = await captureOrPickPhoto({ source: 'camera', maxDimension: 1200 });
    if (uri) addFiles([{ uri, name: `foto-${Date.now()}.jpg`, type: 'image/jpeg' }]);
  };

  const days = act.remediationDate
    ? Math.round((Date.parse(act.remediationDate) - Date.parse(act.deliveryDate)) / 86_400_000)
    : null;

  const run = async (kind: 'draft' | 'emit') => {
    setBusy(kind);
    try {
      const input = await uploadedInput();
      if (kind === 'draft') {
        await deliveryApi.saveDraft(projectId, input);
        notify('Borrador guardado.', 'success');
      } else {
        await deliveryApi.emit(projectId, {
          ...input,
          contractorSignature: signatures.contractor!,
          clientSignature: signatures.client!,
        });
        notify(input.type === 'final' ? 'Obra entregada y cerrada.' : 'Acta parcial emitida.', 'success');
        onEmitted();
      }
    } catch (err) {
      notify(errorMessage(err), 'danger');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={!drawing} keyboardShouldPersistTaps="handled">
        <View style={styles.intro} testID="act-header">
          <View style={styles.heading}>
            <View style={styles.badges}>
              <Badge label={draft?.number ?? 'Borrador'} variant="neutral" />
              <Badge label={PROJECT_STATUS[status].label} variant={PROJECT_STATUS[status].variant} />
            </View>
            <Text style={styles.title}>Acta de Entrega de Obra</Text>
            <Text style={styles.help}>Registro formal de recepción técnica, observaciones y conformidad de las partes.</Text>
          </View>
          <View style={styles.typeBox}>
            <Text style={styles.label}>Tipo de entrega</Text>
            {finalAllowed ? (
              <SegmentedControl testID="act-type" options={TYPES} value={act.type} onChange={(type) => set({ type })} />
            ) : (
              <Text style={styles.help}>Parcial. La final se habilita con la obra en revisión.</Text>
            )}
          </View>
        </View>

        <ActSection step={1} title="Datos del proyecto y recepción" testID="act-section-data">
          <View style={styles.row}>
            <View style={styles.wide}>
              <SearchableSelect
                testID="act-project"
                label="Proyecto / obra *"
                placeholder="Selecciona la obra"
                options={projects}
                value={projectId}
                onChange={onProjectChange}
              />
            </View>
            <View style={styles.column}>
              <DateField testID="act-date" label="Fecha de entrega *" value={act.deliveryDate} onChange={(deliveryDate) => set({ deliveryDate })} />
            </View>
          </View>
          <ActClientCard client={client} />
          <View style={styles.row}>
            <View style={styles.column}>
              <SearchableSelect
                testID="act-delivered-by"
                label="Entrega por contratista *"
                placeholder="Selecciona una persona"
                options={members}
                value={act.deliveredByUserId}
                onChange={(deliveredByUserId) => set({ deliveredByUserId })}
              />
            </View>
            <View style={styles.column}>
              <ActReceiverSelect client={client} value={act.receiverName} onChange={set} onContactsChanged={onContactsChanged} />
            </View>
          </View>
          <View style={styles.row}>
            <View style={styles.column}>
              <Input testID="act-receiver-id" label="Cédula de quien recibe *" value={act.receiverIdNumber} onChangeText={(receiverIdNumber) => set({ receiverIdNumber })} />
            </View>
            <View style={styles.column}>
              <Input testID="act-receiver-role" label="Cargo o calidad" placeholder="Propietario, interventor..." value={act.receiverRole} onChangeText={(receiverRole) => set({ receiverRole })} />
            </View>
          </View>
          <WarrantyField months={act.warrantyMonths} from={act.deliveryDate} onChange={(warrantyMonths) => set({ warrantyMonths })} />
        </ActSection>

        <ActSection step={2} title="Verificación técnica de entrega" summary={`${conforming} de ${act.items.length} conformes`} testID="act-section-checklist">
          <ActChecklist items={act.items} onChange={(items) => set({ items })} />
        </ActSection>

        <ActSection step={3} title="Observaciones y pendientes (Punch list)" testID="act-section-observations">
          <View style={styles.row}>
            <View style={styles.wide}>
              <Text style={styles.label}>Observaciones o compromisos de subsanación{observed ? ' *' : ''}</Text>
              <RichTextEditor
                testID="act-observations"
                initialHtml={initialObservations}
                onChange={(html) => set({ observations: html.replace(/<\/?html>/g, '').trim() })}
                height={200}
                placeholder="Detalle de pendientes y acuerdos..."
              />
            </View>
            <View style={styles.column}>
              <DateField
                testID="act-remediation-date"
                label={`Plazo de subsanación${observed ? ' *' : ''}`}
                value={act.remediationDate ?? ''}
                minDate={act.deliveryDate}
                onChange={(remediationDate) => set({ remediationDate })}
              />
              {days !== null && <Text style={styles.help}>{days === 1 ? '1 día calendario' : `${days} días calendario`}</Text>}
            </View>
          </View>
        </ActSection>

        <ActSection step={4} title="Adjuntos y evidencias" summary={files.length === 1 ? '1 archivo' : `${files.length} archivos`} testID="act-section-files">
          <FileDropzone
            testID="act-attachments"
            items={files}
            hint={ACT_FILE_HINT}
            onPick={() => void pickActFiles().then(addFiles)}
            onTakePhoto={() => void takePhoto()}
            onDrop={(dropped) => void dropFiles(dropped)}
            onRemove={(index) => setFiles((current) => current.filter((_, i) => i !== index))}
            onOpen={(file) => void openFile(file)}
          />
        </ActSection>

        <ActSection step={5} title="Conformidad y firmas digitales" testID="act-section-signatures">
          <View style={styles.row}>
            <ActSignature
              testID="act-signature-contractor"
              title="Entrega · Contratista"
              caption={deliveredBy}
              onChange={(contractor) => setSignatures((s) => ({ ...s, contractor }))}
              onDrawingChange={setDrawing}
            />
            <ActSignature
              testID="act-signature-client"
              title="Recibe · Cliente o interventoría"
              caption={[act.receiverName, act.receiverRole].filter(Boolean).join(' · ') || 'Indica quién recibe'}
              onChange={(client) => setSignatures((s) => ({ ...s, client }))}
              onDrawingChange={setDrawing}
            />
          </View>
          <TouchableOpacity
            style={styles.accept}
            onPress={() => setAccepted(!accepted)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accepted }}
            testID="act-accept"
          >
            <Ionicons name={accepted ? 'checkbox' : 'square-outline'} size={24} color={Colors.primary} />
            <Text style={styles.acceptText}>
              Las partes declaran haber inspeccionado los trabajos ejecutados y dejan constancia de su recepción conforme a las
              observaciones registradas en esta acta.
            </Text>
          </TouchableOpacity>
        </ActSection>
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText} testID="act-missing">
          {missing.length ? `Falta: ${missing.join(', ')}.` : 'Se generará copia en PDF en la Bitácora del proyecto.'}
        </Text>
        <Button testID="act-save-draft" label="Guardar borrador" variant="outline" loading={busy === 'draft'} disabled={busy !== null} onPress={() => void run('draft')} />
        <Button testID="act-emit" label="Emitir y firmar acta" variant="success" loading={busy === 'emit'} disabled={busy !== null || missing.length > 0} onPress={() => void run('emit')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: '100%', maxWidth: 920, alignSelf: 'center', padding: Spacing.md, gap: Spacing.md },
  intro: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.md },
  heading: { flexGrow: 1, flexBasis: 320, gap: Spacing.xs },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  title: { ...Typography.headline, color: Colors.secondary },
  typeBox: { gap: Spacing.xs },
  help: { ...Typography.body, color: Colors.textSecondary },
  label: { ...Typography.bodyBold, color: Colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.sm },
  wide: { flexGrow: 2, flexBasis: 320 },
  column: { flexGrow: 1, flexBasis: 220 },
  accept: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: Radii.md },
  acceptText: { ...Typography.body, color: Colors.text, flex: 1 },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  footerText: { ...Typography.caption, color: Colors.textSecondary, flexGrow: 1, flexBasis: 220 },
});
