// 書く欄の部品（CodeMirror 6）。使うものだけを1つにまとめる：npx esbuild entry.js --bundle --minify --format=iife --target=safari15 --outfile=cm.js
import {EditorState,Prec,Compartment,StateEffect,StateField,Transaction} from '@codemirror/state';
import {EditorView,ViewPlugin,Decoration,keymap,lineNumbers,highlightActiveLine,tooltips} from '@codemirror/view';
import {history,historyKeymap,defaultKeymap,undo,redo,undoDepth,redoDepth,indentWithTab} from '@codemirror/commands';
import {autocompletion,startCompletion,closeCompletion,acceptCompletion,moveCompletionSelection,completionStatus,currentCompletions,selectedCompletion,pickedCompletion} from '@codemirror/autocomplete';
self.CM={EditorState,Prec,Compartment,StateEffect,StateField,Transaction,EditorView,ViewPlugin,Decoration,keymap,lineNumbers,highlightActiveLine,tooltips,history,historyKeymap,defaultKeymap,undo,redo,undoDepth,redoDepth,indentWithTab,autocompletion,startCompletion,closeCompletion,acceptCompletion,moveCompletionSelection,completionStatus,currentCompletions,selectedCompletion,pickedCompletion};
