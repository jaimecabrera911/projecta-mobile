// Genera un enlace nuevo (revoca el anterior) y lo comparte por WhatsApp u otra app.
import React, { useState } from 'react';
import { Platform, Share, type StyleProp, type ViewStyle } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { buildPortalLink } from '@/lib/api-config';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { useBudgetStore } from '@/stores/budget-store';
import { Colors } from '@/theme/tokens';
import { createPortalLink, type PortalTarget } from '../api';

interface Props {
  target: PortalTarget;
  label: string;
  testID: string;
  style?: StyleProp<ViewStyle>;
}

export function SharePortalButton({ target, label, testID, style }: Props) {
  const [busy, setBusy] = useState(false);

  const share = async () => {
    setBusy(true);
    try {
      const { token } = await createPortalLink(target);
      const link = buildPortalLink(token);
      // Un enlace nuevo tras "pedir cambios" sube la versión del presupuesto en el servidor.
      if ('budgetId' in target) await useBudgetStore.getState().fetchBudgets();
      if (Platform.OS === 'web') {
        await Clipboard.setStringAsync(link);
        notify('Enlace copiado. Pégalo en WhatsApp.', 'success');
      } else {
        await Share.share({ message: `Revisa tu propuesta y el avance de tu obra: ${link}` });
      }
    } catch (e) {
      notify(`No se pudo compartir el enlace. ${errorMessage(e)}`, 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      testID={testID}
      label={label}
      variant="outline"
      loading={busy}
      disabled={busy}
      icon={<Ionicons name="share-social-outline" size={18} color={Colors.secondary} />}
      onPress={() => void share()}
      style={style}
    />
  );
}
