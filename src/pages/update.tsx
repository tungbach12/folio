import { render } from 'preact';
import { useState } from 'preact/hooks';
import { detectDocLang, type DocLang, getExtensionVersion } from '../shared/i18n';
import '../shared/tokens.css';
import { DocShell, docStyles } from './DocShell';

function UpdatePage() {
  const [lang, setLang] = useState<DocLang>(detectDocLang);
  const version = getExtensionVersion();

  return (
    <DocShell
      lang={lang}
      onLangChange={setLang}
      title={
        lang === 'zh_CN'
          ? 'Folio — 更新日志'
          : lang === 'zh_TW'
            ? 'Folio — 更新日誌'
            : 'Folio — Release Notes'
      }
    >
      <span class={docStyles.versionPill}>v{version}</span>

      {lang === 'en' && (
        <>
          <h1>Release Notes</h1>
          <p class={docStyles.subtitle}>
            Folio is up to date at version {version}. Visit the{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              project home
            </a>{' '}
            for full history and documentation.
          </p>
          <h2>Latest Highlights</h2>
          <ul>
            <li>Redesigned all extension surfaces with an editorial warm-paper &amp; charcoal theme supporting System, Light, and Dark modes.</li>
            <li>Replaced the in-page iframe popup with an isolated Shadow DOM card featuring instant dictionary switching, pin &amp; drag controls, loading/empty/retry states, and a collapsible plain-text context editor.</li>
            <li>Upgraded the Options page to a full browser tab with sidebar navigation, instant auto-save for preferences, searchable script filters, and explicit reload controls for scripts.</li>
            <li>Modernized the toolbar popup, Usage Guide, Release Notes, and Legal pages, replacing legacy jQuery and raster icon assets with Preact, TypeScript, and crisp inline SVGs.</li>
          </ul>
          <h2>Previous Releases (1.0.x)</h2>
          <ul>
            <li>Fixed popup UI styling conflicts when viewing local HTML files (1.0.1).</li>
            <li>Migrated extension architecture to Manifest V3 (1.0.0).</li>
          </ul>
        </>
      )}

      {lang === 'zh_CN' && (
        <>
          <h1>更新日志</h1>
          <p class={docStyles.subtitle}>
            您正在使用 Folio v{version}。如需查看完整记录与文档，请访问{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              项目主页
            </a>
            。
          </p>
          <h2>本次重点更新</h2>
          <ul>
            <li>全面重设计所有界面，采用温润纸感与炭黑夜读配色，支持跟随系统、浅色与深色主题。</li>
            <li>网页内查词卡片重构为 Shadow DOM 隔离容器，支持快速切换词典、固定与拖动标题栏、加载/空结果/重试状态，以及可折叠纯文本原句编辑器。</li>
            <li>设置页升级为独立浏览器标签页，采用侧边栏导航、偏好自动保存、词典脚本搜索筛选与显式重载操作条。</li>
            <li>重设计工具栏弹窗、使用说明、更新日志与许可协议页面，移除旧版 jQuery 与位图图标，全面使用 Preact、TypeScript 与内联 SVG 图标。</li>
          </ul>
          <h2>历史版本（1.0.x）</h2>
          <ul>
            <li>修复访问本地 HTML 文件时弹窗界面样式异常的问题（1.0.1）。</li>
            <li>迁移至 Manifest V3 规范（1.0.0）。</li>
          </ul>
        </>
      )}

      {lang === 'zh_TW' && (
        <>
          <h1>更新日誌</h1>
          <p class={docStyles.subtitle}>
            您目前使用 Folio v{version}。如需查看完整紀錄與文件，請造訪{' '}
            <a href="https://github.com/tungbach12/folio" target="_blank" rel="noreferrer">
              專案主頁
            </a>
            。
          </p>
          <h2>本次重點更新</h2>
          <ul>
            <li>全面重設計所有介面，採用溫潤紙感與炭黑夜讀配色，支援跟隨系統、淺色與深色主題。</li>
            <li>網頁內查詞卡片重構為 Shadow DOM 隔離容器，支援快速切換詞典、固定與拖曳標題列、載入/空結果/重試狀態，以及可收合純文字原句編輯器。</li>
            <li>設定頁升級為獨立瀏覽器分頁，採用側邊欄導覽、偏好自動儲存、詞典腳本搜尋篩選與明確的重載操作列。</li>
            <li>重設計工具列彈窗、使用說明、更新日誌與授權條款頁面，移除舊版 jQuery 與點陣圖示，全面使用 Preact、TypeScript 與內聯 SVG 圖示。</li>
          </ul>
          <h2>歷史版本（1.0.x）</h2>
          <ul>
            <li>修復存取本機 HTML 檔案時彈窗介面樣式異常的問題（1.0.1）。</li>
            <li>遷移至 Manifest V3 規範（1.0.0）。</li>
          </ul>
        </>
      )}
    </DocShell>
  );
}

render(<UpdatePage />, document.getElementById('app')!);
