document.getElementById('add').addEventListener('click', () => {
  const editor = document.createElement('textarea');
  editor.setAttribute('aria-label', 'Dynamic writing editor');
  editor.value = 'The Messenger of Allah and Hazreti Muhammed.';
  document.getElementById('dynamic').append(editor);
  editor.focus();
});
// Simulate a transliterator that takes over typing without dispatching input.
const scriptedArabic = document.getElementById('scripted-arabic');
scriptedArabic.addEventListener('beforeinput', event => {
  if (event.inputType !== 'insertText' || !event.data || event.isComposing) return;
  event.preventDefault();
  const text = event.data === 'nbyna' ? 'نبينا' : event.data;
  scriptedArabic.setRangeText(text, scriptedArabic.selectionStart, scriptedArabic.selectionEnd, 'end');
});
