// Editor de descripción de tareas (TinyMCE autoalojado). Se empaqueta con build-description.cjs
// y se ejecuta dentro de un WebView / iframe sandbox. No carga ningún recurso remoto.
import tinymce from 'tinymce';
import 'tinymce/icons/default';
import 'tinymce/themes/silver';
import 'tinymce/models/dom';
import 'tinymce/plugins/lists';
import 'tinymce/plugins/link';
import 'tinymce/skins/ui/oxide/skin.min.css';

const VALID_ELEMENTS = 'p,br,strong/b,em/i,u,ul,ol,li,a[href|target|rel],span';

// Formato único para WebView (string JSON) e iframe (objeto): { source, type, html? }.
const SOURCE = 'obraflow-description';

function post(type, html) {
  const message = { source: SOURCE, type, ...(html === undefined ? {} : { html }) };
  if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
    return;
  }
  if (window.parent !== window) window.parent.postMessage(message, '*');
}

let editor = null;
let lastKnown = window.initialDescription || '';

window.setDescription = (html) => {
  const next = typeof html === 'string' ? html : '';
  if (!editor || next === lastKnown) return;
  lastKnown = next;
  editor.setContent(next);
  editor.undoManager.clear();
};

window.setDescriptionReadonly = (readonly) => {
  if (editor) editor.mode.set(readonly ? 'readonly' : 'design');
};

tinymce.init({
  selector: '#description-editor',
  inline: true,
  fixed_toolbar_container: '#description-toolbar',
  toolbar_persist: true,
  toolbar_mode: 'wrap',
  license_key: 'gpl',
  skin: false,
  content_css: false,
  content_style: '#description-toolbar{min-height:44px;border-bottom:1px solid #E2E8F0}#description-editor{min-height:180px;padding:12px;font-family:system-ui,-apple-system,sans-serif;font-size:15px;line-height:1.5;color:#0F172A;outline:none}',
  menubar: false,
  statusbar: false,
  plugins: 'lists link',
  toolbar: 'bold italic underline | bullist numlist | link',
  valid_elements: VALID_ELEMENTS,
  link_default_target: '_blank',
  readonly: Boolean(window.initialDescriptionReadonly),
  setup: (instance) => {
    editor = instance;
    instance.on('init', () => {
      instance.setContent(lastKnown);
      instance.undoManager.clear();
      post('ready');
    });
    instance.on('change input', () => {
      const html = instance.getContent();
      if (html === lastKnown) return;
      lastKnown = html;
      post('change', html);
    });
  },
});
