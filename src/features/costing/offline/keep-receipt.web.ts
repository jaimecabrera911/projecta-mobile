// En web las URI blob mueren al recargar: la foto se guarda como data URL.
export async function keepReceipt(uri: string, _id?: string, _extension?: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function dropReceipt(): void {}
