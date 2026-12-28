import { render } from 'preact';
import { POPUP_WIDTH_PX, TO_FRONTEND } from '../shared/constants';
import { OdhRequestError } from '../shared/envelope';
import { sendWorkerRequest } from '../shared/messaging';
import { applyThemeAttribute, normalizeTheme, resolveTheme, subscribeSystemTheme } from '../shared/theme';
import tokensCss from '../shared/tokens.css?inline';
import type { NoteDef, ODHOptions, PopupSize, ResolvedTheme } from '../shared/types';
import { formatContextForAnki, stripContextHtml } from './context';
import lookupCss from './lookup.css?inline';
import { type AddNoteState, LookupPopup, type PopupPhase } from './LookupPopup';
import { rangeFromPoint } from './range';
import { getSentence, isEmpty, isValidElement, selectedText } from './text';

interface Point {
  x: number;
  y: number;
}

class ODHShadowFrontend {
  private options: Partial<ODHOptions> | null = null;
  private enabled = true;
  private mouseselection = true;
  private exitKey = 27;
  private maxContext = 1;
  private services = 'none';
  private point: Point | null = null;
  private mousemoved = false;
  private timeout: ReturnType<typeof setTimeout> | null = null;
  private loadingTimer: ReturnType<typeof setTimeout> | null = null;
  private lookupSeq = 0;

  private host: HTMLDivElement | null = null;
  private mountPoint: HTMLDivElement | null = null;
  private visible = false;
  private pinned = false;
  private position: Point = { x: 16, y: 16 };
  private dragOffset: Point | null = null;

  private phase: PopupPhase = 'loading';
  private currentExpression = '';
  private notes: NoteDef[] = [];
  private contextText = '';
  private ankiConnected = false;
  private addStates: Record<string, AddNoteState> = {};
  private errorMessage: string | undefined;
  private resolvedTheme: ResolvedTheme = resolveTheme('system');
  private activeAudio: HTMLAudioElement | null = null;
  private activeAudioUrl = '';

  constructor() {
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('dblclick', () => this.onDoubleClick());
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('selectionchange', () => this.onSelectionChange());
    chrome.runtime.onMessage.addListener((req, _sender, callback) => this.onRuntimeMessage(req, callback));
    subscribeSystemTheme(() => {
      if (normalizeTheme(this.options?.theme) === 'system') {
        this.resolvedTheme = resolveTheme('system');
        this.renderPopup();
      }
    });
    void this.hydrateOptions();
  }

  private async hydrateOptions(): Promise<void> {
    try {
      const opts = await sendWorkerRequest<Partial<ODHOptions>>('getFrontendOptions');
      if (opts) this.applyOptions(opts);
    } catch {
      // Worker may still be initializing; pushed setFrontendOptions will arrive shortly.
    }
  }

  private applyOptions(options: Partial<ODHOptions>): void {
    this.options = options;
    this.enabled = Boolean(options.enabled ?? true);
    this.mouseselection = Boolean(options.mouseselection ?? true);
    this.maxContext = Number(options.maxcontext ?? 1);
    this.services = String(options.services ?? 'none');
    const mode = normalizeTheme(options.theme);
    this.resolvedTheme = resolveTheme(mode);
    if (this.host) {
      applyThemeAttribute(this.host, mode);
    }
    if (this.visible) {
      this.renderPopup();
    }
  }

  private onRuntimeMessage(
    request: { target?: string; action?: string; params?: { options?: Partial<ODHOptions> } },
    callback: () => void,
  ): boolean | undefined {
    if (!request || request.target !== TO_FRONTEND) return undefined;
    if (request.action === 'setFrontendOptions' && request.params?.options) {
      this.applyOptions(request.params.options);
      callback();
      return true;
    }
    return undefined;
  }

  private onMouseMove(e: MouseEvent): void {
    this.mousemoved = true;
    this.point = { x: e.clientX, y: e.clientY };
  }

