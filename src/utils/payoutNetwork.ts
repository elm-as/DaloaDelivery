const LABELS: Record<string, string> = { wave: 'Wave', orange: 'Orange Money', mtn: 'MTN MoMo', moov: 'Moov Money' };

/** Nom affiché d'un réseau de retrait : la base garde « orange-money-ci », « wave-ci » ou « wave ». */
export function payoutNetworkLabel(network?: string | null): string | null {
  if (!network) return null;
  return LABELS[network.toLowerCase().split('-')[0]] ?? network;
}
