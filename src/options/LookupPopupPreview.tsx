import { render } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import lookupCss from '../fg/lookup.css?inline';
import { LookupPopup } from '../fg/LookupPopup';
import {
  type CardThemeConfig,
  type PopupThemeConfig,
  resolveEffectivePopupTheme,
} from '../shared/cardTheme';
import { StatusBadge } from '../shared/components';
import { POPUP_WIDTH_PX } from '../shared/constants';
import { t } from '../shared/i18n';
import {
  applyThemeAttribute,
  normalizeTheme,
  resolveTheme,
  subscribeSystemTheme,
} from '../shared/theme';
import tokensCss from '../shared/tokens.css?inline';
import type { NoteDef, PopupSize, ThemeMode } from '../shared/types';
import styles from './options.module.css';

interface LookupPopupPreviewProps {
  theme: ThemeMode;
  popupSize: PopupSize;
  popupTheme?: PopupThemeConfig;
  cardTheme?: CardThemeConfig;
}

const PREVIEW_OVERRIDE_CSS = `
:host {
  position: static !important;
  display: block !important;
  z-index: auto !important;
}
.card {
  width: min(var(--popup-width, 400px), 100%) !important;
  max-width: 100% !important;
  max-height: none !important;
  margin: 0 auto !important;
  animation: none !important;
}
`;

const SAMPLE_NOTE: NoteDef = {
  css: '',
  expression: 'casual',
  reading: 'UK /ˈkæʒuəl/',
  extrainfo: '',
  definitions: [
    '<span class="pos">adjective</span><span class="cefr">C1</span><span class="eng_tran">without paying attention to detail</span><div class="vie_tran">mà không chú ý đến chi tiết</div><ul class="sents"><li class="sent"><span class="eng_sent">At a <b>casual</b> glance, everything seemed normal.</span><span class="tgt_sent">Thoáng nhìn qua, mọi thứ có vẻ bình thường.</span></li><li class="sent"><span class="eng_sent">It\'s obvious even to the <b>casual</b> observer.</span><span class="tgt_sent">Điều đó rõ ràng ngay cả với người quan sát bình thường.</span></li></ul>',
  ],
  sentence: 'It was just a casual remark — I wasn\'t really serious.',
  url: '',
  audios: ['https://example.invalid/casual-uk.mp3', 'https://example.invalid/casual-us.mp3'],
};

const SAMPLE_DICTS = [
  { objectname: 'enen_Oxford', displayname: "Oxford Learner's (EN → EN)" },
  { objectname: 'envn_TraCau', displayname: 'TraCau EN→VN' },
];

export function LookupPopupPreview({
  theme,
  popupSize,
  popupTheme,
  cardTheme,
}: LookupPopupPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [pinned, setPinned] = useState(false);
  const [contextText, setContextText] = useState("It was just a casual remark — I wasn't really serious.");
  const [resolvedTheme, setResolvedTheme] = useState(() => resolveTheme(normalizeTheme(theme)));

  useEffect(() => {
    const mode = normalizeTheme(theme);
    setResolvedTheme(resolveTheme(mode));
    if (mode !== 'system') return;
    return subscribeSystemTheme((next) => setResolvedTheme(next));
  }, [theme]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!host.shadowRoot) {
      const shadow = host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = `${tokensCss}\n${lookupCss}\n${PREVIEW_OVERRIDE_CSS}`;
      shadow.appendChild(style);
      const mount = document.createElement('div');
      shadow.appendChild(mount);
      mountRef.current = mount;
    }
    applyThemeAttribute(host, normalizeTheme(theme));
  }, [theme]);

  useEffect(() => () => {
    if (mountRef.current) render(null, mountRef.current);
  }, []);

  useEffect(() => {
    if (!mountRef.current) return;
    render(
      <LookupPopup
        phase="results"
        expression="casual"
        notes={[SAMPLE_NOTE]}
        dicts={SAMPLE_DICTS}
        dictSelected="enen_Oxford"
        resolvedTheme={resolvedTheme}
        popupTheme={popupTheme}
        cardTheme={cardTheme}
        monolingual={false}
        showAnki
        ankiConnected
        pinned={pinned}
        contextText={contextText}
        addStates={{}}
        widthPx={POPUP_WIDTH_PX[popupSize] ?? POPUP_WIDTH_PX.comfortable}
        onDictChange={() => {}}
        onTogglePin={() => setPinned((prev) => !prev)}
        onClose={() => {}}
        onRetry={() => {}}
        onPlayAudio={() => {}}
        onPlaySound={() => {}}
        onAddNote={() => {}}
        onContextChange={setContextText}
        onHeaderPointerDown={() => {}}
      />,
      mountRef.current,
    );
  }, [resolvedTheme, popupSize, popupTheme, cardTheme, pinned, contextText]);

  const { config: effective, followsCard } = resolveEffectivePopupTheme(popupTheme, cardTheme);
  const badgeLabel = followsCard
    ? t('popupThemeFollowCard')
    : effective.preset === 'auto'
      ? t('cardThemeAuto')
      : effective.preset;

  return (
    <section class={styles.card}>
      <div class={styles.previewHeader}>
        <div class={styles.previewTitleRow}>
          <h2 class={styles.cardTitle}>{t('appearancePopupPreviewTitle')}</h2>
          <StatusBadge tone="neutral">{badgeLabel}</StatusBadge>
        </div>
        <StatusBadge tone="accent">{POPUP_WIDTH_PX[popupSize] ?? POPUP_WIDTH_PX.comfortable}px</StatusBadge>
      </div>
      <div class={styles.previewBody}>
        <div ref={hostRef} class={styles.previewHost} data-testid="lookup-popup-preview" />
      </div>
    </section>
  );
}
