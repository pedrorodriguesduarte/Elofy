/** Remove acentos para a busca ("Kaisa" acha "Kai'Sa", "nunu" acha "Nunu e Willump"). */
export function normalizeName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
}
