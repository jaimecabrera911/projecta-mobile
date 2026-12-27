import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '@/lib/error-message';
import { notify } from '@/lib/notify';
import { portalApi, type PortalData, type PortalSignature } from '../api';

/** `'proposal'` o el id de la orden de cambio que se está firmando. */
export type SignTarget = 'proposal' | (string & {});

export function usePortal(token: string) {
  const [data, setData] = useState<PortalData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signTarget, setSignTarget] = useState<SignTarget | null>(null);
  const [signing, setSigning] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    portalApi
      .get(token)
      .then((next) => alive && setData(next))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [token, attempt]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  const sign = async (signature: PortalSignature) => {
    if (!signTarget || signing) return;
    setSigning(true);
    try {
      setData(
        signTarget === 'proposal'
          ? await portalApi.signProposal(token, signature)
          : await portalApi.signChangeOrder(token, signTarget, signature)
      );
      setSignTarget(null);
      notify('Firma registrada. Gracias.', 'success');
    } catch (e) {
      notify(`No se registró la firma. ${errorMessage(e)}`, 'danger');
    } finally {
      setSigning(false);
    }
  };

  /** `'proposal'` pide cambios a la propuesta; un id rechaza ese adicional. */
  const pushBack = async (target: SignTarget, body: { name: string; comment: string }) => {
    try {
      await (target === 'proposal' ? portalApi.requestChanges(token, body) : portalApi.rejectChangeOrder(token, target, body));
      setData(await portalApi.get(token));
      notify('Enviamos tu respuesta.', 'success');
      return true;
    } catch (e) {
      notify(`No se envió. ${errorMessage(e)}`, 'danger');
      return false;
    }
  };

  return { data, error, retry, signTarget, setSignTarget, signing, sign, pushBack };
}
