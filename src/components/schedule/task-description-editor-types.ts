export interface TaskDescriptionEditorProps {
  initialHtml: string;
  readOnly: boolean;
  onChange: (html: string) => void;
  testID?: string;
}
