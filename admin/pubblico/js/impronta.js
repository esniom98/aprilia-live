// Impronta, volto o blocco schermo: parla con il telefono. Lo usano la pagina per entrare e la pagina Sicurezza.
const daBase = (t) => Uint8Array.from(atob(t.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const inBase = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

/** Vero se questo dispositivo sa riconoscere chi lo usa. */
export const possibile = async () => Boolean(await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.().catch(() => false));

const FRASI = { NotAllowedError: null, AbortError: null, InvalidStateError: 'È già attiva su questo dispositivo' };
/** La frase da mostrare; null se la persona ha solo annullato. */
export const fraseErrore = (e) => (Object.hasOwn(FRASI, e.name) ? FRASI[e.name] : 'Il dispositivo non ha risposto, riprova');

/** Chiede l'impronta e prepara la risposta per entrare. */
export async function firma(sfida) {
  const { rawId, response: r } = await navigator.credentials.get({ publicKey: { challenge: daBase(sfida), userVerification: 'required', timeout: 120000 } });
  return { id: inBase(rawId), cliente: inBase(r.clientDataJSON), dati: inBase(r.authenticatorData), firma: inBase(r.signature) };
}

/** Crea la chiave su questo dispositivo. presenti: i codici già attivi, per non farne due. */
export async function crea(sfida, presenti) {
  const { rawId, response: r } = await navigator.credentials.create({ publicKey: {
    challenge: daBase(sfida), rp: { name: 'Pannello Aprilia Live' }, user: { id: new TextEncoder().encode('admin'), name: 'Pannello', displayName: 'Pannello Aprilia Live' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], excludeCredentials: presenti.map((id) => ({ type: 'public-key', id: daBase(id) })),
    authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, timeout: 120000
  } });
  return { id: inBase(rawId), cliente: inBase(r.clientDataJSON), dati: inBase(r.getAuthenticatorData()), pubblica: inBase(r.getPublicKey()), tipo: r.getPublicKeyAlgorithm() };
}
