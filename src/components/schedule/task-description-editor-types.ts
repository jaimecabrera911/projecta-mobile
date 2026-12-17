export interface TaskDescriptionEditorProps {
  initialHtml: string;
  readOnly: boolean;
  onChange: (html: string) => void;
  testID?: string;
  /** Alto del editor en px (por defecto 240 en web y 200 mínimo en nativo). */
  height?: number;
}
