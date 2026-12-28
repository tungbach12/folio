import { render } from 'preact';
import { useState } from 'preact/hooks';
import { detectDocLang, type DocLang } from '../shared/i18n';
import '../shared/tokens.css';
import { DocShell, docStyles } from './DocShell';

function LegalPage() {
  const [lang, setLang] = useState<DocLang>(detectDocLang);

  return (
    <DocShell
      lang={lang}
      onLangChange={setLang}
      title={
        lang === 'zh_CN'
          ? 'Folio — 许可协议'
          : lang === 'zh_TW'
            ? 'Folio — 授權條款'
            : 'Folio — License & Legal'
      }
    >
      {lang === 'en' && (
        <>
          <h1>License &amp; Legal</h1>
          <p class={docStyles.subtitle}>
            Copyright © 2018 Ninja Huang (&lt;https://www.laohuang.net&gt;) — original ODH project; modified and developed as Folio by tungbach12.
          </p>
          <p>
            This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version.
          </p>
          <p>
            This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General Public License for more details.
          </p>
          <p>
            You should have received a copy of the GNU General Public License along with this program. If not, see{' '}
            <a href="https://www.gnu.org/licenses/" target="_blank" rel="noreferrer">
              https://www.gnu.org/licenses/
            </a>
            .
          </p>
        </>
      )}

      {lang === 'zh_CN' && (
        <>
          <h1>许可协议</h1>
          <p class={docStyles.subtitle}>
            版权所有 © 2018 Ninja Huang（&lt;https://www.laohuang.net&gt;）— 原 ODH 项目；由 tungbach12 修改并开发为 Folio。
          </p>
          <p>
            本程序为自由软件，在自由软件联盟发布的 GNU 通用公共许可协议的约束下，你可以对其进行再发布及修改。协议版本为第三版或更新的版本。
          </p>
          <p>
            我们希望发布的这款程序有用，但不保证，甚至不保证它有经济价值和适合特定用途。详情参见 GNU 通用公共许可协议。
          </p>
          <p>
            你理当已收到一份 GNU 通用公共许可协议的副本。如果没有，请查阅{' '}
            <a href="https://www.gnu.org/licenses/" target="_blank" rel="noreferrer">
              https://www.gnu.org/licenses/
            </a>
            。
          </p>
        </>
      )}

      {lang === 'zh_TW' && (
        <>
          <h1>授權條款</h1>
          <p class={docStyles.subtitle}>
            版權所有 © 2018 Ninja Huang（&lt;https://www.laohuang.net&gt;）— 原 ODH 專案；由 tungbach12 修改並開發為 Folio。
          </p>
          <p>
            本程式為自由軟體，在自由軟體聯盟發佈的 GNU 通用公共授權條款約束下，您可以對其進行再發佈及修改。條款版本為第三版或更新的版本。
          </p>
          <p>
            我們希望發佈的這款程式有用，但不保證，甚至不保證它有經濟價值或適合特定用途。詳情請參閱 GNU 通用公共授權條款。
          </p>
          <p>
            您應已收到一份 GNU 通用公共授權條款的副本。如果沒有，請查閱{' '}
            <a href="https://www.gnu.org/licenses/" target="_blank" rel="noreferrer">
              https://www.gnu.org/licenses/
            </a>
            。
          </p>
        </>
      )}
    </DocShell>
  );
}

render(<LegalPage />, document.getElementById('app')!);