  private onMouseDown(e: MouseEvent): void {
    if (!this.visible || this.pinned) return;
    if (this.host && (e.target === this.host || e.composedPath().includes(this.host))) {
      return;
    }
    this.hide();
  }

  private onDoubleClick(): void {
    if (!this.enabled || !this.mouseselection || !isValidElement()) return;
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
    this.mousemoved = false;
    void this.runLookup(selectedText());
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape' || e.keyCode === this.exitKey) {
      if (this.visible) this.hide();
    }
  }

  private onSelectionChange(): void {
    if (!this.enabled || !this.mousemoved || !this.mouseselection) return;
    if (this.timeout) {
      clearTimeout(this.timeout);
      this.timeout = null;
    }
    const expr = selectedText();
    if (isEmpty(expr)) return;
    this.timeout = setTimeout(() => {
      this.timeout = null;
      if (!this.enabled || !isValidElement()) return;
      const latest = selectedText();
      if (!isEmpty(latest)) {
        void this.runLookup(latest);
      }
    }, 220);
  }

  private ensureHost(): void {
    if (this.host) return;
    const host = document.createElement('div');
    host.id = 'odh-lookup-host';
    applyThemeAttribute(host, normalizeTheme(this.options?.theme));
    const shadow = host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `${tokensCss}\n${lookupCss}`;
    shadow.appendChild(style);

    const mount = document.createElement('div');
    shadow.appendChild(mount);

    // Keep clicks/scrolls inside the lookup popup from disturbing host pages.
    host.addEventListener('mousedown', (e) => e.stopPropagation());
    window.addEventListener('pointerup', () => this.stopDrag());
    window.addEventListener('pointermove', (e) => {
      if (!this.dragOffset) return;
      this.position = this.clampPosition({
        x: e.clientX - this.dragOffset.x,
        y: e.clientY - this.dragOffset.y,
      });
      this.updateHostPosition();
    });

    const simpread = document.querySelector('.simpread-read-root');
    (simpread ?? document.body).appendChild(host);

    this.host = host;
    this.mountPoint = mount;
  }

  private getPopupWidth(): number {
    const size = (this.options?.popupSize as PopupSize | undefined) ?? 'comfortable';
    return POPUP_WIDTH_PX[size] ?? POPUP_WIDTH_PX.comfortable;
  }

  private clampPosition(pos: Point): Point {
    const width = this.getPopupWidth();
    const maxX = Math.max(8, window.innerWidth - width - 8);
    const maxY = Math.max(8, window.innerHeight - 120);
    return {
      x: Math.min(Math.max(8, pos.x), maxX),
      y: Math.min(Math.max(8, pos.y), maxY),
    };
  }

  private computeAnchorPosition(): Point {
    if (this.pinned && this.visible) return this.position;
    if (!this.point) return { x: 16, y: 16 };
    const rect = rangeFromPoint(this.point)?.getBoundingClientRect();
    const width = this.getPopupWidth();
    const estimatedHeight = 320;
    const baseLeft = rect ? rect.left : this.point.x;
    const baseBottom = rect ? rect.bottom + 8 : this.point.y + 16;
    const baseTop = rect ? rect.top - estimatedHeight - 8 : this.point.y - estimatedHeight - 16;

    let x = baseLeft;
    if (x + width > window.innerWidth - 8) {
      x = window.innerWidth - width - 8;
    }
    let y = baseBottom;
    if (y + estimatedHeight > window.innerHeight - 8 && baseTop > 8) {
      y = baseTop;
    }
    return this.clampPosition({ x, y });
  }

  private updateHostPosition(): void {
    if (!this.host) return;
    this.host.style.left = `${this.position.x}px`;
    this.host.style.top = `${this.position.y}px`;
    this.host.style.display = this.visible ? 'block' : 'none';
  }

  private startDrag(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.dragOffset = {
      x: event.clientX - this.position.x,
      y: event.clientY - this.position.y,
    };
  }

  private stopDrag(): void {
    this.dragOffset = null;
  }

  private buildNotes(result: unknown, expression: string, rawSentence: string): NoteDef[] {
    const template: NoteDef = {
      css: '',
      expression,
      reading: '',
      extrainfo: '',
      definitions: [],
      sentence: rawSentence,
      url: '',
      audios: [],
    };
    if (Array.isArray(result)) {
      return result.map((item) => ({
        ...template,
        ...(item as Partial<NoteDef>),
        definitions: Array.isArray((item as Partial<NoteDef>).definitions)
          ? (item as NoteDef).definitions
          : [(item as { definitions?: string }).definitions ?? ''].filter(Boolean),
        audios: Array.isArray((item as Partial<NoteDef>).audios) ? (item as NoteDef).audios : [],
      }));
    }
    return [{ ...template, definitions: [String(result)] }];
  }

  private async runLookup(expression: string, { forceShow = false } = {}): Promise<void> {
    if (isEmpty(expression)) return;
    const seq = ++this.lookupSeq;
    const rawSentence = getSentence(this.maxContext) || '';
    this.currentExpression = expression;
    this.errorMessage = undefined;
    this.addStates = {};

    if (!this.pinned || !this.visible) {
      this.position = this.computeAnchorPosition();
    }

    if (this.loadingTimer) clearTimeout(this.loadingTimer);
    if (forceShow || this.visible) {
      this.phase = 'loading';
      this.show();
    } else {
      // Delay skeleton so instant built-in dictionary lookups render cleanly with no flash.
      this.loadingTimer = setTimeout(() => {
        if (seq !== this.lookupSeq) return;
        this.phase = 'loading';
        this.show();
      }, 150);
    }

    // Probe Anki connectivity without blocking definition rendering.
    if (this.services !== 'none') {
      void sendWorkerRequest<number | null>('getVersion').then(
        (ver) => {
          if (seq !== this.lookupSeq) return;
          const connected = ver !== null;
          if (connected !== this.ankiConnected) {
            this.ankiConnected = connected;
            if (this.visible) this.renderPopup();
          }
        },
        () => {
          if (seq !== this.lookupSeq) return;
          if (this.ankiConnected) {
            this.ankiConnected = false;
            if (this.visible) this.renderPopup();
          }
        },
      );
    } else {
      this.ankiConnected = false;
    }

    try {
      const result = await sendWorkerRequest<unknown>('getTranslation', { expression });
      if (seq !== this.lookupSeq) return;
      if (this.loadingTimer) {
        clearTimeout(this.loadingTimer);
        this.loadingTimer = null;
      }

      const isEmptyResult = result === null || (Array.isArray(result) && result.length === 0);
      if (isEmptyResult) {
        this.notes = [];
        this.phase = 'empty';
        this.show();
        return;
      }

      this.notes = this.buildNotes(result, expression, rawSentence);
      this.contextText = stripContextHtml(rawSentence);
      this.phase = 'results';
      this.show();
    } catch (error) {
      if (seq !== this.lookupSeq) return;
      if (this.loadingTimer) {
        clearTimeout(this.loadingTimer);
        this.loadingTimer = null;
      }
      this.notes = [];
      this.phase = 'error';
      this.errorMessage = error instanceof OdhRequestError ? error.message : undefined;
      this.show();
    }
  }

  private async switchDictionary(dictName: string): Promise<void> {
    if (!dictName || dictName === this.options?.dictSelected) return;
    this.phase = 'loading';
    this.renderPopup();
    try {
      await sendWorkerRequest<string>('setDictionary', { dictName });
      if (this.options) {
        this.options = { ...this.options, dictSelected: dictName };
      }
      if (this.currentExpression) {
        await this.runLookup(this.currentExpression, { forceShow: true });
      }
    } catch (error) {
      this.phase = 'error';
      this.errorMessage = error instanceof OdhRequestError ? error.message : undefined;
      this.renderPopup();
    }
  }

  private async handleAddNote(nindex: number, dindex: number): Promise<void> {
    const note = this.notes[nindex];
    if (!note) return;
    const key = `${nindex}:${dindex}`;
    this.addStates = { ...this.addStates, [key]: 'loading' };
    this.renderPopup();

    const notedef = {
      ...note,
      definition: `${note.css}${note.definitions[dindex] ?? ''}`,
      definitions: `${note.css}${note.definitions.join('<hr>')}`,
      sentence: formatContextForAnki(this.contextText, this.currentExpression),
      url: window.location.href,
    };

    try {
      const result = await sendWorkerRequest<unknown>('addNote', { notedef });
      this.addStates = { ...this.addStates, [key]: result !== null ? 'ok' : 'error' };
    } catch {
      this.addStates = { ...this.addStates, [key]: 'error' };
    }
    this.renderPopup();

    setTimeout(() => {
      this.addStates = { ...this.addStates, [key]: 'idle' };
      if (this.visible) this.renderPopup();
    }, 1200);
  }

  private handlePlayAudio(nindex: number, dindex: number): void {
    const url = this.notes[nindex]?.audios[dindex];
    if (!url) return;
    void sendWorkerRequest('playAudio', { url }).catch(() => {});
  }

  private handlePlaySound(url: string): void {
    if (this.activeAudio) {
      this.activeAudio.pause();
    }
    if (!this.activeAudio || this.activeAudioUrl !== url) {
      this.activeAudio = new Audio(url);
      this.activeAudioUrl = url;
    }
    this.activeAudio.currentTime = 0;
    void this.activeAudio.play().catch(() => {});
  }

  private show(): void {
    this.ensureHost();
    this.visible = true;
    this.updateHostPosition();
    this.renderPopup();
  }

  private hide(): void {
    if (this.loadingTimer) {
      clearTimeout(this.loadingTimer);
      this.loadingTimer = null;
    }
    this.visible = false;
    this.updateHostPosition();
  }

  private renderPopup(): void {
    if (!this.mountPoint) return;
    render(
      <LookupPopup
        phase={this.phase}
        expression={this.currentExpression}
        notes={this.notes}
        dicts={this.options?.dictNamelist ?? []}
        dictSelected={this.options?.dictSelected ?? ''}
        resolvedTheme={this.resolvedTheme}
        popupTheme={this.options?.popupTheme}
        cardTheme={this.options?.cardTheme}
        monolingual={String(this.options?.monolingual ?? '0') === '1'}
        showAnki={this.services !== 'none' && this.services !== ''}
        ankiConnected={this.ankiConnected}
        pinned={this.pinned}
        contextText={this.contextText}
        addStates={this.addStates}
        widthPx={this.getPopupWidth()}
        errorMessage={this.errorMessage}
        onDictChange={(dictName) => void this.switchDictionary(dictName)}
        onTogglePin={() => {
          this.pinned = !this.pinned;
          this.renderPopup();
        }}
        onClose={() => {
          this.pinned = false;
          this.hide();
        }}
        onRetry={() => void this.runLookup(this.currentExpression, { forceShow: true })}
        onPlayAudio={(ni, di) => this.handlePlayAudio(ni, di)}
        onPlaySound={(url) => this.handlePlaySound(url)}
        onAddNote={(ni, di) => void this.handleAddNote(ni, di)}
        onContextChange={(value) => {
          this.contextText = value;
          this.renderPopup();
        }}
        onHeaderPointerDown={(event) => this.startDrag(event)}
      />,
      this.mountPoint,
    );
  }
}

declare global {
  interface Window {
    odh_frontend?: ODHShadowFrontend;
  }
}

window.odh_frontend = new ODHShadowFrontend();
