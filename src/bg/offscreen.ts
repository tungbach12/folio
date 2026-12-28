import { TO_OFFSCREEN } from '../shared/constants';
import { odhFail, odhOk } from '../shared/envelope';
import { runHtmlParser } from './dicts/parsers';
import type { HtmlParserKind } from './dicts/types';

class ODHOffscreen {
  private audios = new Map<string, HTMLAudioElement>();

  constructor() {
    chrome.runtime.onMessage.addListener((request, sender, callback) =>
      this.onMessage(request, sender, callback),
    );
  }

  private playAudio(url: string): void {
    for (const existing of this.audios.values()) {
      existing.pause();
    }
    let audio = this.audios.get(url);
    if (!audio) {
      audio = new Audio(url);
      this.audios.set(url, audio);
      if (this.audios.size > 12) {
        const oldest = this.audios.keys().next().value;
        if (oldest !== undefined) this.audios.delete(oldest);
      }
    } else {
      this.audios.delete(url);
      this.audios.set(url, audio);
    }
    audio.currentTime = 0;
    void audio.play().catch(() => {});
  }

  private onMessage(
    request: { target?: string; action?: string; params?: Record<string, unknown> },
    sender: chrome.runtime.MessageSender,
    callback: (response: unknown) => void,
  ): boolean | undefined {
    if (!sender || sender.id !== chrome.runtime.id) return undefined;
    if (!request || request.target !== TO_OFFSCREEN) return undefined;
    const { action, params = {} } = request;

    if (action === 'playAudio') {
      const url = typeof params.url === 'string' ? params.url : '';
      if (!url) {
        callback(odhFail('handler-error', 'Missing audio URL'));
        return true;
      }
      this.playAudio(url);
      callback(odhOk(url));
      return true;
    }

    if (action === 'parseHtml') {
      try {
        const parser = params.parser as HtmlParserKind;
        const html = typeof params.html === 'string' ? params.html : '';
        const word = typeof params.word === 'string' ? params.word : '';
        const maxexample = Number(params.maxexample ?? 2);
        callback(odhOk(runHtmlParser(parser, html, word, maxexample)));
      } catch (error) {
        callback(odhFail('handler-error', error));
      }
      return true;
    }

    callback(odhFail('handler-error', `Unknown offscreen action: ${String(action)}`));
    return true;
  }
}

new ODHOffscreen();
