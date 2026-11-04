/**
 * Extrai o patch a partir de gameVersion do match-v5.
 * A documentação oficial diz: "The first two parts can be used to determine the patch".
 * Ex.: "16.21.1.123" -> "16.21"
 */
export function patchFromGameVersion(gameVersion: string): string | null {
  const match = /^(\d+)\.(\d+)/.exec(gameVersion.trim());
  if (!match) {
    return null;
  }
  return `${match[1]}.${match[2]}`;
}

/** Ordena patches numericamente, mais recente primeiro ("16.10" > "16.9"). */
export function comparePatchDesc(a: string, b: string): number {
  const [aMaj = 0, aMin = 0] = a.split('.').map(Number);
  const [bMaj = 0, bMin = 0] = b.split('.').map(Number);
  return bMaj - aMaj || bMin - aMin;
}
