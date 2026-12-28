import { render } from 'preact';
import { useState } from 'preact/hooks';
import { detectDocLang, type DocLang } from '../shared/i18n';
import '../shared/tokens.css';
import { DocShell, docStyles } from './DocShell';

function GuidePage() {
  const [lang, setLang] = useState<DocLang>(detectDocLang);

  return (
    <DocShell
      lang={lang}
      onLangChange={setLang}
      title={
        lang === 'zh_CN'
          ? 'Folio — 使用说明'
          : lang === 'zh_TW'
            ? 'Folio — 使用說明'
            : 'Folio — Guide'
      }
    >
      {lang === 'en' && (
        <>
          <h1>Usage Guide</h1>
          <p class={docStyles.subtitle}>
            Welcome to Folio. For documentation and updates, visit the{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              project home
            </a>
            .
          </p>
          <h2>Getting Started</h2>
          <ol>
            <li>Open any web page and move your cursor to a word you want to look up.</li>
            <li>Double-click or drag to select a word or phrase.</li>
            <li>A lookup card appears beside your selection. Switch dictionaries, pin it open, drag the header, or press <strong>Esc</strong> to close.</li>
            <li>Click the extension icon for quick toggles (Enabled, Mouse selection, Dictionary, Theme, and Anki Deck/Tags).</li>
            <li>Open <strong>Settings</strong> from the popup footer (or right-click the icon) to manage dictionaries, Anki field mapping, and appearance.</li>
          </ol>
          <h2>Supported Dictionary Scripts</h2>
          <ul>
            <li><strong>EN→EN:</strong> enen_Oxford (default, UK/US IPA when different), enen_FreeDict, enen_Longman, enen_UrbanDict</li>
            <li><strong>EN→VN:</strong> envn_TraCau (bilingual EN–VN example sentences), envn_GoogleTranslate</li>
            <li><strong>Notes:</strong> general_Makenotes</li>
          </ul>
          <p>
            Configure active dictionaries in <em>Settings → Dictionaries &amp; Scripts</em>.
          </p>
          <div class={docStyles.callout}>
            <strong>AnkiConnect tip:</strong> By default, AnkiConnect rejects duplicate cards sharing the same sort field. You can toggle duplicate handling in <em>Settings → Anki Export</em> or read{' '}
            <a href="https://www.laohuang.net/20180213/ankiconnect-dupe-card-issue/" target="_blank" rel="noreferrer">
              this note
            </a>
            .
          </div>
        </>
      )}

      {lang === 'zh_CN' && (
        <>
          <h1>使用说明</h1>
          <p class={docStyles.subtitle}>
            欢迎使用 Folio。文档与最新信息请访问{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              项目主页
            </a>
            。
          </p>
          <h2>快速上手</h2>
          <ol>
            <li>打开任意网页，将鼠标移动到想要查询的单词上。</li>
            <li>双击或拖动选中单词或短语。</li>
            <li>释义卡片会弹出在选词旁边，支持切换词典、固定窗口、拖动标题栏，或按 <strong>Esc</strong> 关闭。</li>
            <li>点击工具栏图标可快速开关插件、切换词典与主题，并快捷选择 Anki 牌组与标签。</li>
            <li>点击弹窗右下角<strong>设置</strong>可打开完整设置页，配置词典、Anki 字段映射及外观。</li>
          </ol>
          <h2>内置词典脚本</h2>
          <ul>
            <li><strong>英英词典：</strong>enen_Oxford（默认，含 UK/US 音标）、enen_FreeDict、enen_Longman、enen_UrbanDict</li>
            <li><strong>英越词典：</strong>envn_TraCau（含双语例句）、envn_GoogleTranslate</li>
            <li><strong>摘录工具：</strong>general_Makenotes</li>
          </ul>
          <p>
            可在「设置 → 词典与脚本」中开关内置词典。
          </p>
          <div class={docStyles.callout}>
            <strong>AnkiConnect 提示：</strong>默认情况下 AnkiConnect 不允许同一排序字段重复制卡，如需调整请在「设置 → Anki 导出」中更改，或参考{' '}
            <a href="https://www.laohuang.net/20180213/ankiconnect-dupe-card-issue/" target="_blank" rel="noreferrer">
              说明文章
            </a>
            。
          </div>
        </>
      )}

      {lang === 'zh_TW' && (
        <>
          <h1>使用說明</h1>
          <p class={docStyles.subtitle}>
            歡迎使用 Folio。文件與最新資訊請造訪{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              專案主頁
            </a>
            。
          </p>
          <h2>快速上手</h2>
          <ol>
            <li>開啟任意網頁，將滑鼠移到想查詢的單字上。</li>
            <li>雙擊或拖曳選取單字或片語。</li>
            <li>釋義卡片會顯示於選詞旁，支援切換詞典、固定視窗、拖曳標題列，或按 <strong>Esc</strong> 關閉。</li>
            <li>點擊工具列圖示可快速開關插件、切換詞典與主題，並選擇 Anki 牌組與標籤。</li>
            <li>點擊彈窗右下角<strong>設定</strong>可開啟完整設定頁，管理詞典、Anki 欄位對應與外觀。</li>
          </ol>
          <h2>內建詞典腳本</h2>
          <ul>
            <li><strong>英英詞典：</strong>enen_Oxford（預設，含 UK/US 音標）、enen_FreeDict、enen_Longman、enen_UrbanDict</li>
            <li><strong>英越詞典：</strong>envn_TraCau（含雙語例句）、envn_GoogleTranslate</li>
            <li><strong>摘錄工具：</strong>general_Makenotes</li>
          </ul>
          <p>
            可在「設定 → 詞典與腳本」中開關內建詞典。
          </p>
          <div class={docStyles.callout}>
            <strong>AnkiConnect 提示：</strong>預設情況下 AnkiConnect 不允許重複建立相同排序欄位的卡片，如需調整請至「設定 → Anki 匯出」修改，或參考{' '}
            <a href="https://www.laohuang.net/20180213/ankiconnect-dupe-card-issue/" target="_blank" rel="noreferrer">
              說明文章
            </a>
            。
          </div>
        </>
      )}
    </DocShell>
  );
}

render(<GuidePage />, document.getElementById('app')!);
