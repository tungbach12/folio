import { render } from 'preact';
import '../shared/tokens.css';
import { PopupApp } from './PopupApp';

render(<PopupApp />, document.getElementById('app')!);
