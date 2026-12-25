import { autocompletion, closeBrackets, closeBracketsKeymap, insertBracket, completionKeymap, type CompletionContext } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentMore, indentWithTab } from '@codemirror/commands'
import { python } from '@codemirror/lang-python'
import { bracketMatching, HighlightStyle, indentOnInput, indentUnit, syntaxHighlighting } from '@codemirror/language'
import { lintGutter, setDiagnostics } from '@codemirror/lint'
import { Compartment, EditorState, StateEffect, StateField } from '@codemirror/state'
import { Decoration, EditorView, highlightActiveLine, keymap, lineNumbers, type DecorationSet } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { GUIDE, PYTHON_WORDS } from './content/index.ts'
import { opened, plain } from './guide.ts'

const setLine = StateEffect.define<number | null>()
const nowLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, change) {
    marks = marks.map(change.changes)
    for (const effect of change.effects) {
      if (!effect.is(setLine)) continue
      const line = effect.value
      marks = line && line <= change.state.doc.lines
        ? Decoration.set([Decoration.line({ class: 'cm-now' }).range(change.state.doc.line(line).from)])
        : Decoration.none
    }
    return marks
  },
  provide: (field) => EditorView.decorations.from(field)
})

const colors = HighlightStyle.define([
  { tag: tags.keyword, class: 'tok-keyword' }, { tag: [tags.bool, tags.null, tags.number], class: 'tok-number' },
  { tag: tags.string, class: 'tok-string' }, { tag: tags.comment, class: 'tok-comment' },
  { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: 'tok-function' }
])

export class Editor {
  onChange: (code: string) => void = () => {}
  onApply: () => void = () => {}
  owned: string[] = []
  /** 자동완성에 띄울 도감과, 따옴표 안에서 띄울 이름 */
  guide = GUIDE
  names: { label: string; detail: string }[] = []
  private view: EditorView
  private help = new Compartment()
  private shownLine: number | null = null

  constructor(host: HTMLElement, label: string, assist = true) {
    this.view = new EditorView({
      parent: host,
      state: EditorState.create({
        extensions: [
          lineNumbers(), history(), highlightActiveLine(), python(), indentUnit.of('    '), indentOnInput(), bracketMatching(),
          closeBrackets(), EditorView.lineWrapping, lintGutter(), nowLine, syntaxHighlighting(colors),
          this.help.of([]),
          keymap.of([
            { key: 'Mod-Enter', run: () => { this.onApply(); return true } },
            ...closeBracketsKeymap, ...completionKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab
          ]),
          EditorView.contentAttributes.of({ 'aria-label': label }),
          EditorView.updateListener.of((update) => update.docChanged && this.onChange(this.value))
        ]
      })
    })
    this.assist = assist
  }

  /** 자동완성. 시험 문제에서는 끈다. */
  set assist(on: boolean) {
    this.view.dispatch({ effects: this.help.reconfigure(on ? autocompletion({ override: [(context) => this.suggest(context)], icons: false }) : []) })
  }

  get value() { return this.view.state.doc.toString() }

  set value(text: string) {
    if (text === this.value) return
    this.view.dispatch({ changes: { from: 0, to: this.view.state.doc.length, insert: text }, selection: { anchor: text.length } })
  }

  focus() { this.view.focus() }

  /** 단추로 넣는 글자. 자판으로 친 것과 똑같이 짝 괄호를 채우고, 이미 있는 닫는 괄호는 넘어간다. */
  type(text: string) {
    const { state } = this.view
    if (text.trim()) this.view.dispatch(insertBracket(state, text) ?? state.update(state.replaceSelection(text), { userEvent: 'input.type', scrollIntoView: true }))
    else if (state.selection.main.empty) {
      const { head } = state.selection.main
      const used = (head - state.doc.lineAt(head).from) % text.length
      this.view.dispatch(state.update(state.replaceSelection(text.slice(used)), { userEvent: 'input', scrollIntoView: true }))
    } else indentMore(this.view)
    this.view.focus()
  }

  showLine(line: number | null) {
    if (line === this.shownLine) return
    this.shownLine = line
    this.view.dispatch({ effects: setLine.of(line) })
  }

  showProblem(problem: { line: number | null; message: string } | null) {
    const { doc } = this.view.state
    const line = problem?.line && problem.line <= doc.lines ? doc.line(problem.line) : null
    this.view.dispatch(setDiagnostics(this.view.state, line ? [{ from: line.from, to: line.to, severity: 'error', message: plain(problem!.message) }] : []))
    if (line) this.view.dispatch({ effects: EditorView.scrollIntoView(line.from) })
  }

  private suggest(context: CompletionContext) {
    const word = context.matchBefore(/[A-Za-z_]\w*/)
    if (!word && !context.explicit) return null
    // 따옴표나 주석 안에서는 띄우지 않는다. 씨앗이나 집 이름만 예외다.
    const before = context.state.doc.lineAt(context.pos).text.slice(0, context.pos - context.state.doc.lineAt(context.pos).from)
    const quoted = (before.match(/["']/g)?.length ?? 0) % 2 === 1
    const from = word?.from ?? context.pos
    if (quoted) {
      return { from, options: this.names }
    }
    if (before.includes('#') || /\.\w*$/.test(before)) return null
    const commands = this.guide.filter((each) => opened(each, this.owned)).map(({ name, call, text, kind }) => ({
      label: name, detail: plain(text), boost: 20, type: kind,
      apply: kind === 'variable' ? name : (view: EditorView, _: unknown, start: number, end: number) => {
        const takes = !call.endsWith('()')
        view.dispatch({ changes: { from: start, to: end, insert: `${name}()` }, selection: { anchor: start + name.length + (takes ? 1 : 2) } })
      }
    }))
    const known = new Set([...commands.map((each) => each.label), ...Object.keys(PYTHON_WORDS)])
    const text = context.state.doc.toString()
    const mine = new Set([...text.matchAll(/\b(?:def|for|global)\s+([A-Za-z_]\w*)|^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map((each) => each[1] ?? each[2]))
    return {
      from,
      options: [
        ...commands,
        ...[...mine].filter((name) => !known.has(name) && name !== word?.text).map((label) => ({ label, detail: '내가 만든 이름', boost: 10 })),
        ...Object.entries(PYTHON_WORDS).map(([label, detail]) => ({ label, detail }))
      ],
      validFor: /^\w*$/
    }
  }
}
