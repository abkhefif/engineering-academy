from pathlib import Path
import json

root = Path(__file__).resolve().parent
source = root / 'dist'
engine = (source / 'engine.js').read_text().replace('export ', '')
widgets = (source / 'widgets.js').read_text().replace('export const WIDGETS', 'const WIDGETS')
cards_ui = (source / 'cards.js').read_text()
cards_ui = cards_ui[cards_ui.index('\n', cards_ui.index("from './engine.js';")) + 1:].replace('export function', 'function')
app = (source / 'app.js').read_text()
app = app[app.index('\n') + 1:]
start = app.index("try{const response=await fetch('exercises.json')")
end = app.index('\nconst app=', start)
content = json.dumps(json.loads((source / 'exercises.json').read_text()), ensure_ascii=False)
app = app[:start] + 'exercises=mergeExercises(validatePack(' + content + ').exercises,state.custom);' + app[end:]
# Parcours et code intégrés : la tranche remplacée ci-dessus contenait aussi leurs déclarations et leurs fetch.
courses_data = json.dumps(json.loads((source / 'courses.json').read_text()), ensure_ascii=False)
code_data = json.dumps(json.loads((source / 'code.json').read_text()), ensure_ascii=False)
cards_data = json.dumps(json.loads((source / 'cards.json').read_text()), ensure_ascii=False)
glossary_data = json.dumps(json.loads((source / 'glossary.json').read_text()), ensure_ascii=False)
app = app.replace('exercises=mergeExercises(validatePack(', 'let courses=' + courses_data + ', codeBank=' + code_data + ', glossary=' + glossary_data + ', cardsData=' + cards_data + ';\nexercises=mergeExercises(validatePack(', 1)
app = app.replace("import {WIDGETS} from './widgets.js';\n", '').replace("import {albumPage, cardChallengeRun} from './cards.js';\n", '')
# Local file contexts may not expose randomUUID, even when getRandomValues is available.
app = app.replace('crypto.randomUUID()', 'newAttemptId()')
identifier = '''function newAttemptId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
}
'''
script = engine + '\n' + widgets + '\n' + cards_ui + '\n' + identifier + '\n' + app
html = (source / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + (source / 'style.css').read_text() + '</style>')
html = html.replace('<link rel="stylesheet" href="cards.css">', '<style>' + (source / 'cards.css').read_text() + '</style>')
html = html.replace('<script type="module" src="app.js"></script>', '<script>' + script.replace('</script', '<\\/script') + '</script>')
output = root / 'download' / 'Engineering-Academy.html'
output.write_text(html)
Path('/tmp/academy-download-check.js').write_text(script)
assert "await fetch('" not in html  # le texte des exercices peut contenir fetch("…")
assert 'src="app.js"' not in html
print(output)
print(f'{output.stat().st_size} octets, exercices intégrés')
