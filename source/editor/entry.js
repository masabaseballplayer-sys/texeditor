// 書く欄の部品（CodeMirror 6）。使うものだけを1つにまとめる：npx esbuild entry.js --bundle --minify --format=iife --target=safari15 --outfile=cm.js
import {EditorState,Compartment,StateEffect,StateField,Transaction} from '@codemirror/state';
import {EditorView,ViewPlugin,Decoration,keymap,lineNumbers,highlightActiveLine} from '@codemirror/view';
import {history,historyKeymap,defaultKeymap,undo,redo,undoDepth,redoDepth,indentWithTab} from '@codemirror/commands';
self.CM={EditorState,Compartment,StateEffect,StateField,Transaction,EditorView,ViewPlugin,Decoration,keymap,lineNumbers,highlightActiveLine,history,historyKeymap,defaultKeymap,undo,redo,undoDepth,redoDepth,indentWithTab};
